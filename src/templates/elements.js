/* =========================================================
   ELEMENTS - small building blocks shared by every page:
   links, icons, pictures, prices, order buttons, dish cards
   ========================================================= */
const { pick, whatsappLink } = require("../shared/helpers.js");

module.exports = function createElements({ document, config, lang, root, t, variants, detailUrl }) {
  const L = value => pick(value, lang);

  // Site files get the path back to the root; only safe link types are allowed
  function safeUrl(value) {
    const url = pick(value);
    if (!url) return "";
    if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
    if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return "";
    return !/^[#/]/.test(url) ? root + url : url;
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
      node.append(child.nodeType ? child : String(child));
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
  // Alt text: the placement's own imageAlt, else the media library's, else the fallback ("" = decorative)
  const altOf = (entry, fallback) => {
    if (entry.imageAlt !== undefined) return L(entry.imageAlt);
    const library = (config.media || {})[pick(entry.image)];
    return library && library.alt !== undefined ? L(library.alt) : fallback;
  };

  // Image with resized copies (srcset), or a placeholder when no photo is set
  function picture(src, alt, { sizes = "100vw", eager = false, emojiFrom } = {}) {
    const url = safeUrl(src);
    if (!url) return placeholder(emojiFrom || alt);
    const info = variants[pick(src)];
    const srcset = info && info.v.length ? [...info.v.map(([w, f]) => `${root}${f} ${w}w`), `${url} ${info.w}w`].join(", ") : "";
    const image = el("img", { src: url, srcset, sizes: srcset && sizes, alt: alt || "", width: info && info.w, height: info && info.h, loading: eager ? null : "lazy", fetchpriority: eager && "high", decoding: "async" });
    if (!info || !(info.a || []).length) return image;
    // AVIF first for browsers that support it; the <img> (WebP) is the fallback
    const avif = info.a.map(([w, f]) => `${root}${f} ${w}w`).join(", ");
    return el("picture", {}, [el("source", { type: "image/avif", srcset: avif, sizes }), image]);
  }

  function formatPrice(value) {
    const raw = pick(value);
    if (!raw) return null;
    return el("span", { className: "price" }, [raw, el("small", { text: t("currency") })]);
  }

  const sizeList = item => el("div", { className: "menu-sizes" }, item.sizes.map(s => el("span", {}, [`${L(s.label)} `, el("b", { text: pick(s.price), dir: "ltr" }), ` ${t("currency")}`])));

  // Opens WhatsApp, or the approved delivery-app link when the entry has one
  function orderButton(name, className = "btn btn-sm", label = t("menu.order"), entry = {}) {
    const external = safeUrl(entry.orderLink); // approved delivery-app link, if any
    const href = external || whatsappLink((config.contact || {}).whatsapp, L(config.whatsappOrderMessage).replace("{item}", name));
    if (!href) return null;
    return el("a", { className, href, target: "_blank", rel: "noopener", "data-track": "order_click", "data-item": name, "aria-label": external ? `${label}: ${name}` : t("menu.orderAria", { item: name }) }, [svgIcon(external ? "i-arrow" : "i-whatsapp"), el("span", { text: label })]);
  }

  function dishCard(entry, { name = L(entry.name), url = detailUrl("menu", entry), text = L(entry.description), badge = L(entry.badge), sizes, foot, heading = "h3" } = {}) {
    return el("article", { className: "dish-card" }, [
      el("div", { className: "dish-media" }, [
        picture(entry.image, altOf(entry, name), { emojiFrom: entry.name, sizes: sizes || "(min-width: 1080px) 300px, (min-width: 640px) 45vw, 92vw" }),
        badge ? el("span", { className: "dish-badge", text: badge }) : null
      ]),
      el("div", { className: "dish-body" }, [
        el(heading, {}, url ? el("a", { href: url, text: name }) : name),
        text ? el("p", { text }) : null,
        foot === false ? null : el("div", { className: "dish-footer" }, [pick(entry.price) ? formatPrice(entry.price) : sizeList(entry), orderButton(name, undefined, undefined, entry)])
      ])
    ]);
  }

  return { L, el, svgIcon, safeUrl, placeholder, altOf, picture, formatPrice, sizeList, orderButton, dishCard };
};
