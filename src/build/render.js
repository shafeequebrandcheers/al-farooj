/* =========================================================
   RENDER - one finished HTML page (layout + content + head)
   ========================================================= */
const { JSDOM } = require("jsdom");
const { pick, isAvailable } = require("../shared/helpers.js");
const { ContentError } = require("./load.js");
const { LANGS } = require("./routes.js");
const structuredData = require("./structured-data.js");
const createElements = require("../templates/elements.js");
const createContent = require("../templates/content.js");
const renderSections = require("../templates/sections.js");

const LOCALES = { en: "en_US", ar: "ar_SA" };
const isHttp = v => /^https?:\/\//i.test(v || "");
const jsonForHtml = value => JSON.stringify(value).replace(/</g, "\\u003c");
// Interface texts the browser scripts need
const CLIENT_TEXTS = /^(a11y\.(open|close)Menu|form\.(err|msg|status)|consent\.(label|text|accept|decline)|locations\.(openNow|closedNow|nearest|away|locating|locError)|gallery\.viewer)/;

module.exports = function createRenderer(site) {
  const { config, texts, layout, variants, basePath, indexing, seo, routes, pageSeo, assets } = site;
  const { byKey, home, posts, landings, listOf, urlOf, itemById } = routes;
  const translate = lang => (key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.split(`{${k}}`).join(v), texts[lang][key] ?? key);

  // Interface labels: data-i18n (text), data-i18n-aria, data-i18n-placeholder
  function fillLabels(document, t) {
    const each = (attribute, apply) => document.querySelectorAll(`[${attribute}]`).forEach(n => { apply(n, t(n.getAttribute(attribute))); n.removeAttribute(attribute); });
    each("data-i18n", (n, text) => { n.textContent = text; });
    each("data-i18n-aria", (n, text) => n.setAttribute("aria-label", text));
    each("data-i18n-placeholder", (n, text) => n.setAttribute("placeholder", text));
  }

  // Page header + own content of everything except the home page
  function innerPage({ page, lang, t, ui, link, linkTo, h1, crumbs }) {
    const e = page.entry;
    const L = v => pick(v, lang);
    const cover = e.image ? `<figure>${ui.img(e.image, ui.alt(e, L(page.name)), { eager: true, sizes: "(min-width: 860px) 760px, 92vw" })}</figure>` : "";
    const article = () => ui.article(ui.blocks(e.blocks, page.key) + ui.tagList(e.tags), cover);
    const updated = () => pick(e.updated) && t("page.updated", { date: e.updated });
    const kinds = {
      item: () => ({ body: ui.detail(e, L(e.name), { back: linkTo("menu"), backLabel: t("page.back"), orderLabel: t("nav.order"), related: listOf(page.category.items).filter(i => i !== e && pick(i.slug) && isAvailable(i)).slice(0, 4) }) }),
      offer: () => ({ body: ui.detail(e, L(e.title), { back: linkTo("offers"), backLabel: t("page.allOffers"), orderLabel: t("offers.order") }) }),
      branch: () => ({ intro: L(e.address), body: ui.branchExtras(e) }),
      faq: () => ({ body: ui.section(ui.faqList(listOf(e.items), "h2")) }),
      blog: () => ({ body: ui.section(ui.grid(posts.filter(p => (p.languages || LANGS).includes(lang)).map(p => ui.itemCard(p, { name: L(p.label), url: linkTo(`blog/${pick(p.slug)}`), text: L(p.intro), badge: L(p.category), heading: "h2", foot: false })))) }),
      post: () => ({ byline: [L(e.category), e.date, L(e.author) && t("page.by", { author: L(e.author) }), updated()].filter(Boolean).join(" · "), body: article() }),
      landing: () => ({ body: article() }),
      privacy: () => ({ byline: updated(), body: article() }),
      // Shown for any unknown address, so both languages get the same space
      404: () => ({ head: `<section class="page-head theme-dark"><div class="container not-found">${LANGS.map(l => {
        const text = translate(l);
        const target = byKey.get("menu");
        return `<div lang="${l}" dir="${l === "ar" ? "rtl" : "ltr"}"><${l === lang ? "h1" : "h2"}>${ui.esc(text("page.notFound"))}</${l === lang ? "h1" : "h2"}><p class="page-intro">${ui.esc(text("page.notFoundText"))}</p><p class="detail-actions"><a class="btn btn-lg" href="${link(home, l)}">${ui.esc(pick(home.name, l))}</a>${target ? `<a class="btn btn-lg btn-outline" href="${link(target, l)}">${ui.esc(text("nav.menu"))}</a>` : ""}</p></div>`;
      }).join("")}</div></section>` })
    };
    const { head, intro = L(e.intro), byline = "", body = "" } = kinds[page.type] ? kinds[page.type]() : {};
    return { head: head || ui.pageHead(h1, intro, crumbs, byline), body };
  }

  function headTags({ page, lang, m, root, esc, crumbs, isError }) {
    const tag = (attr, name, content) => (content ? `<meta ${attr}="${name}" content="${esc(content)}">` : "");
    const nodes = isError ? [] : structuredData(site, page, lang, m, crumbs);
    const hero = pick(config.hero.image);
    const heroInfo = page.type === "home" && variants[hero];
    return [
      tag("name", "description", m.description),
      tag("name", "robots", indexing ? m.robots : "noindex, nofollow"),
      m.canonical ? `<link rel="canonical" href="${esc(m.canonical)}">` : "",
      ...(m.indexable ? pageSeo.hreflangs(page).map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${esc(u)}">`) : []),
      tag("property", "og:type", page.type === "post" ? "article" : "website"),
      tag("property", "og:site_name", pick(config.brandName, lang)),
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
      `<link rel="icon" href="${config.logo ? esc(isHttp(config.logo) ? config.logo : root + config.logo) : `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#F5B23B"/><text x="50" y="66" font-family="Georgia,serif" font-weight="700" font-style="italic" font-size="46" text-anchor="middle" fill="#140B07">BF</text></svg>')}`}">`,
      heroInfo ? `<link rel="preload" as="image" href="${root}${hero}" imagesrcset="${esc([...heroInfo.v.map(([w, f]) => `${root}${f} ${w}w`), `${root}${hero} ${heroInfo.w}w`].join(", "))}" imagesizes="100vw" fetchpriority="high">` : "",
      nodes.length ? `<script type="application/ld+json">${jsonForHtml({ "@context": "https://schema.org", "@graph": nodes })}</script>` : ""
    ].filter(Boolean).join("\n  ");
  }

  // The little data the browser scripts need
  const clientData = (page, lang) => ({
    lang,
    timeZone: config.timeZone,
    branch: page.branchName,
    texts: Object.fromEntries(Object.entries(texts[lang]).filter(([k]) => CLIENT_TEXTS.test(k))),
    tracking: config.analytics,
    enquiry: { brand: pick(config.brandName, lang), whatsapp: config.contact.whatsapp, branches: listOf(config.branches).map(b => ({ name: pick(b.name, lang), id: pick(b.name), whatsapp: pick(b.whatsapp) })) }
  });

  return function render(page, lang) {
    const isError = page.type === "404";
    const fail = message => { throw new ContentError([`${page.key}: ${message}`]); };
    const t = translate(lang);
    const L = v => pick(v, lang);
    // 404.html is shown at any depth, so it needs addresses from the domain root
    const root = isError ? basePath : "../".repeat(page.path[lang].split("/").length - 1);
    const link = (target, l = lang) => root + encodeURI(target.path[l] || (target.parent && target.parent.path[l]) || home.path[l]);
    const linkTo = key => { const p = byKey.get(key); return p ? link(p) : fail(`link to unknown page "page:${key}".`); };
    const detailUrl = (section, entry) => { const p = pick(entry.slug) && byKey.get(`${section}/${pick(entry.slug)}`); return p ? link(p) : ""; };
    const m = isError ? { h1: t("page.notFound"), title: `${t("page.notFound")} | ${L(config.brandName)}`, description: t("page.notFoundText"), robots: "noindex" } : pageSeo.meta(page, lang);

    const dom = new JSDOM(layout);
    const { document } = dom.window;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    fillLabels(document, t);
    const elements = createElements({ document, config, lang, root, t, variants, detailUrl });
    const ui = createContent({ config, lang, root, t, elements, linkTo, itemById, fail });

    // ----- Main content -----
    const crumbs = [];
    const main = document.getElementById("main");
    main.replaceChildren(...page.sections.map(id => document.getElementById(id)));
    if (!page.sections.includes("gallery")) document.getElementById("lightbox").remove();
    if (page.type !== "home") {
      document.documentElement.classList.add("inner-page");
      if (!isError) {
        for (let p = page; p; p = p.parent) crumbs.unshift({ name: L(p.name), href: link(p), url: urlOf(p, lang) });
        crumbs.unshift({ name: L(home.name), href: link(home), url: urlOf(home, lang) });
      }
      const inner = innerPage({ page, lang, t, ui, link, linkTo, h1: m.h1, crumbs });
      main.insertAdjacentHTML("afterbegin", inner.head);
      main.insertAdjacentHTML("beforeend", inner.body);
    }
    // These pages already have a title, so the section title is kept for screen readers only
    if (["menu", "category", "offers", "branches", "branch"].includes(page.type)) document.querySelectorAll("#menu, #offers, #locations").forEach(s => {
      s.querySelectorAll(".section-header > .eyebrow, .section-header > p:not([role])").forEach(n => n.remove());
      s.querySelector(".section-header").classList.add("is-compact");
      s.querySelector("h2").classList.add("sr-only-text");
    });
    renderSections({ document, config, t, page, detailUrl, linkTo, elements });

    // ----- Footer links to pages that are not in the main navigation -----
    const footer = document.querySelector(".footer-links");
    ["blog", "faq", "contact", "privacy", ...landings.map(p => pick(p.slug))].map(k => byKey.get(k)).filter(p => p && p.path[lang]).forEach(p =>
      footer.insertAdjacentHTML("beforeend", `<li><a href="${ui.esc(link(p))}">${ui.esc(L(p.name))}</a></li>`));
    footer.insertAdjacentHTML("beforeend", `<li><button type="button" class="link-button" id="cookie-settings" hidden>${ui.esc(t("consent.settings"))}</button></li>`);

    // ----- "#section" links: navigation goes to the real pages, others stay when the section is here -----
    const urls = { home: link(home), signature: `${link(home)}#signature`, gallery: `${linkTo("about")}#gallery`, features: `${link(home)}#features` };
    [["menu"], ["offers"], ["about"], ["catering"], ["contact"], ["branches", "locations"]].forEach(([key, hash = key]) => { if (byKey.has(key)) urls[hash] = linkTo(key); });
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      const hash = a.getAttribute("href").slice(1);
      if (!hash || !urls[hash]) return;
      const nav = a.hasAttribute("data-nav") && !["signature", "gallery"].includes(hash);
      if (nav || !document.getElementById(hash)) a.setAttribute("href", urls[hash]);
    });

    const cateringLink = document.getElementById("catering-cta");
    if (cateringLink && !document.getElementById("contact") && byKey.has("catering")) cateringLink.setAttribute("href", `${linkTo("catering")}#contact`);

    // ----- Language switch: the same page in the other language -----
    const other = lang === "ar" ? "en" : "ar";
    document.querySelectorAll("[data-lang-toggle]").forEach(a => {
      a.setAttribute("href", isError ? link(home, other) : link(page, other));
      a.setAttribute("hreflang", other);
      a.querySelectorAll("[lang]").forEach(s => s.classList.toggle("is-active", s.getAttribute("lang") === lang));
    });

    // ----- Head + scripts -----
    document.title = m.title;
    document.querySelector("title").insertAdjacentHTML("afterend", `\n  ${headTags({ page, lang, m, root, esc: ui.esc, crumbs, isError })}`);
    document.head.insertAdjacentHTML("beforeend", `  <link rel="stylesheet" href="${root}${assets.css}">\n`);
    document.body.insertAdjacentHTML("beforeend", `<script>window.SITE=${jsonForHtml(clientData(page, lang))}</script>\n<script src="${root}${assets.js}"></script>\n`);

    const html = dom.serialize().replace(/<!--[\s\S]*?-->\s*/g, "");
    dom.window.close();
    return { html, m };
  };
};
