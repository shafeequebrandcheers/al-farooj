/* =========================================================
   STRUCTURED DATA - one JSON-LD graph per page and language
   ========================================================= */
const { itemPrice, isAvailable, pick } = require("../shared/helpers.js");
const { ContentError } = require("./load.js");

const isHttp = v => /^https?:\/\//i.test(v || "");

// { en, ar } -> plain text in one language, everywhere in the config
function localize(value, lang) {
  if (Array.isArray(value)) return value.map(v => localize(v, lang));
  if (value && typeof value === "object") {
    if ("en" in value || "ar" in value) return pick(value, lang);
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localize(v, lang)]));
  }
  return value;
}
const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)));

function createNodes(config, siteUrl, lang, abs) {
  const c = localize(config, lang);
  const org = `${siteUrl}/#organization`;
  const brand = c.brandName;
  const other = pick(config.brandName, lang === "ar" ? "en" : "ar");
  const currency = pick(config.currency) || "SAR";

  return {
    organization: () => clean({
      "@type": "Organization", "@id": org, name: brand, alternateName: other !== brand ? other : undefined, url: `${siteUrl}/`,
      logo: abs(c.logo) || undefined, telephone: pick((c.contact || {}).phone), email: pick((c.contact || {}).email),
      sameAs: (c.social || []).map(s => pick(s.url)).filter(isHttp)
    }),
    website: homeUrl => ({ "@type": "WebSite", "@id": `${siteUrl}/#website-${lang}`, name: brand, url: homeUrl, inLanguage: lang, publisher: { "@id": org } }),
    breadcrumbs: crumbs => ({ "@type": "BreadcrumbList", itemListElement: crumbs.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: x.url })) }),
    restaurant(index, url, menuUrl) {
      const b = c.branches[index];
      const main = c.contact || {};
      const special = (b.specialHours || []).map(h => clean({ "@type": "OpeningHoursSpecification", validFrom: h.date, validThrough: h.date, opens: h.open || "00:00", closes: h.close || "00:00" }));
      return clean({
        "@type": "Restaurant",
        name: c.branches.length > 1 ? `${brand} - ${b.name}` : brand,
        alternateName: other !== brand ? other : undefined,
        description: c.description,
        servesCuisine: c.seo.cuisine,
        priceRange: pick(c.seo.priceRange),
        acceptsReservations: false,
        telephone: pick(b.phone) || pick(main.phone),
        email: pick(main.email),
        url,
        image: [...(b.images || []), c.seo.shareImage, c.hero.image, c.logo].map(abs).filter(Boolean),
        logo: abs(c.logo),
        sameAs: [...(c.social || []).map(s => pick(s.url)), pick(b.googleBusinessProfile)].filter(isHttp),
        address: clean({ "@type": "PostalAddress", streetAddress: pick(b.address), addressLocality: pick(c.city), postalCode: pick(b.postalCode), addressCountry: pick(c.country) || "SA" }),
        geo: b.geo && pick(b.geo.lat) && pick(b.geo.lng) ? { "@type": "GeoCoordinates", latitude: pick(b.geo.lat), longitude: pick(b.geo.lng) } : undefined,
        openingHours: b.schemaHours,
        hasMap: pick(b.mapLink),
        "@id": `${siteUrl}/#restaurant-${pick(b.slug) || index + 1}`,
        specialOpeningHoursSpecification: special, hasMenu: menuUrl, parentOrganization: { "@id": org }
      });
    },
    menuItem(item, url) {
      const price = itemPrice(item);
      return clean({ "@type": "MenuItem", name: pick(item.name, lang), description: pick(item.description, lang), image: abs(item.image) || undefined, url,
        offers: price ? { "@type": "Offer", price, priceCurrency: currency } : undefined });
    },
    menu(sections, url, itemUrl) {
      return { "@type": "Menu", "@id": `${url}#menu-data`, name: `${brand} - ${pick(config.pages.menu.label, lang)}`, url, inLanguage: lang,
        hasMenuSection: sections.map(s => ({ "@type": "MenuSection", name: pick(s.name, lang), hasMenuItem: s.items.map(i => this.menuItem(i, itemUrl(i))) })) };
    },
    offer: (o, url) => clean({ "@type": "Offer", name: pick(o.title, lang), description: pick(o.description, lang), image: abs(o.image) || undefined, url,
      price: pick(o.price), priceCurrency: pick(o.price) ? currency : undefined, validFrom: pick(o.startDate), validThrough: pick(o.endDate), offeredBy: { "@id": org } }),
    faq: (items, plain) => ({ "@type": "FAQPage", inLanguage: lang, mainEntity: items.map(f => ({ "@type": "Question", name: pick(f.q, lang), acceptedAnswer: { "@type": "Answer", text: plain(pick(f.a, lang)) } })) }),
    post: (p, url, h1, description) => clean({ "@type": "BlogPosting", headline: h1, description, image: abs(p.image) || undefined, datePublished: p.date, dateModified: pick(p.updated) || p.date,
      author: { "@type": pick(p.author) === pick(config.brandName) ? "Organization" : "Person", name: pick(p.author, lang) || brand }, publisher: { "@id": org }, mainEntityOfPage: url, inLanguage: lang })
  };
};

function checkCustomSchema(value, key) {
  const nodes = Array.isArray(value) ? value : value["@graph"] || [value];
  nodes.forEach(n => { if (!n || typeof n !== "object" || !n["@type"]) throw new ContentError([`${key}: customSchema: every object needs an "@type".`]); });
  return nodes.map(({ "@context": _, ...n }) => n);
}

// All JSON-LD nodes of one page: automatic ones, filtered by schemaTypes, plus customSchema
function structuredData({ config, siteUrl, abs, routes, warn }, page, lang, m, crumbs) {
  const { byKey, urlOf, menu, branches, home, listOf } = routes;
  const s = m.s;
  let nodes = [];
  if (siteUrl && s.schema !== false) {
    const g = createNodes(config, siteUrl, lang, abs);
    const menuPage = byKey.get("menu");
    const menuUrl = menuPage && urlOf(menuPage, lang);
    const itemUrl = i => { const p = pick(i.slug) && byKey.get(`menu/${pick(i.slug)}`); return p ? urlOf(p, lang) : undefined; };
    const branchUrl = b => { const p = pick(b.slug) && byKey.get(`branches/${pick(b.slug)}`); return urlOf(p || home, lang); };
    const sections = list => list.map(c => ({ ...c, items: listOf(c.items).filter(i => isAvailable(i)) })).filter(c => c.items.length);
    const plain = v => v.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*+/g, "");
    nodes.push(g.organization());
    if (page.type === "home") nodes.push(g.website(m.url));
    else nodes.push(g.breadcrumbs(crumbs));
    if (["home", "branches"].includes(page.type)) branches.forEach((b, i) => nodes.push(g.restaurant(i, branchUrl(b), menuUrl)));
    if (page.type === "branch") nodes.push(g.restaurant(page.branch, m.url, menuUrl));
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

module.exports = structuredData;
