/* =========================================================
   SITE - checks the content and writes the whole website
   ========================================================= */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { pick } = require("../shared/helpers.js");
const { ContentError, readFiles, assemble, openQuestions, interfaceTexts } = require("./load.js");
const validate = require("./validate.js");
const createRoutes = require("./routes.js");
const createPageSeo = require("./page-seo.js");
const createRenderer = require("./render.js");
const prepareRedirects = require("./redirects.js");
const buildVariants = require("./images.js");

const ROOT = path.join(__dirname, "..", "..");
const isHttp = v => /^https?:\/\//i.test(v || "");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

// Joined in this order; later styles win over earlier ones
const STYLES = ["tokens", "base", "header", "hero", "sections", "menu", "journey", "offers", "stats", "about", "reviews", "gallery", "catering", "contact", "branches", "footer", "floating", "lightbox", "motion", "adjustments", "pages"].map(f => `src/styles/${f}.css`);
const SCRIPTS = ["src/shared/helpers.js", ...["page", "menu-tabs", "stats", "gallery", "reviews", "branches", "offers", "enquiry", "tracking"].map(f => `src/client/${f}.js`)];

// Every "page:..." link in published content must lead to a real page
function checkLinks(files, byKey) {
  const problems = [];
  Object.entries(files).forEach(([file, data]) => {
    if (/^(blog|landing)\//.test(file) && data.published !== true) return;
    (JSON.stringify(data).match(/(?<=\(|")page:[^\s)"]+/g) || []).forEach(link => { if (!byKey.has(link.slice(5))) problems.push(`${file}: the link "${link}" does not lead to a page.`); });
  });
  if (problems.length) throw new ContentError([...new Set(problems)]);
}

// Reads and checks everything without writing a file
function prepare({ content = path.join(ROOT, "content"), baseUrl = "" } = {}) {
  const files = readFiles(content);
  const problems = validate(files, ROOT);
  if (problems.length) throw new ContentError(problems);
  const config = assemble(files);
  const siteUrl = (baseUrl || pick(config.seo.siteUrl)).replace(/\/+$/, "");
  if (siteUrl && !isHttp(siteUrl)) throw new ContentError([`The site address must start with https:// (found "${siteUrl}")`]);
  const routes = createRoutes(config, siteUrl);
  checkLinks(files, routes.byKey);
  const warnings = [];
  const warn = message => { if (!warnings.includes(message)) warnings.push(message); };
  const redirects = prepareRedirects(config.seo.redirects, routes.allPaths, { warn, fileExists: p => fs.existsSync(path.join(ROOT, p)) });
  return { files, config, siteUrl, routes, redirects, warnings, warn };
}

const redirectPage = (to, canonical, indexing, extra = "") => `<!DOCTYPE html>\n<html lang="en"><head><meta charset="UTF-8"><title>Redirecting</title>${indexing ? "" : '<meta name="robots" content="noindex, nofollow">'}${canonical ? `<link rel="canonical" href="${canonical}">` : ""}${extra || `<meta http-equiv="refresh" content="0; url=${to}">`}</head><body><a href="${to}">Continue</a></body></html>\n`;

async function buildSite({ out, ...options }) {
  const { files, config, siteUrl, routes, redirects, warnings, warn } = prepare(options);
  const { pages, home, urlOf, listOf } = routes;
  const seo = config.seo;
  const indexing = seo.allowIndexing === true;
  const defaultLang = seo.defaultLanguage;
  const basePath = siteUrl ? `${new URL(siteUrl).pathname.replace(/\/+$/, "")}/` : "/";
  const abs = value => { const v = pick(value); return !v ? "" : isHttp(v) ? v : siteUrl ? `${siteUrl}/${v.replace(/^\.?\//, "")}` : ""; };
  const write = (file, text) => { const target = path.join(out, file); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, text); };

  // ----- Assets -----
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  ["images", "videos"].filter(d => fs.existsSync(path.join(ROOT, d))).forEach(d => fs.cpSync(path.join(ROOT, d), path.join(out, d), { recursive: true, filter: f => !f.endsWith("CREDITS.md") }));
  // The version in the address makes browsers fetch changed files at once
  const bundle = (file, sources) => { const text = sources.map(read).join("\n"); write(file, text); return `${file}?v=${crypto.createHash("sha1").update(text).digest("hex").slice(0, 8)}`; };
  const assets = { css: bundle("css/site.css", STYLES), js: bundle("js/site.js", SCRIPTS) };

  const used = new Set(JSON.stringify(config).match(/(?<=")images\/[^"]+(?=")/g));
  const { variants, warning } = await buildVariants(ROOT, out, [...used]);
  if (warning) warn(warning);

  // ----- Pages -----
  const defaultShare = pick(seo.shareImage) || ["images/og.jpg", "images/og.png"].find(f => fs.existsSync(path.join(ROOT, f))) || pick(config.hero.image);
  const pageSeo = createPageSeo({ config, siteUrl, defaultLang, defaultShare, abs, routes });
  const render = createRenderer({ config, texts: interfaceTexts(files), layout: read("src/templates/layout.html"), variants, basePath, siteUrl, abs, indexing, seo, routes, pageSeo, assets, warn });
  const titles = new Map(), sitemap = [];
  for (const page of pages) for (const lang of page.langs) {
    const { html, m } = render(page, lang);
    const where = `/${page.path[lang]}`;
    write(`${page.path[lang]}index.html`, html);
    if (m.title.length > 65) warn(`${where} title is ${m.title.length} characters (aim for 60).`);
    if (!m.description) warn(`${where} has no meta description.`);
    else if (m.description.length > 165) warn(`${where} description is ${m.description.length} characters (aim for 160).`);
    if (titles.has(m.title)) warn(`Same title on ${titles.get(m.title)} and ${where}`); else titles.set(m.title, where);
    if (siteUrl && m.indexable && m.s.sitemap !== false) sitemap.push({ page, url: m.url });
  }
  write("404.html", render({ key: "404", type: "404", entry: {}, name: "", sections: [], path: {} }, defaultLang).html);

  // ----- Start page: sends visitors to their language -----
  write("index.html", redirectPage(`./${defaultLang}/`, urlOf(home, defaultLang), indexing, `<script>(function(){var l=null;try{l=new URLSearchParams(location.search).get("lang")||localStorage.getItem("alfurooj-lang")}catch(e){}if(l!=="ar"&&l!=="en")l=/^ar/i.test(navigator.language||"")?"ar":/^en/i.test(navigator.language||"")?"en":"${defaultLang}";location.replace("./"+l+"/"+location.hash)})()</script><noscript><meta http-equiv="refresh" content="0; url=./${defaultLang}/"></noscript>`));

  // ----- robots.txt + sitemap.xml -----
  const robots = listOf(seo.robotsTxt).length ? seo.robotsTxt : ["User-agent: *", "Allow: /"];
  robots.forEach(l => { if (!/^(#|(user-agent|allow|disallow|crawl-delay|sitemap)\s*:)/i.test(l)) throw new ContentError([`seo.json: the robotsTxt line "${l}" is not valid.`]); });
  if (indexing && robots.some(l => /^disallow\s*:\s*\/\s*$/i.test(l))) warn("seo.json: robotsTxt contains \"Disallow: /\", which blocks the whole site.");
  write("robots.txt", `${robots.join("\n")}\n${siteUrl && indexing ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ""}`);
  if (siteUrl) write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemap.map(({ page, url }) => { const mod = pick(page.entry.updated) || pick(page.entry.date); return `  <url>\n    <loc>${url}</loc>${pageSeo.hreflangs(page).map(([l, u]) => `\n    <xhtml:link rel="alternate" hreflang="${l}" href="${u}"/>`).join("")}${mod ? `\n    <lastmod>${mod}</lastmod>` : ""}\n  </url>`; }).join("\n")}
</urlset>
`);

  // ----- Redirects for the chosen host -----
  const at = p => (isHttp(p) ? p : basePath + encodeURI(p.replace(/^\//, "")));
  if (seo.hosting === "github") {
    redirects.forEach(r => write(/\.\w+$/.test(r.from) ? r.from : `${r.from}index.html`, redirectPage(at(r.to), isHttp(r.to) ? r.to : siteUrl ? siteUrl + encodeURI(r.to) : "", indexing)));
    if (redirects.length) warn("GitHub Pages cannot send real 301/302 responses: redirect pages were written instead.");
  } else if (seo.hosting === "apache") {
    const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    write(".htaccess", `ErrorDocument 404 ${basePath}404.html\nOptions -Indexes\n${redirects.map(r => `RedirectMatch ${r.type} "^${escapeRe(basePath + r.from.slice(1)).replace(/\/$/, "/?")}$" "${at(r.to)}"`).join("\n")}\n`);
  } else write("_redirects", redirects.map(r => `${at(r.from)} ${at(r.to)} ${r.type}`).join("\n") + "\n");

  // ----- What is still open -----
  const { googleTagManagerId: gtm, googleAnalyticsId: ga } = config.analytics;
  if (!gtm && !ga) warn("tracking.json: no Google Tag Manager or GA4 ID, tracking is off.");
  if (gtm && ga) warn("tracking.json: both GTM and GA4 IDs are set. Make sure GA4 is not also inside GTM, or visits count twice.");
  const open = openQuestions(files);
  const blockers = [
    !siteUrl && "seo.json: siteUrl is empty (no canonical, hreflang, structured data or sitemap)",
    !indexing && "seo.json: allowIndexing is false, so every page is hidden from Google (correct for staging)",
    ...open.unconfirmed.map(x => `Not confirmed: ${x}`),
    open.review.length && `Arabic review needed: ${open.review.join(", ")}`
  ].filter(Boolean);
  return { pages: pages.length, files: routes.allPaths.size, warnings, blockers };
}

module.exports = { prepare, buildSite, ROOT };
