#!/usr/bin/env node
/* =========================================================
   SITE BUILDER
   ---------------------------------------------------------
   Reads config.js and writes the finished website to dist/:
     /en/... and /ar/...  one real HTML page per page, menu item,
                          category, offer, branch, landing page, post
     sitemap.xml, robots.txt, 404.html and the redirects

   Setup (once):  npm install
   Usage:
     npm run build
     node build.js --base-url https://www.example.com   (overrides seo.siteUrl)
     node build.js --strict                             (fail if not ready to launch)
   ========================================================= */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { pick, isAvailable } = require("./js/schema.js");
const createContent = require("./build/content.js");
const createSchema = require("./build/schema-graph.js");
const buildVariants = require("./build/images.js");

const ROOT = __dirname;
const DIST = path.join(ROOT, "dist");
const LANGS = ["en", "ar"];
const LOCALES = { en: "en_US", ar: "ar_SA" };

const argv = process.argv.slice(2);
const argValue = name => { const i = argv.indexOf(`--${name}`); return i > -1 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : ""; };
const strict = argv.includes("--strict");
const warnings = [], blockers = [];
const fail = message => { console.error(`✗ ${message}`); process.exit(1); };
const warn = message => { if (!warnings.includes(message)) warnings.push(message); };
const isHttp = v => /^https?:\/\//i.test(v || "");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");
const jsonForHtml = value => JSON.stringify(value).replace(/</g, "\\u003c");

// ---------- Load config + interface texts ----------
const source = read("config.js");
let config;
try { config = new Function(`${source}\n;return restaurantConfig;`)(); } catch (error) { fail(`config.js has a syntax error: ${error.message}`); }
const dict = {};
const i18nSource = LANGS.map(l => read(`i18n/${l}.js`)).join("\n");
try { new Function("window", i18nSource)({ I18N: dict }); } catch (error) { fail(`i18n files have a syntax error: ${error.message}`); }
const translate = lang => (key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.split(`{${k}}`).join(v), dict[lang][key] ?? dict.en[key] ?? key);

const seo = config.seo || {};
const siteUrl = (argValue("base-url") || pick(seo.siteUrl)).replace(/\/+$/, "");
if (siteUrl && !isHttp(siteUrl)) fail(`seo.siteUrl must start with https:// (found "${siteUrl}")`);
const basePath = siteUrl ? `${new URL(siteUrl).pathname.replace(/\/+$/, "")}/` : "/";
const indexing = seo.allowIndexing === true;
const defaultLang = LANGS.includes(seo.defaultLanguage) ? seo.defaultLanguage : "en";
const hosting = seo.hosting || "github";
if (!["github", "netlify", "cloudflare", "apache"].includes(hosting)) fail(`seo.hosting "${hosting}" is not supported: use github, netlify, cloudflare or apache`);
const pagesConfig = config.pages || fail("config.js has no pages section");
const abs = value => { const v = pick(value); return !v ? "" : isHttp(v) ? v : siteUrl ? `${siteUrl}/${v.replace(/^\.?\//, "")}` : ""; };

// ---------- Images: clear missing files, collect the used ones ----------
const usedImages = new Set(), missing = new Set();
(function walk(node) {
  Object.entries(node).forEach(([key, value]) => {
    if (typeof value === "string" && /^images\//.test(value)) {
      if (fs.existsSync(path.join(ROOT, value))) usedImages.add(value); else { missing.add(value); node[key] = ""; }
    } else if (value && typeof value === "object") walk(value);
  });
})(config);
if (missing.size) warn(`Image files not found (placeholders used): ${[...missing].join(", ")}`);
const defaultShare = pick(seo.shareImage) || ["images/og.jpg", "images/og.png"].find(f => fs.existsSync(path.join(ROOT, f))) || pick((config.hero || {}).image);

