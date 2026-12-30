/* =========================================================
   STRUCTURED DATA - one JSON-LD graph per page and language
   ========================================================= */
const { restaurantSchema, itemPrice, pick } = require("../js/schema.js");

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

module.exports = function createSchema(config, siteUrl, lang, abs) {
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
      const { "@context": _, hasMenu, ...node } = restaurantSchema({ ...c, branches: [b] }, `${siteUrl}/`);
      const special = (b.specialHours || []).map(h => clean({ "@type": "OpeningHoursSpecification", validFrom: h.date, validThrough: h.date, opens: h.open || "00:00", closes: h.close || "00:00" }));
      return clean({
        ...node, "@id": `${siteUrl}/#restaurant-${pick(b.slug) || index + 1}`, url,
        name: c.branches.length > 1 ? `${brand} - ${b.name}` : brand,
        alternateName: other !== brand ? other : undefined,
        image: [...(b.images || []).map(i => abs(i.image || i)), ...(node.image || [])],
        sameAs: [...(node.sameAs || []), pick(b.googleBusinessProfile)].filter(isHttp),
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
        hasMenuSection: sections.map(s => ({ "@type": "MenuSection", name: pick(s.category, lang), hasMenuItem: s.items.map(i => this.menuItem(i, itemUrl(i))) })) };
    },
    offer: (o, url) => clean({ "@type": "Offer", name: pick(o.title, lang), description: pick(o.description, lang), image: abs(o.image) || undefined, url,
      price: pick(o.price), priceCurrency: pick(o.price) ? currency : undefined, validFrom: pick(o.startDate), validThrough: pick(o.endDate), offeredBy: { "@id": org } }),
    faq: (items, plain) => ({ "@type": "FAQPage", inLanguage: lang, mainEntity: items.map(f => ({ "@type": "Question", name: pick(f.q, lang), acceptedAnswer: { "@type": "Answer", text: plain(pick(f.a, lang)) } })) }),
    post: (p, url, h1, description) => clean({ "@type": "BlogPosting", headline: h1, description, image: abs(p.image) || undefined, datePublished: p.date, dateModified: pick(p.updated) || p.date,
      author: { "@type": pick(p.author) === pick(config.brandName) ? "Organization" : "Person", name: pick(p.author, lang) || brand }, publisher: { "@id": org }, mainEntityOfPage: url, inLanguage: lang })
  };
};
