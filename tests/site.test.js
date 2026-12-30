// Builds the site into a temporary folder and checks every page
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { JSDOM } = require("jsdom");
const { buildSite } = require("../src/build/site.js");

const BASE = "https://example.com/repo/";
const out = fs.mkdtempSync(path.join(os.tmpdir(), "al-furooj-"));
const pages = new Map(); // address -> { rel, document }
const read = file => fs.readFileSync(path.join(out, file), "utf8");

test.before(async () => {
  await buildSite({ out, baseUrl: BASE });
  (function walk(dir) {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, f.name);
      // The admin panel is not a page of the site
      if (f.isDirectory()) { if (!(dir === out && f.name === "admin")) walk(full); }
      else if (f.name === "index.html" && dir !== out) {
        const rel = path.relative(out, full).split(path.sep).join("/");
        const url = BASE + rel.replace(/index\.html$/, "");
        pages.set(url, { rel, url, document: new JSDOM(fs.readFileSync(full, "utf8"), { url }).window.document });
      }
    }
  })(out);
});
test("the host can be chosen when building", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "al-furooj-host-"));
  await buildSite({ out: dir, baseUrl: BASE, hosting: "github" });
  assert.ok(!fs.existsSync(path.join(dir, "_redirects")) && !fs.existsSync(path.join(dir, "_headers")));
  await assert.rejects(buildSite({ out: dir, hosting: "nope" }), /Unknown hosting|problem/);
  fs.rmSync(dir, { recursive: true, force: true });
});
test.after(() => fs.rmSync(out, { recursive: true, force: true }));

const eachPage = check => { const bad = []; pages.forEach(p => { const m = check(p); if (m && m.length) bad.push(`${p.rel}: ${[].concat(m).slice(0, 3).join("; ")}`); }); assert.deepEqual(bad, []); };

test("both languages have the same pages", () => {
  const list = lang => [...pages.values()].filter(p => p.rel.startsWith(`${lang}/`)).map(p => p.rel.slice(3)).sort();
  assert.ok(list("en").length > 10);
  assert.deepEqual(list("en"), list("ar"));
});

test("every page has one H1, a title, a description and the right language", () => eachPage(({ rel, document: d }) => {
  const bad = [];
  if (d.querySelectorAll("h1").length !== 1 || !d.querySelector("h1").textContent.trim()) bad.push("needs exactly one H1");
  if (!d.title) bad.push("no title");
  if (!(d.querySelector('meta[name="description"]') || {}).content) bad.push("no description");
  if (`${d.documentElement.lang} ${d.documentElement.dir}` !== (rel.startsWith("ar/") ? "ar rtl" : "en ltr")) bad.push("wrong language or direction");
  const ids = [...d.querySelectorAll("[id]")].map(n => n.id);
  if (new Set(ids).size !== ids.length) bad.push("duplicate ids");
  if (d.querySelector("[data-i18n], [data-i18n-aria], [data-i18n-placeholder]")) bad.push("unfilled label");
  return bad;
}));

test("canonical and hreflang are correct and reciprocal", () => {
  const alternates = d => [...d.querySelectorAll("link[hreflang]")].map(l => l.href);
  eachPage(({ url, document: d }) => {
    const bad = [];
    if (decodeURI((d.querySelector("link[rel=canonical]") || {}).href || "") !== decodeURI(url)) bad.push("canonical is not its own address");
    alternates(d).forEach(a => { if (!pages.has(a) || !alternates(pages.get(a).document).includes(url)) bad.push(`hreflang ${a} does not point back`); });
    if (alternates(d).length !== 3) bad.push("needs en, ar and x-default");
    return bad;
  });
});

test("structured data is valid and has no repeated types", () => eachPage(({ document: d }) => {
  const graph = JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent)["@graph"];
  const types = graph.map(n => n["@type"]).filter(t => t !== "Restaurant");
  return [...(types.every(Boolean) ? [] : ["node without @type"]), ...(new Set(types).size === types.length ? [] : ["repeated type"])];
}));