// ---------- List every page ----------
const pages = [];
const byKey = new Map();
function addPage(page) {
  const langs = (page.entry.languages || LANGS).filter(l => LANGS.includes(l));
  page.langs = langs;
  page.path = {};
  langs.forEach(lang => {
    const slug = pick(page.entry.slug, lang);
    if (page.key !== "home" && !/^[\p{Ll}\p{Lo}\p{M}\p{N}]+(-[\p{Ll}\p{Lo}\p{M}\p{N}]+)*$/u.test(slug)) fail(`Slug "${slug}" (${page.key}) is not valid: use lowercase words joined with "-"`);
    const parent = page.parent ? page.parent.path[lang] : `${lang}/`;
    page.path[lang] = page.key === "home" ? `${lang}/` : `${parent}${slug}/`;
  });
  if (byKey.has(page.key)) fail(`Slug used twice: ${page.key}`);
  byKey.set(page.key, page);
  pages.push(page);
  return page;
}
const listOf = v => (Array.isArray(v) ? v.filter(Boolean) : []);
const branches = listOf(config.branches);
const menu = listOf(config.menu);
const offers = listOf(config.offers).filter(o => isAvailable(o, config.timeZone));
const posts = listOf((config.blog || {}).posts).filter(p => p.published === true).sort((a, b) => String(b.date).localeCompare(String(a.date)));
const landings = listOf(config.landingPages).filter(p => p.published === true);
posts.forEach(p => { if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date || "")) fail(`Blog post "${pick(p.slug)}" needs date: "YYYY-MM-DD"`); });

const standard = (key, sections) => addPage({ key, type: key, entry: pagesConfig[key] || fail(`config.js pages.${key} is missing`), name: pagesConfig[key].label, sections });
const home = standard("home", null); // null = every section of index.html
if (menu.length) {
  const menuPage = standard("menu", ["menu", "how-to-order"]);
  menu.forEach((cat, index) => {
    if (pick(cat.slug)) addPage({ key: `menu/${pick(cat.slug)}`, type: "category", entry: cat, name: cat.category, parent: menuPage, sections: ["menu"], site: { category: index } });
    listOf(cat.items).filter(i => pick(i.slug) && isAvailable(i)).forEach(item =>
      addPage({ key: `menu/${pick(item.slug)}`, type: "item", entry: item, name: item.name, parent: menuPage, sections: [], category: cat }));
  });
}
if (offers.length) {
  const offersPage = standard("offers", ["offers", "how-to-order"]);
  offers.filter(o => pick(o.slug)).forEach(o => addPage({ key: `offers/${pick(o.slug)}`, type: "offer", entry: o, name: o.title, parent: offersPage, sections: [] }));
}
standard("about", ["about", "features", "stats", "gallery"]);
if ((config.catering || {}).enabled) standard("catering", ["catering", "contact"]);
if (branches.length) {
  const branchesPage = standard("branches", ["locations"]);
  branches.forEach((b, index) => { if (pick(b.slug)) addPage({ key: `branches/${pick(b.slug)}`, type: "branch", entry: b, name: b.name, parent: branchesPage, sections: ["locations"], site: { branch: index, branchName: pick(b.name) } }); });
}
if (posts.length) {
  const blogPage = standard("blog", []);
  posts.forEach(p => addPage({ key: `blog/${pick(p.slug)}`, type: "post", entry: p, name: p.label, parent: blogPage, sections: [] }));
}
standard("contact", ["contact", "locations"]);
standard("faq", []);
standard("privacy", []);
landings.forEach(p => addPage({ key: pick(p.slug), type: "landing", entry: p, name: p.label, sections: [] }));

const allPaths = new Map();
pages.forEach(p => p.langs.forEach(l => { const at = p.path[l]; if (allPaths.has(at)) fail(`Two pages use the same address: /${at}`); allPaths.set(at, p); }));

const urlOf = (page, lang) => (siteUrl ? `${siteUrl}/${encodeURI(page.path[lang])}` : "");
const itemBySlug = slug => menu.flatMap(c => listOf(c.items)).find(i => pick(i.slug) === slug) || fail(`Unknown menu item "${slug}"`);

