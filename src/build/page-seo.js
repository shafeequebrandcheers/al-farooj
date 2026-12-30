/* =========================================================
   PAGE SEO - title, description, canonical, robots, hreflang
   Automatic values, replaced by the page's own "seo" block
   ========================================================= */
const { pick } = require("../shared/helpers.js");
const { ContentError } = require("./load.js");

const fail = message => { throw new ContentError([message]); };
const isHttp = v => /^https?:\/\//i.test(v || "");

module.exports = function createPageSeo({ config, siteUrl, defaultLang, defaultShare, abs, routes }) {
  const { listOf, urlOf } = routes;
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

  return { meta, hreflangs };
};
