#!/usr/bin/env node
/* =========================================================
   SITE BUILDER (no dependencies - needs Node.js only)
   ---------------------------------------------------------
   Packages the site into dist/ for upload and writes the
   SEO-ready parts that must exist in the HTML itself
   (search engines and link previews may not run JavaScript):

     - <title>, meta description, Open Graph / Twitter tags
     - canonical URL and Search Console verification tag
     - Restaurant structured data (JSON-LD, incl. full menu)
     - sitemap.xml and robots.txt

   Usage:
     node build.js
     node build.js --base-url https://www.example.com   (overrides seo.siteUrl)
     node build.js --strict                             (fail if placeholders remain)
   ========================================================= */

const fs = require("fs");
const path = require("path");
const { restaurantSchema, pick } = require("./js/schema.js");

const ROOT = __dirname;
const DIST = path.join(ROOT, "dist");

const argv = process.argv.slice(2);
const argValue = name => { const i = argv.indexOf(`--${name}`); return i > -1 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : ""; };
const strict = argv.includes("--strict");

const fail = message => { console.error(`✗ ${message}`); process.exit(1); };
const escapeHtml = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isHttpUrl = value => /^https?:\/\//i.test(value || "");

// ---------- Load config ----------
let source = fs.readFileSync(path.join(ROOT, "config.js"), "utf8");
let config;
try {
  config = new Function(`${source}\n;return restaurantConfig;`)();
} catch (error) {
  fail(`config.js has a syntax error: ${error.message}`);
}

// ---------- Copy assets ----------
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
["css", "js", "i18n", "images"].forEach(dir => {
  if (fs.existsSync(path.join(ROOT, dir))) fs.cpSync(path.join(ROOT, dir), path.join(DIST, dir), { recursive: true });
});

// Clear local image paths whose file does not exist (placeholders show instead of broken images)
const missing = [];
source = source.split("\n").map(line => line.trim().startsWith("//") ? line :
  line.replace(/(:\s*)"(images\/[^"]+)"/g, (whole, prefix, rel) => {
    if (fs.existsSync(path.join(ROOT, rel))) return whole;
    missing.push(rel);
    return `${prefix}""`;
  })).join("\n");
if (missing.length) config = new Function(`${source}\n;return restaurantConfig;`)();
fs.writeFileSync(path.join(DIST, "config.js"), source);

// ---------- SEO values ----------
const seo = config.seo || {};
const siteUrl = (argValue("base-url") || (isHttpUrl(seo.siteUrl) ? seo.siteUrl : "")).replace(/\/+$/, "");
const brand = pick(config.brandName);
const tagline = pick(config.tagline);
const title = tagline ? `${brand} - ${tagline}` : brand;
const description = pick(config.description) || tagline;
const toAbsolute = value => !value ? "" : isHttpUrl(value) ? value : siteUrl ? `${siteUrl}/${value.replace(/^\.?\//, "")}` : "";
const localOg = ["images/og.jpg", "images/og.png"].find(file => fs.existsSync(path.join(ROOT, file)));
const shareImage = toAbsolute(seo.shareImage) || toAbsolute(localOg) || toAbsolute(config.hero && config.hero.image) || toAbsolute(config.logo);

const schema = restaurantSchema(config, siteUrl ? `${siteUrl}/` : "");
const headExtras = [
  siteUrl ? `<link rel="canonical" href="${escapeHtml(`${siteUrl}/`)}">` : "",
  siteUrl ? `<meta property="og:url" content="${escapeHtml(`${siteUrl}/`)}">` : "",
  siteUrl ? `<link rel="alternate" hreflang="en" href="${escapeHtml(`${siteUrl}/?lang=en`)}">` : "",
  siteUrl ? `<link rel="alternate" hreflang="ar" href="${escapeHtml(`${siteUrl}/?lang=ar`)}">` : "",
  siteUrl ? `<link rel="alternate" hreflang="x-default" href="${escapeHtml(`${siteUrl}/`)}">` : "",
  seo.googleSiteVerification ? `<meta name="google-site-verification" content="${escapeHtml(seo.googleSiteVerification)}">` : "",
  config.logo ? `<link rel="icon" href="${escapeHtml(config.logo)}">` : "",
  `<script type="application/ld+json" id="ld-restaurant">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>`
].filter(Boolean).join("\n  ");

