/* =========================================================
   MAIN - renders every section from config.js (English + Arabic)
   All content is inserted as text (never as HTML).
   Content re-renders in place when the language changes.
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  if (typeof restaurantConfig === "undefined" || !window.I18n || !window.SiteHelpers) return;

  const config = restaurantConfig;
  const contact = config.contact || {};
  const { whatsappLink, isOpenNow, pick } = window.SiteHelpers;
  const { t } = window.I18n;
  const L = value => window.I18n.L(value);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  let firstRender = true;
  // Set by build.js on the generated pages (undefined when index.html is opened directly)
  const SITE = window.SITE || null;
  const PRERENDER = !!window.PRERENDER; // true while build.js renders the page to HTML
  const { siteHref, isAvailable } = window.SiteHelpers;
  // Address of a menu item / offer / branch page, or "" when it has no page
  const detailUrl = (section, entry) => (SITE && pick(entry.slug, SITE.lang) ? `${SITE.urls[section]}${encodeURI(pick(entry.slug, SITE.lang))}/` : "");
  const linked = (url, text) => (url ? el("a", { href: url, text }) : text);

  // ---------- Helpers ----------
  const list = value => (Array.isArray(value) ? value.filter(item => item && typeof item === "object") : []);
  const strings = value => (Array.isArray(value) ? value.map(L).filter(Boolean) : []);
  const $ = id => document.getElementById(id);
  const setText = (id, value) => { const node = $(id); if (node) node.textContent = value; };
  const telHref = phone => `tel:${String(phone).replace(/[^\d+]/g, "")}`;
  const isRtl = () => document.documentElement.dir === "rtl";
  const smooth = () => (reduceMotion.matches ? "auto" : "smooth");

  // Relative paths and http(s)/mailto/tel links only
  function safeUrl(value) {
    const url = pick(value);
    if (!url) return "";
    if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
    if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return "";
    return SITE && !/^[#/]/.test(url) ? SITE.root + url : url;
  }

  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([key, value]) => {
      if (value === undefined || value === null || value === false || (value === "" && key !== "alt")) return;
      if (key === "className") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key === "style") node.style.cssText = value;
      else node.setAttribute(key, value === true ? "" : value);
    });
    [].concat(children).forEach(child => {
      if (child === null || child === undefined || child === false || child === "") return;
      node.append(child instanceof Node ? child : String(child));
    });
    return node;
  }

  function svgIcon(id, className = "icon") {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    if (className) svg.setAttribute("class", className);
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(ns, "use");
    use.setAttribute("href", `#${id}`);
    svg.append(use);
    return svg;
  }

  function hideSection(id) {
    const section = $(id);
    if (section) section.hidden = true;
    document.querySelectorAll(`[data-nav="${id}"]`).forEach(link => { (link.closest("li") || link).hidden = true; });
  }

  // Food emoji for image placeholders (matched on the English name)
  function foodEmoji(name) {
    const n = pick(name, "en").toLowerCase();
    if (/shrimp|prawn|fish|sea/.test(n)) return "🍤";
    if (/burger|zinger/.test(n)) return "🍔";
    if (/wrap|tortilla|sandwich|shawarma/.test(n)) return "🌯";
    if (/fries|potato/.test(n)) return "🍟";
    if (/drink|pepsi|juice|water|cola/.test(n)) return "🥤";
    if (/cheese/.test(n)) return "🧀";
    if (/sauce|garlic|dip/.test(n)) return "🧄";
    if (/salad|coleslaw/.test(n)) return "🥗";
    if (/family|feast|platter|catering|tray/.test(n)) return "🍱";
    if (/branch|restaurant|store/.test(n)) return "🏪";
    return "🍗";
  }
  const placeholder = name => el("div", { className: "media-placeholder", "aria-hidden": "true", text: foodEmoji(name) });

  // srcset from the resized copies made by build.js
  function responsive(src, sizes) {
    const info = SITE && (config.imageVariants || {})[pick(src)];
    if (!info || !info.v.length) return {};
    return { srcset: [...info.v.map(([w, f]) => `${SITE.root}${f} ${w}w`), `${SITE.root}${pick(src)} ${info.w}w`].join(", "), sizes: sizes || "100vw" };
  }
  const altOf = (entry, fallback) => (entry.imageAlt === undefined ? fallback : L(entry.imageAlt));

  // Image with a placeholder when empty or broken
  function picture(src, alt, opts = {}) {
    const url = safeUrl(src);
    if (!url) return placeholder(opts.emojiFrom || alt);
    const img = el("img", { src: url, alt: alt || "", loading: opts.eager ? "eager" : "lazy", decoding: "async", width: opts.width, height: opts.height, ...responsive(src, opts.sizes) });
    img.addEventListener("error", () => img.replaceWith(placeholder(opts.emojiFrom || alt)), { once: true });
    return img;
  }

  function formatPrice(value) {
    const raw = pick(value);
    if (!raw) return null;
    return el("span", { className: "price" }, [raw, el("small", { text: t("currency") })]);
  }

  const brand = () => L(config.brandName) || "Restaurant";
  const orderLink = item => whatsappLink(contact.whatsapp, (L(config.whatsappOrderMessage) || "Hello, I would like to order: {item}").replace("{item}", item));

  function orderButton(name, className = "btn btn-sm", label = t("menu.order"), entry = {}) {
    const external = safeUrl(entry.orderLink); // approved delivery-app link, if any
    const href = external || orderLink(name);
    if (!href) return null;
    return el("a", { className, href, target: "_blank", rel: "noopener", "data-track": "order_click", "data-item": name, "aria-label": external ? `${label}: ${name}` : t("menu.orderAria", { item: name }) }, [svgIcon(external ? "i-arrow" : "i-whatsapp"), el("span", { text: label })]);
  }

  // Staggered reveal: give each .reveal sibling a small delay
  const stagger = (nodes, step = 0.08) => nodes.forEach((n, i) => n.style.setProperty("--d", `${(i % 6) * step}s`));

  // ---------- Brand ----------
  function renderBrand() {
    const name = brand();
    const otherLang = window.I18n.lang === "ar" ? "en" : "ar";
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
    if (SITE) return; // generated pages already have their own title and description
    document.title = L(config.tagline) ? `${name} - ${L(config.tagline)}` : name;
    const meta = $("meta-description");
    if (meta) meta.content = L(config.description);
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

    if (!firstRender) return;

    // Fade-in sequence after the headline (first paint only)
    const delay = 0.35 + i * 0.08;
    [[eyebrow, -delay + 0.15], [$("hero-text"), 0], [document.querySelector(".hero-actions"), 0.12], [$("hero-highlights"), 0.24], [$("hero-cards"), 0.36]].forEach(([node, extra]) => {
      if (!node) return;
      node.classList.add("hero-fade");
      node.style.setProperty("--delay", `${(delay + extra).toFixed(2)}s`);
    });

    // Media is language-independent: add it once
    const media = $("hero-media");
    const img = safeUrl(hero.image);
    const video = safeUrl(hero.video);
    const done = () => media.classList.add("is-loaded");
    if (video && !reduceMotion.matches) {
      const v = el("video", { src: video, poster: img, autoplay: true, muted: true, loop: true, playsinline: true });
      v.muted = true;
      v.addEventListener("loadeddata", done, { once: true });
      media.replaceChildren(v);
    } else if (img) {
      const image = el("img", { src: img, alt: "", fetchpriority: "high", decoding: "async", ...responsive(hero.image, "100vw") });
      image.addEventListener("load", done, { once: true });
      image.addEventListener("error", () => { image.remove(); media.classList.add("is-placeholder"); }, { once: true });
      media.replaceChildren(image);
      if (image.complete && image.naturalWidth) done();
    } else media.classList.add("is-placeholder");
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
    const dishes = list(config.signatureDishes).filter(d => L(d.name));
    if (!dishes.length) return hideSection("signature");
    if (!$("signature-grid")) return;
    const nodes = dishes.map(dish => {
      const name = L(dish.name);
      return el("article", { className: "dish-card reveal" }, [
        el("div", { className: "dish-media" }, [
          picture(dish.image, altOf(dish, name), { width: 800, height: 600, emojiFrom: dish.name, sizes: "(min-width: 1080px) 300px, (min-width: 720px) 44vw, 82vw" }),
          L(dish.badge) ? el("span", { className: "dish-badge", text: L(dish.badge) }) : null
        ]),
        el("div", { className: "dish-body" }, [
          el("h3", { text: name }),
          L(dish.description) ? el("p", { text: L(dish.description) }) : null,
          el("div", { className: "dish-footer" }, [formatPrice(dish.price), orderButton(name, undefined, undefined, dish)])
        ])
      ]);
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
    if (bg && !PRERENDER) $("offers").style.setProperty("--section-bg", `url("${new URL(bg, document.baseURI).href}")`);
    const nodes = offers.map(offer => {
      const title = L(offer.title);
      const price = formatPrice(offer.price);
      const now = Number(pick(offer.price));
      const was = Number(pick(offer.oldPrice));
      const save = was && now ? Math.round(was - now) : 0;
      if (price && was) price.append(el("span", { className: "price-old", text: `${was} ${t("currency")}` }));
      return el("article", { className: "offer-card reveal" }, [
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
  let menuIndex = 0;
  function renderMenu() {
    const all = list(config.menu);
    if (!all.some(c => L(c.category) && list(c.items).length)) return hideSection("menu");
    if (!$("menu-tabs")) return;
    // A category page shows only its own category
    const categories = (SITE && SITE.category !== undefined ? [all[SITE.category]] : all)
      .map(c => ({ ...c, items: list(c.items).filter(i => isAvailable(i)) })).filter(c => L(c.category) && c.items.length);
    document.querySelector(".menu-tabs-wrap").hidden = categories.length < 2;

    const tabs = $("menu-tabs");
    const panels = $("menu-panels");
    tabs.querySelectorAll('[role="tab"]').forEach(tab => tab.remove());
    panels.replaceChildren();

    categories.forEach((cat, index) => {
      const id = `menu-cat-${index + 1}`;
      const items = list(cat.items).filter(i => L(i.name));
      const selected = index === menuIndex;
      tabs.append(el("button", {
        type: "button", className: "menu-tab", role: "tab", id: `${id}-tab`,
        "aria-controls": id, "aria-selected": String(selected), tabindex: selected ? "0" : "-1"
      }, [L(cat.category), el("span", { className: "count", text: items.length })]));

      const grid = el("div", { className: "menu-grid" }, items.map((item, n) => {
        const node = menuItem(item);
        node.style.setProperty("--n", n);
        return node;
      }));
      const panel = el("div", { className: "menu-panel", id, role: "tabpanel", "aria-labelledby": `${id}-tab`, tabindex: "0" }, [
        el("h3", { className: "menu-category-title" }, categories.length > 1 ? linked(detailUrl("menu", cat), L(cat.category)) : L(cat.category)), grid
      ]);
      panel.hidden = !selected;
      panels.append(panel);
    });
    setText("menu-note", L(config.menuNote));
    requestAnimationFrame(moveIndicator);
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
      el("div", { className: "menu-item-media" }, picture(item.image, altOf(item, name), { width: 112, height: 112, emojiFrom: item.name, sizes: "112px" })),
      el("div", { className: "menu-item-body" }, [
        el("div", { className: "menu-item-head" }, [el("h4", {}, linked(detailUrl("menu", item), name)), sizes.length ? null : formatPrice(item.price)]),
        L(item.description) ? el("p", { text: L(item.description) }) : null,
        sizes.length ? el("div", { className: "menu-sizes" }, sizes.map(s => el("span", {}, [`${L(s.label)} `, el("b", { text: pick(s.price), dir: "ltr" }), ` ${t("currency")}`]))) : null,
        el("div", { className: "menu-item-foot" }, [...tags, orderButton(name, "menu-order", t("menu.order"), item)])
      ])
    ]);
  }

  function moveIndicator() {
    const tab = document.querySelector('#menu-tabs [aria-selected="true"]');
    const bar = $("menu-tab-indicator");
    if (!tab || !bar) return;
    bar.style.inlineSize = `${tab.offsetWidth}px`;
    bar.style.transform = `translateX(${tab.offsetLeft}px)`;
  }

  function initMenuTabs() {
    const tabs = $("menu-tabs");
    function select(tab, focus) {
      const all = [...tabs.querySelectorAll('[role="tab"]')];
      menuIndex = all.indexOf(tab);
      all.forEach(other => {
        const on = other === tab;
        other.setAttribute("aria-selected", String(on));
        other.tabIndex = on ? 0 : -1;
        const panel = $(other.getAttribute("aria-controls"));
        panel.hidden = !on;
        if (on && !reduceMotion.matches) {
          panel.classList.remove("is-entering");
          void panel.offsetWidth; // restart the entrance animation
          panel.classList.add("is-entering");
        }
      });
      if (focus) tab.focus({ preventScroll: true });
      // Centre the tab inside the strip without moving the page
      const delta = tab.getBoundingClientRect().left + tab.offsetWidth / 2 - (tabs.getBoundingClientRect().left + tabs.clientWidth / 2);
      tabs.scrollBy({ left: delta, behavior: smooth() });
      moveIndicator();
    }
    tabs.addEventListener("click", event => {
      const tab = event.target.closest('[role="tab"]');
      if (!tab) return;
      select(tab, false);
      const top = $("menu-panels").getBoundingClientRect().top;
      if (top < 0) $("menu-panels").scrollIntoView({ behavior: smooth() });
    });
    tabs.addEventListener("keydown", event => {
      const all = [...tabs.querySelectorAll('[role="tab"]')];
      const i = all.indexOf(document.activeElement);
      if (i === -1) return;
      const fwd = isRtl() ? "ArrowLeft" : "ArrowRight";
      const back = isRtl() ? "ArrowRight" : "ArrowLeft";
      let next = null;
      if (event.key === fwd) next = all[(i + 1) % all.length];
      if (event.key === back) next = all[(i - 1 + all.length) % all.length];
      if (event.key === "Home") next = all[0];
      if (event.key === "End") next = all[all.length - 1];
      if (next) { event.preventDefault(); select(next, true); }
    });
    window.addEventListener("resize", moveIndicator, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);
  }

  // ---------- Stats (animated counters) ----------
  const statTargets = [];
  let statsCounted = false;
  function renderStats() {
    const stats = list(config.stats).map(s => {
      const value = s.value === "branches" ? list(config.branches).length : Number(pick(s.value));
      return { value, suffix: pick(s.suffix), label: L(s.label) };
    }).filter(s => s.label && !isNaN(s.value) && s.value > 0);
    if (!stats.length) return hideSection("stats");
    if (!$("stats-grid")) return;
    statTargets.length = 0;
    $("stats-grid").replaceChildren(...stats.map(s => {
      const final = s.value.toLocaleString("en-US");
      const num = el("span", { className: "stat-num", text: statsCounted || reduceMotion.matches ? final : "0" });
      statTargets.push({ node: num, value: s.value });
      return el("div", { className: "stat" }, [
        el("span", { className: "stat-value", "aria-hidden": "true" }, [num, s.suffix]),
        el("span", { className: "sr-only-text", text: `${final}${s.suffix}` }),
        el("span", { className: "stat-label", text: s.label })
      ]);
    }));
  }
  function initStats() {
    const grid = $("stats-grid");
    if (!grid || reduceMotion.matches || !("IntersectionObserver" in window)) { statsCounted = true; statTargets.forEach(s => { s.node.textContent = s.value.toLocaleString("en-US"); }); return; }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      observer.disconnect();
      const start = performance.now();
      const duration = 1800;
      const tick = now => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 4);
        statTargets.forEach(s => { s.node.textContent = Math.round(s.value * eased).toLocaleString("en-US"); });
        if (p < 1) requestAnimationFrame(tick); else statsCounted = true;
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    observer.observe(grid);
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
    media.replaceChildren(picture(about.image, altOf(about, `${brand()} - ${L(about.subtitle)}`), { emojiFrom: "broast", width: 900, height: 1100, sizes: "(min-width: 900px) 520px, 100vw" }));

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

  // ---------- Gallery + lightbox ----------
  let galleryItems = [];
  let lightboxIndex = 0;
  function renderGallery() {
    const items = list(config.gallery).filter(g => pick(g.image) || L(g.caption));
    if (!items.length) return hideSection("gallery");
    if (!$("gallery-grid")) return;
    galleryItems = [];
    const nodes = items.map(item => {
      const caption = L(item.caption);
      const src = safeUrl(item.image);
      if (!src) return el("div", { className: "gallery-item is-placeholder" }, [placeholder(caption), caption ? el("span", { className: "caption", text: caption }) : null]);
      const index = galleryItems.push({ src, caption, alt: altOf(item, caption) }) - 1;
      return el("button", { type: "button", className: "gallery-item reveal", "aria-label": caption ? t("gallery.view", { caption }) : t("gallery.viewer"), "data-index": index }, [
        picture(item.image, altOf(item, caption), { sizes: "(min-width: 720px) 50vw, 100vw" }),
        caption ? el("span", { className: "caption", text: caption, "aria-hidden": "true" }) : null
      ]);
    });
    stagger(nodes, 0.07);
    $("gallery-grid").replaceChildren(...nodes);
    $("lightbox-prev").hidden = $("lightbox-next").hidden = galleryItems.length < 2;
    if ($("lightbox").open) showPhoto(lightboxIndex);
  }
  function showPhoto(i) {
    if (!galleryItems.length) return;
    lightboxIndex = (i + galleryItems.length) % galleryItems.length;
    const item = galleryItems[lightboxIndex];
    $("lightbox-img").src = item.src;
    $("lightbox-img").alt = item.alt || item.caption || t("gallery.viewer");
    setText("lightbox-caption", item.caption);
  }
  function initLightbox() {
    const box = $("lightbox");
    $("gallery-grid").addEventListener("click", event => {
      const btn = event.target.closest("[data-index]");
      if (!btn) return;
      showPhoto(Number(btn.dataset.index));
      if (typeof box.showModal === "function") box.showModal();
    });
    $("lightbox-prev").addEventListener("click", () => showPhoto(lightboxIndex - 1));
    $("lightbox-next").addEventListener("click", () => showPhoto(lightboxIndex + 1));
    $("lightbox-close").addEventListener("click", () => box.close());
    box.addEventListener("click", event => { if (event.target === box) box.close(); });
    box.addEventListener("keydown", event => {
      if (event.key === "ArrowRight") showPhoto(lightboxIndex + (isRtl() ? -1 : 1));
      if (event.key === "ArrowLeft") showPhoto(lightboxIndex + (isRtl() ? 1 : -1));
    });
  }

  // ---------- Testimonials slider ----------
  function renderTestimonials() {
    const reviews = list(config.testimonials).filter(r => L(r.text));
    if (!reviews.length) return hideSection("testimonials");
    if (!$("testimonial-track")) return;
    const bg = safeUrl((config.backgrounds || {}).testimonials);
    if (bg && !PRERENDER) $("testimonials").style.setProperty("--section-bg", `url("${new URL(bg, document.baseURI).href}")`);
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
    track.scrollLeft = 0;
    $("slider-dots").replaceChildren(...reviews.map((_, i) => el("button", { type: "button", className: "slider-dot", "aria-label": t("testimonials.goTo", { n: i + 1 }), "data-i": i })));
    updateDots();
  }
  const slides = () => [...$("testimonial-track").children];
  function currentSlide() {
    const tr = $("testimonial-track").getBoundingClientRect();
    let best = 0, bestDist = Infinity;
    slides().forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const d = Math.abs(isRtl() ? r.right - tr.right : r.left - tr.left);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    return best;
  }
  function goToSlide(i) {
    const track = $("testimonial-track");
    const all = slides();
    if (!all.length) return;
    const target = all[(i + all.length) % all.length];
    const tr = track.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    track.scrollBy({ left: isRtl() ? r.right - tr.right : r.left - tr.left, behavior: smooth() });
  }
  function updateDots() {
    const track = $("testimonial-track");
    const atEnd = Math.abs(track.scrollLeft) + track.clientWidth >= track.scrollWidth - 4;
    const i = atEnd && track.scrollWidth > track.clientWidth ? slides().length - 1 : currentSlide();
    $("slider-dots").querySelectorAll(".slider-dot").forEach((d, n) => d.setAttribute("aria-current", n === i ? "true" : "false"));
  }
  function initSlider() {
    const track = $("testimonial-track");
    const slider = $("testimonial-slider");
    const atEnd = () => Math.abs(track.scrollLeft) + track.clientWidth >= track.scrollWidth - 4;
    $("slider-prev").addEventListener("click", () => goToSlide(currentSlide() - 1));
    $("slider-next").addEventListener("click", () => (atEnd() ? goToSlide(0) : goToSlide(currentSlide() + 1)));
    $("slider-dots").addEventListener("click", event => { const d = event.target.closest("[data-i]"); if (d) goToSlide(Number(d.dataset.i)); });
    let raf = 0;
    track.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(updateDots); }, { passive: true });
    track.addEventListener("keydown", event => {
      if (event.key === "ArrowRight") { event.preventDefault(); goToSlide(currentSlide() + (isRtl() ? -1 : 1)); }
      if (event.key === "ArrowLeft") { event.preventDefault(); goToSlide(currentSlide() + (isRtl() ? 1 : -1)); }
    });
    // Gentle autoplay: only while visible, never while hovered/focused, off for reduced motion
    if (reduceMotion.matches) return;
    let paused = false, visible = false;
    slider.addEventListener("pointerenter", () => { paused = true; });
    slider.addEventListener("pointerleave", () => { paused = false; });
    slider.addEventListener("focusin", () => { paused = true; });
    slider.addEventListener("focusout", () => { paused = false; });
    slider.addEventListener("touchstart", () => { paused = true; }, { passive: true });
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.5 }).observe(slider);
    setInterval(() => {
      if (paused || !visible || document.hidden) return;
      if (atEnd()) goToSlide(0); else goToSlide(currentSlide() + 1);
    }, 6000);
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

  // ---------- Locations ----------
  let branchOrder = null;   // branch indexes sorted by distance once the visitor shares location
  let branchDistances = {};
  let activeBranch = -1;
  // A branch page shows only its own branch
  const allBranches = () => list(config.branches).filter((b, i) => (L(b.name) || L(b.address)) && (!SITE || SITE.branch === undefined || SITE.branch === i));

  function showMap(index) {
    const branches = allBranches();
    const branch = branches[index];
    const frame = $("map-frame");
    const src = branch && safeUrl(branch.mapEmbed);
    activeBranch = index;
    document.querySelectorAll(".branch-card").forEach(c => c.classList.toggle("is-active", branches.length > 1 && Number(c.dataset.index) === index));
    const title = branch ? t("locations.mapTitle", { name: L(branch.name) }) : "";
    const current = frame.querySelector("iframe");
    if (src && current && current.getAttribute("src") === src) { current.title = title; return; }
    frame.replaceChildren(src
      ? el("iframe", { src, title, loading: "lazy", referrerpolicy: "no-referrer-when-downgrade", allowfullscreen: true })
      : placeholder("branch"));
  }

  function renderLocations() {
    const branches = allBranches();
    if (!branches.length) return hideSection("locations");

    // Footer opening hours (first branch)
    const hours = $("footer-hours");
    hours.replaceChildren(...list(branches[0].hours).map(h => el("li", { className: "hours-row" }, [el("span", { text: L(h.day) }), el("span", { text: L(h.time) })])));
    if (branches.length > 1) hours.append(el("li", {}, el("a", { href: siteHref("#locations"), text: `${t("footer.allHours")} ${isRtl() ? "←" : "→"}` })));
    if (!$("branch-list")) return;

    const city = L(config.city);
    setText("locations-subtitle", branches.length > 1 ? t("locations.subtitleMany", { n: branches.length, city }) : t("locations.subtitleOne", { city }));

    const order = branchOrder || branches.map((_, i) => i);
    const cards = order.map((index, pos) => {
      const branch = branches[index];
      const name = L(branch.name) || t("locations.branch", { n: index + 1 });
      const phone = pick(branch.phone) || pick(contact.phone);
      const open = PRERENDER ? null : isOpenNow(branch.schemaHours, pick(config.timeZone), undefined, branch.specialHours);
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
      const dist = branchDistances[index];
      return el("article", { className: "branch-card reveal", "data-index": index, "data-branch": pick(branch.name, "en") }, [
        el("div", { className: "branch-head" }, [
          el("h3", {}, linked(SITE && SITE.branch === undefined ? detailUrl("locations", branch) : "", name)),
          open === null ? null : el("span", { className: `open-badge ${open ? "is-open" : "is-closed"}`, text: t(open ? "locations.openNow" : "locations.closedNow") })
        ]),
        dist !== undefined ? el("span", { className: "branch-distance", text: `${pos === 0 ? `${t("locations.nearest")} · ` : ""}${t("locations.away", { km: dist.toFixed(1) })}` }) : null,
        meta, actions
      ]);
    });
    stagger(cards, 0.1);
    $("branch-list").replaceChildren(...cards);

    if (branches.some(b => safeUrl(b.mapEmbed))) {
      showMap(activeBranch > -1 ? activeBranch : order.find(i => safeUrl(branches[i].mapEmbed)));
    } else {
      $("map-frame").hidden = true;
      document.querySelector(".locations-grid").style.gridTemplateColumns = "1fr";
    }

    // "Use my location" only makes sense with 2+ branches that have coordinates
    const geoBranches = branches.filter(b => b.geo && pick(b.geo.lat) && pick(b.geo.lng));
    $("locate-btn").hidden = !(geoBranches.length > 1 && "geolocation" in navigator);
  }

  function initLocations() {
    $("branch-list").addEventListener("click", event => {
      const btn = event.target.closest("[data-show-map]");
      if (!btn) return;
      showMap(Number(btn.dataset.showMap));
      if (window.innerWidth < 900) $("map-frame").scrollIntoView({ behavior: smooth(), block: "center" });
    });
    $("locate-btn").addEventListener("click", () => {
      const status = $("locate-status");
      status.textContent = t("locations.locating");
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude, longitude } = pos.coords;
        const rad = d => (d * Math.PI) / 180;
        const km = (lat, lng) => {
          const dLat = rad(lat - latitude), dLng = rad(lng - longitude);
          const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(latitude)) * Math.cos(rad(lat)) * Math.sin(dLng / 2) ** 2;
          return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        };
        const branches = allBranches();
        branchDistances = {};
        branches.forEach((b, i) => { if (b.geo && pick(b.geo.lat) && pick(b.geo.lng)) branchDistances[i] = km(Number(pick(b.geo.lat)), Number(pick(b.geo.lng))); });
        branchOrder = branches.map((_, i) => i).sort((a, b) => (branchDistances[a] ?? Infinity) - (branchDistances[b] ?? Infinity));
        activeBranch = branchOrder[0];
        status.textContent = "";
        renderLocations();
        markRevealed();
      }, () => { status.textContent = t("locations.locError"); }, { timeout: 10000, maximumAge: 300000 });
    });
  }

  // ---------- Navigation, header, progress, parallax ----------
  function initNavigation() {
    const header = $("site-header");
    const toggle = $("mobile-toggle");
    const nav = $("nav-links");
    const progress = $("scroll-progress");
    const mobileBar = $("mobile-bar");
    const backToTop = $("back-to-top");

    const setOpen = open => {
      nav.classList.toggle("is-open", open);
      document.body.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.dataset.i18nAria = open ? "a11y.closeMenu" : "a11y.openMenu";
      toggle.setAttribute("aria-label", t(toggle.dataset.i18nAria));
      header.classList.remove("is-hidden");
    };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    nav.addEventListener("click", event => { if (event.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
    window.matchMedia("(min-width: 1200px)").addEventListener("change", e => { if (e.matches) setOpen(false); });

    // Keep --header-h in sync with the real header (the offer bar may be shown or dismissed)
    // --header-h: full header (sticky offsets). --nav-h: nav bar only, used for anchor scrolling,
    // because the offer bar collapses as soon as the page scrolls.
    const navShell = header.querySelector(".nav-shell");
    const syncHeader = () => {
      document.documentElement.style.setProperty("--header-h", `${header.offsetHeight}px`);
      document.documentElement.style.setProperty("--nav-h", `${navShell.offsetHeight}px`);
    };
    syncHeader();
    if ("ResizeObserver" in window) new ResizeObserver(syncHeader).observe(header);

    let lastY = window.scrollY;
    let ticking = false;
    const heroMedia = $("hero-media");
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.setProperty("--progress", max > 0 ? (y / max).toFixed(4) : 0);
      header.classList.toggle("is-scrolled", y > 24);
      // Hide on scroll down, show on scroll up (never while the menu is open)
      if (nav.classList.contains("is-open") || y < 640 || y < lastY - 2) header.classList.remove("is-hidden");
      else if (y > lastY + 2) header.classList.add("is-hidden");
      document.documentElement.classList.toggle("header-hidden", header.classList.contains("is-hidden"));
      lastY = y;
      mobileBar.classList.toggle("is-visible", y > window.innerHeight * 0.6);
      backToTop.classList.toggle("is-visible", y > window.innerHeight * 1.5);
      // Hero parallax, only while the hero is on screen
      if (!reduceMotion.matches && heroMedia && y < window.innerHeight * 1.2) heroMedia.style.setProperty("--parallax", `${(y * 0.28).toFixed(1)}px`);
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: smooth() });
      const logo = document.querySelector(".logo");
      if (logo) logo.focus({ preventScroll: true });
    });

    // Highlight the nav link of the section in view
    if ("IntersectionObserver" in window) {
      const links = [...document.querySelectorAll(".nav-links a[data-nav]")];
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          links.forEach(l => {
            const on = l.dataset.nav === entry.target.id;
            l.classList.toggle("is-active", on);
            if (on) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current");
          });
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      links.forEach(l => { const s = $(l.dataset.nav); if (s && !s.hidden) observer.observe(s); });
    }
  }

  // ---------- Cursor spotlight on cards (fine pointers only) ----------
  function initSpotlight() {
    if (!finePointer.matches || reduceMotion.matches) return;
    document.addEventListener("pointermove", event => {
      const card = event.target.closest && event.target.closest(".spot");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - r.left}px`);
      card.style.setProperty("--my", `${event.clientY - r.top}px`);
    }, { passive: true });
  }

  // ---------- Reveal on scroll ----------
  let revealObserver = null;
  function initReveal() {
    if (!("IntersectionObserver" in window) || reduceMotion.matches) { markRevealed(); return; }
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); revealObserver.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
    document.querySelectorAll(".reveal, .reveal-img").forEach(n => revealObserver.observe(n));
  }
  // After a language switch, freshly rendered content appears without re-animating
  function markRevealed() {
    document.querySelectorAll(".reveal:not(.is-visible), .reveal-img:not(.is-visible)").forEach(n => {
      n.style.transitionDelay = "0s";
      n.classList.add("is-visible");
      if (revealObserver) revealObserver.unobserve(n);
    });
  }

  // ---------- Render ----------
  function renderAll() {
    renderBrand();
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
    renderLocations();
  }

  renderAll();
  if (PRERENDER) return; // build.js only needs the HTML
  if ($("menu-tabs")) initMenuTabs();
  if ($("stats-grid")) initStats();
  if ($("gallery-grid")) initLightbox();
  if ($("testimonial-track")) initSlider();
  if ($("branch-list")) initLocations();
  initNavigation();
  initSpotlight();
  initReveal();
  firstRender = false;

  window.I18n.onChange(() => {
    renderAll();
    markRevealed();
    // Hero words appear instantly after a switch
    document.querySelectorAll("#hero-title .word-inner").forEach(w => { w.style.animation = "none"; w.style.transform = "none"; });
  });
});