// ---------- SEO values of a page (automatic, or the page's seo block) ----------
function meta(page, lang) {
  const s = page.entry.seo || {};
  const L = v => pick(v, lang);
  const brand = L(config.brandName);
  const name = L(page.name);
  const h1 = L(s.h1) || (page.type === "branch" ? `${brand}: ${name}` : name);
  const title = L(s.title) || (h1.includes(brand) ? `${h1} | ${L(config.city)}` : `${h1} | ${brand}`);
  const own = L(page.entry.description) || L(page.entry.intro);
  const description = L(s.description) || (page.type === "branch"
    ? [`${brand} - ${name}`, L(page.entry.address), ...listOf(page.entry.hours).map(h => `${L(h.day)} ${L(h.time)}`)].filter(Boolean).join(". ")
    : page.type === "category" ? `${name}: ${listOf(page.entry.items).slice(0, 4).map(i => L(i.name)).join(lang === "ar" ? "، " : ", ")}. ${brand}, ${L(config.city)}.`
    : ["item", "offer"].includes(page.type) ? `${name}: ${own} ${brand}, ${L(config.city)}.` : own || L(config.description));
  const url = urlOf(page, lang);
  const custom = L(s.canonical);
  if (custom && !isHttp(custom)) fail(`Canonical of ${page.key} must be a full https:// address`);
  const robots = pick(s.robots) || "index, follow";
  if (!/^(\s*(index|noindex|follow|nofollow|none|noarchive|nosnippet|noimageindex|max-[a-z-]+:-?\w+)\s*,?)+$/i.test(robots)) fail(`Robots value "${robots}" on ${page.key} is not valid`);
  const indexable = !/noindex|none/i.test(robots) && (!custom || custom === url);
  return { s, h1, title, description, url, canonical: custom || url, robots, indexable, shareTitle: L(s.shareTitle) || title, shareDescription: L(s.shareDescription) || description, shareImage: abs(s.shareImage || (["item", "offer", "post", "landing"].includes(page.type) && page.entry.image) || defaultShare) };
}

// Languages of a page that may point to each other with hreflang
const alternates = page => page.langs.filter(l => meta(page, l).indexable);
const hreflangs = page => {
  const langs = alternates(page);
  if (!siteUrl || !langs.length) return [];
  return [...langs.map(l => [l, urlOf(page, l)]), ["x-default", urlOf(page, langs.includes(defaultLang) ? defaultLang : langs[0])]];
};

function checkCustomSchema(value, key) {
  let data = value;
  if (typeof value === "string") { try { data = JSON.parse(value); } catch (e) { fail(`customSchema of ${key} is not valid JSON: ${e.message}`); } }
  const nodes = Array.isArray(data) ? data : data["@graph"] || [data];
  nodes.forEach(n => { if (!n || typeof n !== "object" || !n["@type"]) fail(`customSchema of ${key}: every object needs an "@type"`); });
  return nodes.map(({ "@context": _, ...n }) => n);
}

// ---------- Render one page ----------
const template = read("index.html");
const mainSource = ["js/schema.js", "js/i18n.js", "js/main.js"].map(f => read(f)).join("\n;\n");
let browserConfig; // set once the resized images exist
let variants = {};