let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8")
  .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
  .replace(/(id="meta-description" content=")[^"]*"/, `$1${escapeHtml(description)}"`)
  .replace(/(property="og:site_name" content=")[^"]*"/, `$1${escapeHtml(brand)}"`)
  .replace(/(property="og:title" content=")[^"]*"/, `$1${escapeHtml(title)}"`)
  .replace(/(property="og:description" content=")[^"]*"/, `$1${escapeHtml(description)}"`)
  .replace(/(property="og:image" content=")[^"]*"/, `$1${escapeHtml(shareImage)}"`)
  .replace("<!--BUILD:HEAD-->", headExtras);
if (config.logo) html = html.replace(/\s*<link rel="icon" id="favicon" href="data:,">/, "");
fs.writeFileSync(path.join(DIST, "index.html"), html);

// ---------- robots.txt & sitemap.xml ----------
fs.writeFileSync(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n${siteUrl ? `\nSitemap: ${siteUrl}/sitemap.xml\n` : ""}`);
if (siteUrl) {
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(DIST, "sitemap.xml"),
`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${["", "?lang=ar"].map(q => `  <url>
    <loc>${escapeHtml(`${siteUrl}/${q}`)}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${escapeHtml(`${siteUrl}/?lang=en`)}"/>
    <xhtml:link rel="alternate" hreflang="ar" href="${escapeHtml(`${siteUrl}/?lang=ar`)}"/>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${q ? "0.9" : "1.0"}</priority>
  </url>`).join("\n")}
</urlset>
`);
}

// ---------- Report ----------
console.log(`✓ Built ${brand} into dist/`);
const warnings = [];
if (!siteUrl) warnings.push("seo.siteUrl is empty: no canonical URL or sitemap.xml written (set it, or pass --base-url).");
if (!shareImage) warnings.push(localOg && !siteUrl
  ? "images/og.jpg found, but link previews need seo.siteUrl to build its full URL."
  : "No link-preview image: set seo.shareImage or add images/og.jpg (1200 x 630).");
if (missing.length) warnings.push(`Image files not found (placeholders used): ${[...new Set(missing)].join(", ")}`);
if (!(config.analytics || {}).googleAnalyticsId) warnings.push("analytics.googleAnalyticsId is empty: GA4 is off.");

const placeholderCount = (fs.readFileSync(path.join(ROOT, "config.js"), "utf8").match(/\/\/\s*PLACEHOLDER/g) || []).length;
const dummyNumber = /9665?0+\b/.test(String((config.contact || {}).whatsapp));
const placeholderIssues = [];
if (placeholderCount > 0) placeholderIssues.push(`${placeholderCount} block(s) in config.js are still marked PLACEHOLDER.`);
if (dummyNumber) placeholderIssues.push("contact.whatsapp is still the dummy number.");

// Translation files must have the same keys
const dict = {};
try { new Function("window", ["en", "ar"].map(l => fs.readFileSync(path.join(ROOT, "i18n", `${l}.js`), "utf8")).join("\n"))({ I18N: dict }); }
catch (error) { fail(`i18n files have a syntax error: ${error.message}`); }
const enKeys = Object.keys(dict.en || {}), arKeys = Object.keys(dict.ar || {});
const missingAr = enKeys.filter(k => !arKeys.includes(k)), missingEn = arKeys.filter(k => !enKeys.includes(k));
if (missingAr.length) warnings.push(`Missing in i18n/ar.js: ${missingAr.join(", ")}`);
if (missingEn.length) warnings.push(`Missing in i18n/en.js: ${missingEn.join(", ")}`);
const reviewCount = ["config.js", "i18n/ar.js"].reduce((n, f) => n + (fs.readFileSync(path.join(ROOT, f), "utf8").match(/\/\/.*REVIEW/g) || []).length, 0);
if (reviewCount) warnings.push(`${reviewCount} Arabic line(s) marked // REVIEW need a native-speaker check.`);

[...warnings, ...placeholderIssues].forEach(w => console.log(`  ! ${w}`));
if (strict && placeholderIssues.length) fail("Placeholder content remains - not ready to publish (SOP 7.2: publish only client-confirmed information).");
console.log("\nUpload the dist/ folder to the client's host (HTTPS).");
