/* =========================================================
   ROUTES - decides which pages exist and their addresses
   ========================================================= */
const { pick, isAvailable } = require("../shared/helpers.js");
const { ContentError } = require("./load.js");

const LANGS = ["en", "ar"];
const fail = message => { throw new ContentError([message]); };

module.exports = function createRoutes(config, siteUrl) {
  const pagesConfig = config.pages;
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

  const standard = (key, sections) => addPage({ key, type: key, entry: pagesConfig[key] || fail(`content/pages/${key}.json is missing`), name: pagesConfig[key].label, sections });
  const home = standard("home", ["home", "signature", "menu", "offers", "about", "features", "testimonials", "catering", "locations"]);
  if (menu.length) {
    const menuPage = standard("menu", ["menu"]);
    menu.forEach((cat, index) => {
      if (pick(cat.slug)) addPage({ key: `menu/${pick(cat.slug)}`, type: "category", entry: cat, name: cat.name, parent: menuPage, sections: ["menu"], category: index });
      listOf(cat.items).filter(i => pick(i.slug) && isAvailable(i)).forEach(item =>
        addPage({ key: `menu/${pick(item.slug)}`, type: "item", entry: item, name: item.name, parent: menuPage, sections: [], category: cat }));
    });
  }
  if (offers.length) {
    const offersPage = standard("offers", ["offers"]);
    offers.filter(o => pick(o.slug)).forEach(o => addPage({ key: `offers/${pick(o.slug)}`, type: "offer", entry: o, name: o.title, parent: offersPage, sections: [] }));
  }
  standard("about", ["about", "features", "gallery"]);
  if ((config.catering || {}).enabled) standard("catering", ["catering", "contact"]);
  if (branches.length) {
    const branchesPage = standard("branches", ["locations"]);
    branches.forEach((b, index) => { if (pick(b.slug)) addPage({ key: `branches/${pick(b.slug)}`, type: "branch", entry: b, name: b.name, parent: branchesPage, sections: ["locations"], branch: index, branchName: pick(b.name) }); });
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
  const itemById = id => menu.flatMap(c => listOf(c.items)).find(i => i.id === id) || fail(`There is no menu item with id "${id}"`);

  return { pages, byKey, allPaths, home, menu, offers, branches, posts, landings, listOf, urlOf, itemById };
};
// Every "page:..." link in published content must lead to a real page
function checkLinks(files, byKey) {
  const problems = [];
  Object.entries(files).forEach(([file, data]) => {
    if (/^(blog|landing)\//.test(file) && data.published !== true) return;
    (JSON.stringify(data).match(/(?<=\(|")page:[^\s)"]+/g) || []).forEach(link => { if (!byKey.has(link.slice(5))) problems.push(`${file}: the link "${link}" does not lead to a page.`); });
  });
  if (problems.length) throw new ContentError([...new Set(problems)]);
}

module.exports.LANGS = LANGS;
module.exports.checkLinks = checkLinks;