function render(page, lang) {
  const isError = page.type === "404";
  const t = translate(lang);
  const L = v => pick(v, lang);
  // 404.html is shown at any depth, so it needs addresses from the domain root
  const root = isError ? basePath : "../".repeat(page.path[lang].split("/").length - 1);
  const link = (target, l = lang) => {
    const at = target.path[l] || (target.parent && target.parent.path[l]) || home.path[l];
    return root + encodeURI(at);
  };
  const linkTo = key => { const p = byKey.get(key); return p ? link(p) : fail(`Link to unknown page "page:${key}" (in ${page.key})`); };
  const ui = createContent({ config, lang, root, t, variants, linkTo, itemBySlug, fail });
  const m = isError ? { h1: t("page.notFound"), title: `${t("page.notFound")} | ${L(config.brandName)}`, description: t("page.notFoundText"), robots: "noindex", s: {}, shareImage: "" } : meta(page, lang);

  const dom = new JSDOM(template, { runScripts: "outside-only", url: `http://localhost${basePath}${isError ? "" : encodeURI(page.path[lang])}` });
  const { window } = dom;
  const { document } = window;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

  // Addresses for "#section" links whose section is not on this page
  const urls = { home: link(home), signature: `${link(home)}#signature`, gallery: `${link(home)}#gallery`, features: `${link(home)}#features` };
  [["menu"], ["offers"], ["about"], ["catering"], ["contact"], ["branches", "locations"]].forEach(([key, hash = key]) => { if (byKey.has(key)) urls[hash] = linkTo(key); });

  // ----- Body -----
  const main = document.getElementById("main");
  if (page.sections) {
    const keep = page.sections.map(id => document.getElementById(id));
    main.replaceChildren(...keep);
    if (!page.sections.includes("gallery")) document.getElementById("lightbox").remove();
    const crumbs = [];
    if (!isError) {
      for (let p = page; p; p = p.parent) crumbs.unshift({ name: L(p.name), href: link(p), url: urlOf(p, lang) });
      crumbs.unshift({ name: L(home.name), href: link(home), url: urlOf(home, lang) });
    }
    page.crumbs = crumbs;
    const e = page.entry;
    let before = "", after = "", intro = L(e.intro), byline = "";
    const cover = e.image ? `<figure>${ui.img(e.image, ui.alt(e, L(page.name)), { eager: true, sizes: "(min-width: 860px) 760px, 92vw" })}</figure>` : "";
    if (page.type === "item") {
      const related = listOf(page.category.items).filter(i => i !== e && pick(i.slug) && isAvailable(i)).slice(0, 4);
      after = ui.detail(e, L(e.name), { back: linkTo("menu"), backLabel: t("page.back"), orderLabel: t("nav.order"), related });
    } else if (page.type === "offer") after = ui.detail(e, L(e.title), { back: linkTo("offers"), backLabel: t("page.allOffers"), orderLabel: t("offers.order") });
    else if (page.type === "branch") { intro = L(e.address); after = ui.branchExtras(e); }
    else if (page.type === "faq") after = ui.section(ui.faqList(listOf(e.items)));
    else if (page.type === "blog") after = ui.section(ui.grid(posts.filter(p => (p.languages || LANGS).includes(lang)).map(p => ui.card({ url: linkTo(`blog/${pick(p.slug)}`), image: p.image, altText: ui.alt(p, L(p.label)), title: L(p.label), text: L(p.intro), badge: L(p.category), tag: "h2" }))));
    else if (page.type === "post") {
      byline = [L(e.category), e.date, L(e.author) && t("page.by", { author: L(e.author) }), pick(e.updated) && t("page.updated", { date: e.updated })].filter(Boolean).join(" · ");
      after = ui.article(ui.blocks(e.blocks, page.key), cover);
    } else if (["landing", "privacy"].includes(page.type)) {
      if (page.type === "privacy" && e.updated) byline = t("page.updated", { date: e.updated });
      after = ui.article(ui.blocks(e.blocks, page.key), cover);
    } else if (isError) {
      intro = t("page.notFoundText");
      after = ui.section(`<p class="detail-actions"><a class="btn btn-lg" href="${link(home)}">${ui.esc(L(home.name))}</a>${byKey.has("menu") ? `<a class="btn btn-lg btn-glass" href="${linkTo("menu")}">${ui.esc(t("nav.menu"))}</a>` : ""}<a class="btn btn-lg btn-glass" href="${link(home, "ar")}" lang="ar" dir="rtl">الصفحة غير موجودة - الرئيسية</a></p>`);
    }
    main.insertAdjacentHTML("afterbegin", ui.pageHead(m.h1, intro, crumbs, byline) + before);
    main.insertAdjacentHTML("beforeend", after);
  }

  // Footer: links to pages that are not in the main navigation
  const footerLinks = document.querySelector(".footer-links");
  ["blog", "faq", "contact", "privacy", ...landings.map(p => pick(p.slug))].map(k => byKey.get(k)).filter(p => p && p.path[lang]).forEach(p =>
    footerLinks.insertAdjacentHTML("beforeend", `<li><a href="${ui.esc(link(p))}">${ui.esc(L(p.name))}</a></li>`));
  footerLinks.insertAdjacentHTML("beforeend", `<li><button type="button" class="link-button" id="cookie-settings" data-i18n="consent.settings" hidden>${ui.esc(t("consent.settings"))}</button></li>`);

  // Header + footer navigation goes to the real pages; other "#" links stay on the page when the section is there
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    const hash = a.getAttribute("href").slice(1);
    if (!hash || !urls[hash]) return;
    const nav = a.hasAttribute("data-nav") && !["signature", "gallery"].includes(hash);
    if (nav || !document.getElementById(hash)) a.setAttribute("href", urls[hash]);
  });

  // Language switch: a real link to the same page in the other language
  const otherLang = lang === "ar" ? "en" : "ar";
  document.querySelectorAll("button[data-lang-toggle]").forEach(button => {
    const a = document.createElement("a");
    [...button.attributes].forEach(x => { if (x.name !== "type") a.setAttribute(x.name, x.value); });
    a.setAttribute("href", isError ? link(home, otherLang) : link(page, otherLang));
    a.setAttribute("hreflang", otherLang);
    a.append(...button.childNodes);
    button.replaceWith(a);
  });

  // Fill in all content with the site's own script
  const site = { root, lang, urls, ...(page.site || {}) };
  Object.assign(window, { SITE: site, PRERENDER: true, requestAnimationFrame: () => 0, matchMedia: () => ({ matches: true, addEventListener() {} }) });
  const problems = [];
  window.console.error = (...a) => problems.push(a.join(" "));
  window.addEventListener("error", ev => problems.push(ev.message));
  window.eval(`var restaurantConfig = ${JSON.stringify(browserConfig)};\n${i18nSource}\n${mainSource}`);
  document.dispatchEvent(new window.Event("DOMContentLoaded"));
  if (problems.length) fail(`${page.key} (${lang}): ${problems[0]}`);

  // ----- Head -----
  const head = document.head;
  head.querySelector("script").textContent = `document.documentElement.classList.add("js")`;
  head.querySelectorAll("#favicon, meta[property], link[rel=preload], meta[name^=twitter], meta[name=description]").forEach(n => n.remove());
  document.title = m.title;
  const tag = (attr, name, content) => (content ? `<meta ${attr}="${name}" content="${ui.esc(content)}">` : "");
  const alts = isError ? [] : hreflangs(page);
  const heroInfo = page.type === "home" && variants[pick((config.hero || {}).image)];
  const heroSrc = pick((config.hero || {}).image);
  const nodes = isError ? [] : structuredData(page, lang, m);
  const extras = [
    tag("name", "description", m.description),
    tag("name", "robots", indexing ? m.robots : "noindex, nofollow"),
    m.canonical ? `<link rel="canonical" href="${ui.esc(m.canonical)}">` : "",
    ...(m.indexable ? alts.map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${ui.esc(u)}">`) : []),
    tag("property", "og:type", page.type === "post" ? "article" : "website"),
    tag("property", "og:site_name", L(config.brandName)),
    tag("property", "og:title", m.shareTitle || m.title),
    tag("property", "og:description", m.shareDescription || m.description),
    tag("property", "og:url", m.canonical),
    tag("property", "og:image", m.shareImage),
    tag("property", "og:locale", LOCALES[lang]),
    ...(page.langs || []).filter(l => l !== lang).map(l => tag("property", "og:locale:alternate", LOCALES[l])),
    page.type === "post" ? tag("property", "article:published_time", page.entry.date) : "",
    tag("name", "twitter:card", "summary_large_image"),
    tag("name", "twitter:title", m.shareTitle || m.title),
    tag("name", "twitter:description", m.shareDescription || m.description),
    tag("name", "twitter:image", m.shareImage),
    tag("name", "google-site-verification", pick(seo.googleSiteVerification)),
    config.logo ? `<link rel="icon" href="${ui.esc(isHttp(config.logo) ? config.logo : root + config.logo)}">` : `<link rel="icon" id="favicon" href="data:,">`,
    heroInfo ? `<link rel="preload" as="image" href="${root}${heroSrc}" imagesrcset="${ui.esc([...heroInfo.v.map(([w, f]) => `${root}${f} ${w}w`), `${root}${heroSrc} ${heroInfo.w}w`].join(", "))}" imagesizes="100vw" fetchpriority="high">` : "",
    nodes.length ? `<script type="application/ld+json" id="ld-restaurant">${jsonForHtml({ "@context": "https://schema.org", "@graph": nodes })}</script>` : "",
    `<script>window.SITE=${jsonForHtml(site)}</script>`
  ].filter(Boolean).join("\n  ");
  head.querySelector("title").insertAdjacentHTML("afterend", `\n  ${extras}`);
  document.querySelectorAll('link[rel="stylesheet"][href^="css/"]').forEach(n => n.setAttribute("href", root + n.getAttribute("href")));
  document.querySelectorAll("body script[src]").forEach(n => n.setAttribute("src", root + n.getAttribute("src")));

  const html = dom.serialize().replace(/<!--(?!\[)[\s\S]*?-->\s*/g, "");
  window.close();
  return { html, m, nodes };
}

function structuredData(page, lang, m) {
  const s = m.s;
  let nodes = [];
  if (siteUrl && s.schema !== false) {
    const g = createSchema(config, siteUrl, lang, abs);
    const menuPage = byKey.get("menu");
    const menuUrl = menuPage && urlOf(menuPage, lang);
    const itemUrl = i => { const p = pick(i.slug) && byKey.get(`menu/${pick(i.slug)}`); return p ? urlOf(p, lang) : undefined; };
    const branchUrl = b => { const p = pick(b.slug) && byKey.get(`branches/${pick(b.slug)}`); return urlOf(p || home, lang); };
    const sections = list => list.map(c => ({ ...c, items: listOf(c.items).filter(i => isAvailable(i)) })).filter(c => c.items.length);
    const plain = v => v.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*+/g, "");
    nodes.push(g.organization());
    if (page.type === "home") nodes.push(g.website(m.url));
    else nodes.push(g.breadcrumbs(page.crumbs));
    if (["home", "branches"].includes(page.type)) branches.forEach((b, i) => nodes.push(g.restaurant(i, branchUrl(b), menuUrl)));
    if (page.type === "branch") nodes.push(g.restaurant(page.site.branch, m.url, menuUrl));
    if (page.type === "menu") nodes.push(g.menu(sections(menu), m.url, itemUrl));
    if (page.type === "category") nodes.push(g.menu(sections([page.entry]), m.url, itemUrl));
    if (page.type === "item") nodes.push(g.menuItem(page.entry, m.url));
    if (page.type === "offer") nodes.push(g.offer(page.entry, m.url));
    if (page.type === "post") nodes.push(g.post(page.entry, m.url, m.h1, m.description));
    const faq = page.type === "faq" ? listOf(page.entry.items) : listOf(page.entry.blocks).filter(b => b.type === "faq").flatMap(b => listOf(b.items));
    if (faq.length) nodes.push(g.faq(faq, plain));
    if (listOf(s.schemaTypes).length) {
      const unknown = s.schemaTypes.filter(x => !nodes.some(n => n["@type"] === x));
      if (unknown.length) warn(`${page.key}: schemaTypes not available on this page: ${unknown.join(", ")}`);
      nodes = nodes.filter(n => s.schemaTypes.includes(n["@type"]));
    }
  }
  if (s.customSchema) {
    const custom = checkCustomSchema(s.customSchema, page.key);
    const repeated = custom.map(n => n["@type"]).filter(x => nodes.some(n => n["@type"] === x));
    if (repeated.length) warn(`${page.key}: customSchema replaces the automatic ${repeated.join(", ")} (to avoid duplicates)`);
    nodes = nodes.filter(n => !repeated.includes(n["@type"])).concat(custom);
  }
  return nodes;
}

