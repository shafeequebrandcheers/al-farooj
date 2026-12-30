/* =========================================================
   SECTIONS - fills the sections of layout.html with content
   Runs at build time only. A section that is not on the page
   is skipped; a section without content is hidden together
   with its navigation links.
   ========================================================= */
const { pick, whatsappLink, isAvailable } = require("../shared/helpers.js");

/* page: { category } or { branch } limits the menu / branches section to that one entry */
module.exports = function renderSections({ document, config, t, page, detailUrl, elements }) {
  const { L, el, svgIcon, safeUrl, placeholder, altOf, picture, formatPrice, sizeList, orderButton, dishCard } = elements;
  const contact = config.contact || {};
  const list = value => (Array.isArray(value) ? value.filter(item => item && typeof item === "object") : []);
  const strings = value => (Array.isArray(value) ? value.map(L).filter(Boolean) : []);
  const $ = id => document.getElementById(id);
  const setText = (id, value) => { const node = $(id); if (node) node.textContent = value; };
  const telHref = phone => `tel:${String(phone).replace(/[^\d+]/g, "")}`;
  const isRtl = () => document.documentElement.dir === "rtl";
  const brand = () => L(config.brandName);
  const linked = (url, text) => (url ? el("a", { href: url, text }) : text);
  const branchNames = entry => (entry.branches || []).map(slug => L(config.branches.find(b => pick(b.slug) === slug).name));
  const allBranches = () => list(config.branches).filter((b, i) => page.branch === undefined || page.branch === i);

  // Staggered reveal: give each .reveal sibling a small delay
  const stagger = (nodes, step = 0.08) => nodes.forEach((n, i) => n.style.setProperty("--d", `${(i % 6) * step}s`));

  function hideSection(id) {
    const section = $(id);
    if (section) section.hidden = true;
    document.querySelectorAll(`[data-nav="${id}"]`).forEach(link => { (link.closest("li") || link).hidden = true; });
  }

  // ---------- Brand ----------
  function renderBrand() {
    const name = brand();
    const otherLang = isRtl() ? "en" : "ar";
    const other = pick(config.brandName, otherLang);
    setText("brand-name", name);
    setText("footer-brand", name);
    setText("footer-wordmark", name);
    const alt = $("brand-name-alt");
    alt.textContent = other && other !== name ? other : "";
    alt.hidden = !alt.textContent;
    alt.lang = otherLang;

    const mark = $("logo-mark");
    const logo = safeUrl(config.logo);
    if (logo) {
      mark.closest(".logo").classList.add("has-image");
      mark.replaceChildren(el("img", { src: logo, alt: "" }));
      $("brand-name").closest(".logo-words").classList.add("sr-only-text");
    } else {
      // Initials from the English name, skipping "Al": "Broast Al Furooj" -> "BF"
      mark.textContent = pick(config.brandName, "en").split(/\s+/).filter(w => w && !/^al$/i.test(w)).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join("") || "B";
    }
    setText("footer-tagline", L(config.tagline));
    setText("footer-copyright", t("footer.rights", { year: new Date().getFullYear(), brand: name }));
  }

  // ---------- WhatsApp & call links ----------
  function renderWhatsApp() {
    const href = whatsappLink(contact.whatsapp, L(config.whatsappGreeting) || `Hello ${brand()}, I have a question.`);
    document.querySelectorAll("[data-whatsapp]").forEach(link => { if (href) link.href = href; else link.hidden = true; });
    $("whatsapp-float").hidden = !href || config.whatsappButton === false;

    const phone = pick(contact.phone) || pick((list(config.branches)[0] || {}).phone);
    ["mobile-call", "journey-call"].forEach(id => { const a = $(id); if (!a) return; if (phone) a.href = telHref(phone); else a.hidden = true; });
  }

  // ---------- Hero ----------
  function renderHero() {
    if (!$("home")) return;
    const hero = config.hero || {};
    const eyebrow = $("hero-eyebrow");
    eyebrow.textContent = L(hero.eyebrow);
    eyebrow.hidden = !L(hero.eyebrow);

    // Headline split into words for the reveal; the last sentence gets the accent style
    const headline = L(hero.headline) || L(config.tagline);
    const parts = headline.match(/^(.*[.!?؟])\s+([^.!?؟]+[.!?؟]?)$/);
    const title = $("hero-title");
    title.replaceChildren();
    let i = 0;
    const words = (str, cls) => {
      const line = el("span", { className: `line ${cls || ""}`.trim() });
      str.split(/\s+/).filter(Boolean).forEach((w, idx, arr) => {
        line.append(el("span", { className: "word" }, el("span", { className: "word-inner", style: `--i:${i++}`, text: w })));
        if (idx < arr.length - 1) line.append(" ");
      });
      return line;
    };
    if (parts) title.append(words(parts[1]), " ", words(parts[2], "accent"));
    else title.append(words(headline));

    setText("hero-text", L(hero.description) || L(config.description));

    $("hero-highlights").replaceChildren(...strings(hero.highlights).map(item => el("li", {}, [svgIcon("i-check"), item])));

    $("hero-cards").replaceChildren(...list(hero.cards).map(c => el("div", { className: "hero-card glass" }, [
      el("span", { className: "hero-card-icon", text: L(c.icon) || "★" }),
      el("div", {}, [el("strong", { text: L(c.title) }), L(c.text) ? el("span", { text: L(c.text) }) : null])
    ])));


    // Fade-in sequence after the headline
    const delay = 0.35 + i * 0.08;
    [[eyebrow, -delay + 0.15], [$("hero-text"), 0], [document.querySelector(".hero-actions"), 0.12], [$("hero-highlights"), 0.24], [$("hero-cards"), 0.36]].forEach(([node, extra]) => {
      if (!node) return;
      node.classList.add("hero-fade");
      node.style.setProperty("--delay", `${(delay + extra).toFixed(2)}s`);
    });

    // Photo (a video, if set, is started by the browser script)
    const media = $("hero-media");
    if (safeUrl(hero.image)) media.replaceChildren(picture(hero.image, "", { eager: true }));
    else media.classList.add("is-placeholder");
    if (safeUrl(hero.video)) media.dataset.video = safeUrl(hero.video);
  }

  // ---------- Marquee ----------
  function renderMarquee() {
    if (!$("marquee-track")) return;
    const items = [1, 2, 3, 4, 5, 6].map(n => t(`marquee.${n}`)).filter(s => !/^marquee\./.test(s));
    const group = () => el("div", { className: "marquee-group" }, [...items, ...items].map(s => el("span", { text: s })));
    $("marquee-track").replaceChildren(group(), group());
  }

  // ---------- Features ----------
  function renderFeatures() {
    const items = list(config.features);
    if (!items.length) return hideSection("features");
    if (!$("features-grid")) return;
    const nodes = items.map(f => el("div", { className: "feature reveal" }, [
      el("span", { className: "feature-icon", "aria-hidden": "true", text: L(f.icon) || "★" }),
      el("div", {}, [el("h3", { text: L(f.title) }), L(f.text) ? el("p", { text: L(f.text) }) : null])
    ]));
    stagger(nodes);
    $("features-grid").replaceChildren(...nodes);
  }

  // ---------- Signature dishes ----------
  function renderSignature() {
    const dishes = list(config.signatureDishes);
    if (!dishes.length) return hideSection("signature");
    if (!$("signature-grid")) return;
    const nodes = dishes.map(dish => {
      const card = dishCard(dish, { sizes: "(min-width: 1080px) 300px, (min-width: 720px) 44vw, 82vw" });
      card.classList.add("reveal");
      return card;
    });
    stagger(nodes, 0.1);
    $("signature-grid").replaceChildren(...nodes);
  }

  // ---------- Offers ----------
  function renderOffers() {
    const offers = list(config.offers).filter(o => L(o.title) && isAvailable(o, pick(config.timeZone)));
    if (!offers.length) return hideSection("offers");
    if (!$("offers-grid")) return;
    const bg = safeUrl((config.backgrounds || {}).offers);
    if (bg) $("offers").dataset.bg = bg;
    const nodes = offers.map(offer => {
      const title = L(offer.title);
      const price = formatPrice(offer.price);
      const now = Number(pick(offer.price));
      const was = Number(pick(offer.oldPrice));
      const save = was && now ? Math.round(was - now) : 0;
      if (price && was) price.append(el("span", { className: "price-old", text: `${was} ${t("currency")}` }));
      return el("article", { className: "offer-card reveal", "data-ends": pick(offer.endDate) }, [
        el("div", { className: "offer-body" }, [
          el("span", { className: "offer-label", text: t("offers.label") }),
          el("h3", {}, linked(detailUrl("offers", offer), title)),
          L(offer.description) ? el("p", { text: L(offer.description) }) : null,
          price ? el("div", { className: "offer-price" }, price) : null,
          L(offer.note) ? el("p", { className: "offer-note", text: L(offer.note) }) : null,
          orderButton(title, "btn", t("offers.order"), offer)
        ]),
        el("div", { className: "offer-media" }, [
          picture(offer.image, altOf(offer, title), { emojiFrom: "family feast", sizes: "(min-width: 1180px) 600px, 100vw" }),
          save > 0 ? el("span", { className: "offer-save", text: t("offers.save", { n: save }) }) : null
        ])
      ]);
    });
    stagger(nodes, 0.12);
    $("offers-grid").replaceChildren(...nodes);
  }

  // ---------- Digital menu ----------
  function renderMenu() {
    const all = list(config.menu);
    if (!all.some(c => L(c.name) && list(c.items).length)) return hideSection("menu");
    if (!$("menu-tabs")) return;
    // A category page shows only its own category
    const categories = (page.category !== undefined ? [all[page.category]] : all)
      .map(c => ({ ...c, items: list(c.items).filter(i => isAvailable(i)) })).filter(c => L(c.name) && c.items.length);
    document.querySelector(".menu-tabs-wrap").hidden = categories.length < 2;

    const tabs = $("menu-tabs");
    const panels = $("menu-panels");
    tabs.querySelectorAll('[role="tab"]').forEach(tab => tab.remove());
    panels.replaceChildren();

    categories.forEach((cat, index) => {
      const id = `menu-cat-${index + 1}`;
      const items = list(cat.items).filter(i => L(i.name));
      const selected = index === 0;
      tabs.append(el("button", {
        type: "button", className: "menu-tab", role: "tab", id: `${id}-tab`,
        "aria-controls": id, "aria-selected": String(selected), tabindex: selected ? "0" : "-1"
      }, [L(cat.name), el("span", { className: "count", text: items.length })]));

      const grid = el("div", { className: "menu-grid" }, items.map((item, n) => {
        const node = menuItem(item);
        node.style.setProperty("--n", n);
        return node;
      }));
      const panel = el("div", { className: "menu-panel", id, role: "tabpanel", "aria-labelledby": `${id}-tab`, tabindex: "0" }, [
        el("h3", { className: "menu-category-title" }, categories.length > 1 ? linked(detailUrl("menu", cat), L(cat.name)) : L(cat.name)), grid
      ]);
      panel.hidden = !selected;
      panels.append(panel);
    });
    setText("menu-note", L(config.menuNote));
  }

  function menuItem(item) {
    const name = L(item.name);
    const sizes = list(item.sizes).filter(s => L(s.label) && pick(s.price));
    const tags = strings(item.tags).map(tag => {
      const key = tag.toLowerCase();
      const label = t(`tag.${key}`);
      const text = label.startsWith("tag.") ? tag : label;
      return el("span", { className: `tag tag-${key}`, text: key === "spicy" ? `🌶 ${text}` : text });
    });
    return el("article", { className: "menu-item spot" }, [
      el("div", { className: "menu-item-media" }, picture(item.image, altOf(item, name), { emojiFrom: item.name, sizes: "112px" })),
      el("div", { className: "menu-item-body" }, [
        el("div", { className: "menu-item-head" }, [el("h4", {}, linked(detailUrl("menu", item), name)), sizes.length ? null : formatPrice(item.price)]),
        L(item.description) ? el("p", { text: L(item.description) }) : null,
        (item.branches || []).length ? el("p", { className: "menu-item-branches", text: `${t("page.availableAt")}: ${branchNames(item).join(isRtl() ? "، " : ", ")}` }) : null,
        sizes.length ? sizeList(item) : null,
        el("div", { className: "menu-item-foot" }, [...tags, orderButton(name, "menu-order", t("menu.order"), item)])
      ])
    ]);
  }

  // ---------- Stats ----------
  function renderStats() {
    const stats = list(config.stats).map(s => {
      const value = s.value === "branches" ? list(config.branches).length : Number(pick(s.value));
      return { value, suffix: pick(s.suffix), label: L(s.label) };
    }).filter(s => s.label && !isNaN(s.value) && s.value > 0);
    if (!stats.length) return hideSection("stats");
    if (!$("stats-grid")) return;
    $("stats-grid").replaceChildren(...stats.map(s => {
      const final = s.value.toLocaleString("en-US");
      const num = el("span", { className: "stat-num", "data-value": s.value, text: final });
      return el("div", { className: "stat" }, [
        el("span", { className: "stat-value", "aria-hidden": "true" }, [num, s.suffix]),
        el("span", { className: "sr-only-text", text: `${final}${s.suffix}` }),
        el("span", { className: "stat-label", text: s.label })
      ]);
    }));
  }

  // ---------- About ----------
  function renderAbout() {
    const about = config.about || {};
    if (!L(about.title) && !strings(about.paragraphs).length) return hideSection("about");
    if (!$("about-media")) return;
    setText("about-subtitle", L(about.subtitle) || t("about.eyebrow"));
    setText("about-title", L(about.title));
    $("about-text").replaceChildren(...strings(about.paragraphs).map(p => el("p", { text: p })));
    const media = $("about-media");
    media.classList.add("reveal-img");
    media.replaceChildren(picture(about.image, altOf(about, `${brand()} - ${L(about.subtitle)}`), { emojiFrom: "broast", sizes: "(min-width: 900px) 520px, 100vw" }));

    // Rotating stamp (decorative): brand name set on a circle
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    const defs = document.createElementNS(ns, "defs");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("id", "stamp-circle");
    path.setAttribute("d", "M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0");
    defs.append(path);
    const textNode = document.createElementNS(ns, "text");
    const tp = document.createElementNS(ns, "textPath");
    tp.setAttribute("href", "#stamp-circle");
    tp.textContent = `${pick(config.brandName, "en")} • ${pick(config.city, "en") || "Fresh"} • `.toUpperCase();
    textNode.append(tp);
    svg.append(defs, textNode);
    media.append(el("span", { className: "about-stamp", "aria-hidden": "true" }, [svg, el("span", { text: "🍗" })]));

    $("about-pillars").replaceChildren(...list(about.pillars).map((p, i) => el("li", {}, [
      el("span", { className: "pillar-num", "aria-hidden": "true", text: String(i + 1).padStart(2, "0") }),
      el("div", {}, [el("h3", { text: L(p.title) }), L(p.text) ? el("p", { text: L(p.text) }) : null])
    ])));
  }

  // ---------- Gallery ----------
  function renderGallery() {
    const items = list(config.gallery).filter(g => pick(g.image) || L(g.caption));
    if (!items.length) return hideSection("gallery");
    if (!$("gallery-grid")) return;
    const nodes = items.map(item => {
      const caption = L(item.caption);
      const src = safeUrl(item.image);
      if (!src) return el("div", { className: "gallery-item is-placeholder" }, [placeholder(caption), caption ? el("span", { className: "caption", text: caption }) : null]);
      return el("button", { type: "button", className: "gallery-item reveal", "aria-label": caption ? t("gallery.view", { caption }) : t("gallery.viewer"), "data-full": src, "data-caption": caption }, [
        picture(item.image, altOf(item, caption), { sizes: "(min-width: 720px) 50vw, 100vw" }),
        caption ? el("span", { className: "caption", text: caption, "aria-hidden": "true" }) : null
      ]);
    });
    stagger(nodes, 0.07);
    $("gallery-grid").replaceChildren(...nodes);
    $("lightbox-prev").hidden = $("lightbox-next").hidden = items.filter(g => pick(g.image)).length < 2;
  }

  // ---------- Reviews ----------
  function renderTestimonials() {
    const reviews = list(config.testimonials).filter(r => L(r.text));
    if (!reviews.length) return hideSection("testimonials");
    if (!$("testimonial-track")) return;
    const bg = safeUrl((config.backgrounds || {}).testimonials);
    if (bg) $("testimonials").dataset.bg = bg;
    const track = $("testimonial-track");
    track.replaceChildren(...reviews.map(r => {
      const rating = Math.max(0, Math.min(5, Math.round(Number(r.rating) || 5)));
      const stars = el("div", { className: "stars", role: "img", "aria-label": t("testimonials.rating", { n: rating }) },
        [1, 2, 3, 4, 5].map(n => svgIcon("i-star", n <= rating ? "icon" : "icon is-off")));
      const name = L(r.name);
      return el("figure", { className: "testimonial" }, [
        stars,
        el("blockquote", { text: L(r.text) }),
        el("figcaption", {}, [el("span", { className: "t-avatar", "aria-hidden": "true", text: name.charAt(0) }), name])
      ]);
    }));
    $("slider-dots").replaceChildren(...reviews.map((_, i) => el("button", { type: "button", className: "slider-dot", "aria-label": t("testimonials.goTo", { n: i + 1 }), "data-i": i, "aria-current": String(i === 0) })));
  }

  // ---------- Catering ----------
  function renderCatering() {
    const c = config.catering || {};
    if (!c.enabled) return hideSection("catering");
    if (!$("catering")) return;
    $("catering").hidden = false;
    setText("catering-title", L(c.title) || t("catering.eyebrow"));
    // Avoid repeating the eyebrow when it matches the title
    const eyebrow = document.querySelector("#catering .eyebrow");
    if (eyebrow) eyebrow.hidden = eyebrow.textContent.trim() === $("catering-title").textContent.trim();
    setText("catering-text", L(c.text));
    $("catering-points").replaceChildren(...strings(c.points).map(p => el("li", { text: p })));
    const media = $("catering-media");
    media.classList.add("reveal-img");
    media.replaceChildren(picture(c.image, altOf(c, L(c.title)), { emojiFrom: "catering", sizes: "(min-width: 900px) 640px, 100vw" }));
    setText("catering-cta", L(c.ctaLabel) || t("catering.eyebrow"));
  }

  // ---------- Contact quick links ----------
  function renderContact() {
    const quick = $("contact-quick");
    const footer = $("footer-contact");
    if (quick) quick.replaceChildren();
    footer.replaceChildren();
    const phone = pick(contact.phone);
    const wa = whatsappLink(contact.whatsapp, L(config.whatsappGreeting));
    const email = pick(contact.email);

    const rows = [];
    if (wa) rows.push({ icon: "i-whatsapp", label: t("contact.whatsapp"), value: t("contact.chat"), href: wa, external: true });
    if (phone) rows.push({ icon: "i-phone", label: t("contact.call"), value: phone, href: telHref(phone), ltr: true });
    if (email) rows.push({ icon: "i-mail", label: t("contact.email"), value: email, href: `mailto:${email}`, ltr: true });

    rows.forEach(row => {
      const attrs = { href: row.href, target: row.external ? "_blank" : undefined, rel: row.external ? "noopener" : undefined };
      if (quick) quick.append(el("li", {}, el("a", attrs, [
        el("span", { className: "ci" }, svgIcon(row.icon, "")),
        el("span", {}, [el("small", { text: row.label }), el("strong", { text: row.value, dir: row.ltr ? "ltr" : undefined })])
      ])));
      footer.append(el("li", {}, el("a", { ...attrs, dir: row.ltr ? "ltr" : undefined, text: row.icon === "i-whatsapp" ? t("contact.whatsapp") : row.value })));
    });

    const first = list(config.branches)[0];
    if (first && L(first.address)) footer.append(el("li", { text: L(first.address) }));

    const social = list(config.social).filter(s => safeUrl(s.url) && pick(s.platform));
    $("footer-social").replaceChildren(...social.map(s => el("li", {}, el("a", { href: safeUrl(s.url), target: "_blank", rel: "noopener", text: L(s.platform) }))));

    const enq = config.enquiry || {};
    setText("enquiry-title", L(enq.title));
    setText("enquiry-intro", L(enq.intro));
  }

  // ---------- Branches ----------
  function renderLocations() {
    const branches = allBranches();
    if (!branches.length) return hideSection("locations");

    // Footer opening hours (first branch)
    const hours = $("footer-hours");
    hours.replaceChildren(...list(branches[0].hours).map(h => el("li", { className: "hours-row" }, [el("span", { text: L(h.day) }), el("span", { text: L(h.time) })])));
    if (branches.length > 1) hours.append(el("li", {}, el("a", { href: "#locations", text: `${t("footer.allHours")} ${isRtl() ? "←" : "→"}` })));
    if (!$("branch-list")) return;

    const city = L(config.city);
    setText("locations-subtitle", branches.length > 1 ? t("locations.subtitleMany", { n: branches.length, city }) : t("locations.subtitleOne", { city }));

    const cards = branches.map((branch, index) => {
      const name = L(branch.name) || t("locations.branch", { n: index + 1 });
      const phone = pick(branch.phone) || pick(contact.phone);
      const meta = el("ul", { className: "branch-meta" });
      if (L(branch.address)) meta.append(el("li", {}, [svgIcon("i-pin", ""), el("span", { text: L(branch.address) })]));
      if (phone) meta.append(el("li", {}, [svgIcon("i-phone", ""), el("a", { href: telHref(phone), dir: "ltr", text: phone })]));
      list(branch.hours).forEach(h => meta.append(el("li", {}, [svgIcon("i-clock", ""), el("span", { text: `${L(h.day)}: ${L(h.time)}` })])));

      const wa = whatsappLink(pick(branch.whatsapp) || contact.whatsapp, t("locations.greeting", { brand: brand(), branch: name }));
      const actions = el("div", { className: "branch-actions" }, [
        phone ? el("a", { className: "btn btn-sm", href: telHref(phone) }, [svgIcon("i-phone"), el("span", { text: t("locations.call") })]) : null,
        wa ? el("a", { className: "btn btn-sm btn-whatsapp", href: wa, target: "_blank", rel: "noopener" }, [svgIcon("i-whatsapp"), el("span", { text: t("locations.whatsapp") })]) : null,
        safeUrl(branch.mapLink) ? el("a", { className: "btn btn-sm btn-glass", "data-track": "directions_click", href: safeUrl(branch.mapLink), target: "_blank", rel: "noopener" }, [svgIcon("i-directions"), el("span", { text: t("locations.directions") })]) : null
      ]);
      if (branches.length > 1 && safeUrl(branch.mapEmbed)) {
        actions.append(el("button", { type: "button", className: "btn btn-sm btn-outline", "data-show-map": index, text: t("locations.showOnMap") }));
      }
      return el("article", { className: "branch-card reveal", "data-index": index, "data-branch": pick(branch.name, "en"), "data-hours": JSON.stringify({ weekly: branch.schemaHours, special: branch.specialHours }), "data-map": safeUrl(branch.mapEmbed), "data-map-title": t("locations.mapTitle", { name }), "data-lat": pick(branch.geo && branch.geo.lat), "data-lng": pick(branch.geo && branch.geo.lng) }, [
        el("div", { className: "branch-head" }, [
          el("h3", {}, linked(page.branch === undefined ? detailUrl("branches", branch) : "", name))
        ]),
        meta, actions
      ]);
    });
    stagger(cards, 0.1);
    $("branch-list").replaceChildren(...cards);

    // Map of the first branch that has one; the browser script switches maps
    const first = branches.find(b => safeUrl(b.mapEmbed));
    if (first) $("map-frame").replaceChildren(el("iframe", { src: safeUrl(first.mapEmbed), title: t("locations.mapTitle", { name: L(first.name) }), loading: "lazy", referrerpolicy: "no-referrer-when-downgrade", allowfullscreen: true }));
    else {
      $("map-frame").hidden = true;
      document.querySelector(".locations-grid").style.gridTemplateColumns = "1fr";
    }
  }

  // ---------- Offer bar ----------
  function renderAnnouncement() {
    const a = config.announcement || {};
    if (!L(a.text)) return;
    setText("announcement-text", L(a.text));
    if (L(a.linkLabel) && a.link) {
      const link = $("announcement-link");
      link.setAttribute("href", a.link);
      link.textContent = `${L(a.linkLabel)} ${isRtl() ? "←" : "→"}`;
      link.hidden = false;
      if (/^https?:/.test(a.link)) { link.target = "_blank"; link.rel = "noopener"; }
    }
    $("announcement").hidden = false;
  }

  // ---------- Enquiry form choices ----------
  function renderEnquiry() {
    if (!$("enquiry-form")) return;
    const option = (value, text) => { const o = el("option", { text }); o.setAttribute("value", value); return o; };
    const types = list((config.enquiry || {}).types).filter(type => type.id !== "catering" || (config.catering || {}).enabled);
    $("enq-type").replaceChildren(...types.map(type => option(type.id, L(type))));
    const branches = list(config.branches);
    $("enq-branch-group").hidden = branches.length < 2;
    $("enq-branch").replaceChildren(option("", t("form.branchAny")), ...branches.map((b, i) => option(i, L(b.name))));
  }

  renderBrand();
  renderAnnouncement();
  renderWhatsApp();
  renderHero();
  renderMarquee();
  renderFeatures();
  renderSignature();
  renderOffers();
  renderMenu();
  renderStats();
  renderAbout();
  renderGallery();
  renderTestimonials();
  renderCatering();
  renderContact();
  renderEnquiry();
  renderLocations();
};