test("all links, images, styles and scripts exist", () => eachPage(({ url, document: d }) => {
  const bad = [];
  const check = value => {
    if (!value || /^(data:|tel:|mailto:)/.test(value)) return;
    const u = new URL(value, url);
    if (u.origin !== new URL(BASE).origin) return;
    if (!u.pathname.startsWith("/repo/")) { bad.push(`outside the site: ${value}`); return; }
    const p = decodeURI(u.pathname.slice(6));
    const file = p === "" || p.endsWith("/") ? `${p}index.html` : p;
    if (!fs.existsSync(path.join(out, file))) bad.push(`missing: ${value}`);
    else if (u.hash && file.endsWith(".html") && !read(file).includes(`id="${u.hash.slice(1)}"`)) bad.push(`no such section: ${value}`);
  };
  d.querySelectorAll("a[href]").forEach(a => { if (a.getAttribute("href") === "#") bad.push(`empty link: ${a.textContent.trim()}`); check(a.getAttribute("href")); });
  d.querySelectorAll("img[src], script[src], iframe[src]").forEach(n => check(n.getAttribute("src")));
  d.querySelectorAll("link[href]").forEach(n => check(n.getAttribute("href")));
  d.querySelectorAll("img[srcset]").forEach(n => n.getAttribute("srcset").split(", ").forEach(s => check(s.split(" ")[0])));
  if (d.querySelector("img:not([alt])")) bad.push("image without alt");
  return bad;
}));

test("staging pages are hidden from search engines, live pages are not", () => {
  const { allowIndexing } = JSON.parse(fs.readFileSync(path.join(__dirname, "../content/seo.json"), "utf8"));
  eachPage(({ document: d }) => (/noindex/.test(d.querySelector("meta[name=robots]").content) === allowIndexing ? "robots does not match allowIndexing" : ""));
});

test("sitemap lists every page once", () => {
  const listed = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual([...listed].sort(), [...pages.keys()].sort());
});

test("notes, keywords and drafts are not published", () => {
  const everything = [...pages.values()].map(p => read(p.rel)).join("") + read("js/site.js");
  ["focusKeyword", "secondaryKeywords", "toConfirm", "example-post"].forEach(word => assert.ok(!everything.includes(word), word));
  assert.ok(!fs.existsSync(path.join(out, "config.js")));
});

test("tracking markers are in place", () => {
  const d = pages.get(`${BASE}en/`).document;
  ["order_click", "directions_click"].forEach(name => assert.ok(d.querySelector(`[data-track="${name}"]`), name));
  assert.ok(d.querySelector("[data-branch] a[href^='tel:']"));
});

test("home stays short, and the gallery and form live on their own pages", () => {
  const ids = rel => [...pages.get(BASE + rel).document.querySelectorAll("main > section[id]")].map(s => s.id);
  assert.deepEqual(ids("en/"), ["home", "signature", "menu", "offers", "about", "features", "testimonials", "catering", "locations"]);
  assert.ok(ids("en/about/").includes("gallery"));
  assert.ok(ids("en/catering/").includes("contact"));
  assert.equal(pages.get(`${BASE}ar/`).document.getElementById("catering-cta").getAttribute("href"), "../ar/catering/#contact");
  assert.equal(pages.get(`${BASE}en/catering/`).document.querySelector("#enq-type option[selected]").value, "catering");
});

test("the 404 page speaks both languages", () => {
  const d = new JSDOM(read("404.html")).window.document;
  assert.equal(d.querySelectorAll("h1").length, 1);
  ["en", "ar"].forEach(l => assert.equal(d.querySelectorAll(`.not-found [lang=${l}] a`).length, 2, l));
});

test("every branch has its own page, pin and place on the home page", () => {
  const { branches } = JSON.parse(fs.readFileSync(path.join(__dirname, "../content/branches.json"), "utf8"));
  assert.equal(pages.get(`${BASE}en/`).document.querySelectorAll(".branch-card").length, branches.length);
  branches.forEach(b => {
    const d = pages.get(`${BASE}ar/branches/${b.slug}/`).document;
    assert.equal(d.querySelectorAll(".branch-card").length, 1);
    if (b.geo.lat) assert.ok(d.querySelector("#map-frame iframe").src.includes(`${b.geo.lat},`));
  });
});