// ---------- Redirects ----------
function prepareRedirects() {
  const norm = p => { let v = p; try { v = decodeURI(p); } catch (e) { /* keep */ } return `/${v.replace(/^\/+|\/+$/g, "")}${/\.\w+$/.test(v) || v === "/" ? "" : "/"}`; };
  const map = new Map();
  listOf(seo.redirects).forEach(r => {
    const type = r.type || 301;
    if (![301, 302].includes(type)) fail(`Redirect type must be 301 or 302 (found ${r.type})`);
    if (!/^\/[^\s"'<>?#\\]*$/.test(r.from || "") || r.from.includes("..")) fail(`Redirect "from" must be a path like /en/old-page/ (found "${r.from}")`);
    if (!isHttp(r.to) && !/^\/[^\s"'<>\\]*$/.test(r.to || "")) fail(`Redirect "to" must be a path like /en/menu/ or a full https:// address (found "${r.to}")`);
    const from = norm(r.from), to = isHttp(r.to) ? r.to : norm(r.to);
    if (from === "/" || allPaths.has(from.slice(1))) fail(`Redirect from ${from}: a page already exists at this address`);
    if (map.has(from)) fail(`Two redirects start from ${from}`);
    map.set(from, { from, to, type });
  });
  map.forEach(r => {
    const seen = new Set([r.from]);
    for (let next = r.to; map.has(next); next = map.get(next).to) {
      if (seen.has(next)) fail(`Redirect loop: ${[...seen, next].join(" → ")}`);
      seen.add(next);
      warn(`Redirect chain from ${r.from}: point it straight to the final page.`);
    }
    if (!isHttp(r.to) && !map.has(r.to) && r.to !== "/" && !allPaths.has(r.to.slice(1)) && !fs.existsSync(path.join(DIST, r.to))) fail(`Redirect to ${r.to}: no page exists at this address`);
  });
  return [...map.values()];
}

const write = (file, text) => { const out = path.join(DIST, file); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, text); };
const redirectHtml = (to, canonical) => `<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><title>Redirecting</title>${indexing ? "" : '<meta name="robots" content="noindex, nofollow">'}${canonical ? `<link rel="canonical" href="${canonical}">` : ""}<meta http-equiv="refresh" content="0; url=${to}"></head><body><a href="${to}">Continue</a></body></html>\n`;

(async () => {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  ["css", "js", "i18n", "images", "videos"].forEach(dir => { if (fs.existsSync(path.join(ROOT, dir))) fs.cpSync(path.join(ROOT, dir), path.join(DIST, dir), { recursive: true, filter: f => !f.endsWith("CREDITS.md") }); });

  const result = await buildVariants(ROOT, DIST, [...usedImages]);
  variants = result.variants;
  if (result.warning) warn(result.warning);

  // Public copy of the config: without SEO notes, drafts and page texts the browser does not need
  const strip = v => (Array.isArray(v) ? v.map(strip) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== "seo").map(([k, x]) => [k, strip(x)])) : v);
  const { pages: _p, landingPages: _l, blog: _b, ...publicConfig } = config;
  browserConfig = { ...strip(publicConfig), imageVariants: variants };
  write("config.js", `/* Generated by build.js - edit the main config.js instead */\nconst restaurantConfig = ${JSON.stringify(browserConfig)};\n`);

  // ----- Pages -----
  const titles = new Map(), sitemap = [];
  for (const page of pages) for (const lang of page.langs) {
    const { html, m } = render(page, lang);
    write(`${page.path[lang]}index.html`, html);
    const where = `/${page.path[lang]}`;
    if (m.title.length > 65) warn(`${where} title is ${m.title.length} characters (aim for 60).`);
    if (!m.description) warn(`${where} has no meta description.`);
    else if (m.description.length > 165) warn(`${where} description is ${m.description.length} characters (aim for 160).`);
    if (titles.has(m.title)) warn(`Same title on ${titles.get(m.title)} and ${where}`); else titles.set(m.title, where);
    if (siteUrl && m.indexable && m.s.sitemap !== false) sitemap.push({ page, url: m.url });
  }

  // ----- Start page: sends visitors to their language -----
  const start = `${defaultLang}/`;
  write("index.html", redirectHtml(`./${start}`, urlOf(home, defaultLang)).replace(/<meta http-equiv[^>]+>/, m => `<script>(function(){var l=null;try{l=new URLSearchParams(location.search).get("lang")||localStorage.getItem("alfurooj-lang")}catch(e){}if(l!=="ar"&&l!=="en")l=/^ar/i.test(navigator.language||"")?"ar":/^en/i.test(navigator.language||"")?"en":"${defaultLang}";location.replace("./"+l+"/"+location.hash)})()</script><noscript>${m}</noscript>`));
  write("404.html", render({ key: "404", type: "404", entry: {}, name: "", sections: [], path: {} }, defaultLang).html);

  // ----- robots.txt + sitemap.xml -----
  const robots = listOf(seo.robotsTxt).length ? seo.robotsTxt : ["User-agent: *", "Allow: /"];
  robots.forEach(l => { if (l && !/^(#|(user-agent|allow|disallow|crawl-delay|sitemap)\s*:)/i.test(l)) fail(`robotsTxt line is not valid: "${l}"`); });
  if (indexing && robots.some(l => /^disallow\s*:\s*\/\s*$/i.test(l))) warn("robotsTxt contains \"Disallow: /\", which blocks the whole site.");
  write("robots.txt", `${robots.join("\n")}\n${siteUrl && indexing ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ""}`);
  if (siteUrl) write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemap.map(({ page, url }) => { const mod = pick(page.entry.updated) || pick(page.entry.date); return `  <url>\n    <loc>${url}</loc>${hreflangs(page).map(([l, u]) => `\n    <xhtml:link rel="alternate" hreflang="${l}" href="${u}"/>`).join("")}${mod ? `\n    <lastmod>${mod}</lastmod>` : ""}\n  </url>`; }).join("\n")}
</urlset>
`);

  // ----- Redirects + 404 for the chosen host -----
  const redirects = prepareRedirects();
  const at = p => (isHttp(p) ? p : basePath + encodeURI(p.replace(/^\//, "")));
  if (hosting === "github") {
    redirects.forEach(r => write(/\.\w+$/.test(r.from) ? r.from : `${r.from}index.html`, redirectHtml(at(r.to), isHttp(r.to) ? r.to : siteUrl ? siteUrl + encodeURI(r.to) : "")));
    if (redirects.length) warn("GitHub Pages cannot send real 301/302 responses: redirect pages were written instead.");
  } else if (hosting === "apache") {
    const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    write(".htaccess", `ErrorDocument 404 ${basePath}404.html\nOptions -Indexes\n${redirects.map(r => `RedirectMatch ${r.type} "^${escapeRe(basePath + r.from.slice(1)).replace(/\/$/, "/?")}$" "${at(r.to)}"`).join("\n")}\n`);
  } else write("_redirects", redirects.map(r => `${at(r.from)} ${at(r.to)} ${r.type}`).join("\n") + "\n");

  // ---------- Report ----------
  if (!siteUrl) blockers.push("seo.siteUrl is empty: no canonical, hreflang, structured data or sitemap.");
  if (!indexing) blockers.push("seo.allowIndexing is false: every page is noindex (correct for staging, set true at launch).");
  const placeholders = (source.match(/\/\/\s*PLACEHOLDER/g) || []).length;
  if (placeholders) blockers.push(`${placeholders} block(s) in config.js are still marked PLACEHOLDER.`);
  const a = config.analytics || {};
  if (!a.googleTagManagerId && !a.googleAnalyticsId) warn("No Google Tag Manager or GA4 ID: tracking is off.");
  if (a.googleTagManagerId && a.googleAnalyticsId) warn("Both GTM and GA4 IDs are set: make sure GA4 is not also inside GTM, or visits count twice.");
  const keys = l => Object.keys(dict[l]);
  const noAr = keys("en").filter(k => !(k in dict.ar)), noEn = keys("ar").filter(k => !(k in dict.en));
  if (noAr.length) warn(`Missing in i18n/ar.js: ${noAr.join(", ")}`);
  if (noEn.length) warn(`Missing in i18n/en.js: ${noEn.join(", ")}`);
  const review = (source + read("i18n/ar.js")).match(/\/\/.*REVIEW/g) || [];
  if (review.length) warn(`${review.length} Arabic text(s) marked REVIEW need a native-speaker check.`);

  console.log(`✓ Built ${allPaths.size} pages into dist/ (${pages.length} pages, English + Arabic)`);
  [...warnings, ...blockers].forEach(w => console.log(`  ! ${w}`));
  if (strict && blockers.length) fail("Not ready to launch (see the list above).");
})().catch(error => fail(error.stack || error.message));
