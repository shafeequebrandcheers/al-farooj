/* =========================================================
   CONTENT - HTML for the generated pages (used by build.js)
   Page header + breadcrumbs, content blocks, dish / offer /
   branch details, FAQ and blog. Uses the site's own classes.
   ========================================================= */
const { pick, whatsappLink, isAvailable } = require("../js/schema.js");

const esc = v => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isHttp = v => /^https?:\/\//i.test(v || "");
const icon = (id, cls = "icon") => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"></use></svg>`;

/* ctx: { config, lang, root, t, variants, linkTo(key) -> url or throws, itemBySlug(slug), fail(message) } */
module.exports = function createContent(ctx) {
  const { config, lang, root, t, variants, linkTo, itemBySlug, fail } = ctx;
  const L = v => pick(v, lang);
  const alt = (entry, fallback) => (entry.imageAlt === undefined ? fallback : L(entry.imageAlt));

  function img(src, altText, { sizes = "100vw", eager = false } = {}) {
    const s = pick(src);
    if (!s) return `<div class="media-placeholder" aria-hidden="true">🍗</div>`;
    const info = variants[s];
    const url = isHttp(s) ? s : root + s;
    const set = info && info.v.length ? ` srcset="${esc([...info.v.map(([w, f]) => `${root}${f} ${w}w`), `${url} ${info.w}w`].join(", "))}" sizes="${esc(sizes)}"` : "";
    return `<img src="${esc(url)}"${set} alt="${esc(altText)}"${info ? ` width="${info.w}" height="${info.h}"` : ""} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  }

  function href(target) {
    const v = L(target);
    if (v.startsWith("page:")) return linkTo(v.slice(5));
    if (isHttp(v) || /^(mailto:|tel:)/i.test(v)) return v;
    return fail(`Link "${v}" is not valid: use page:menu, https://, mailto: or tel:`);
  }

  // **bold**, *italic*, [text](page:menu), [text](https://... nofollow)
  function rich(value) {
    return esc(L(value))
      .replace(/\[([^\]]+)\]\(([^\s)]+)((?:\s+(?:nofollow|sponsored|ugc))*)\)/g, (_, label, target, rel) => {
        const url = href(target.replace(/&amp;/g, "&"));
        const external = isHttp(url);
        return `<a href="${esc(url)}"${external ? ` target="_blank" rel="${`noopener ${rel.trim()}`.trim()}"` : ""}>${label}</a>`;
      })
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  }
  const paragraphs = value => L(value).split(/\n{2,}/).filter(Boolean).map(p => `<p>${rich(p)}</p>`).join("");

  const price = value => (pick(value) ? `<span class="price">${esc(pick(value))}<small>${esc(t("currency"))}</small></span>` : "");
  const sizes = item => (item.sizes || []).map(s => `<span>${esc(L(s.label))} <b dir="ltr">${esc(pick(s.price))}</b> ${esc(t("currency"))}</span>`).join("");

  function orderButton(entry, name, label, cls = "btn btn-lg") {
    const external = isHttp(pick(entry.orderLink)) ? pick(entry.orderLink) : "";
    const url = external || whatsappLink((config.contact || {}).whatsapp, (L(config.whatsappOrderMessage) || "{item}").replace("{item}", name));
    if (!url) return "";
    return `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener" data-track="order_click" data-item="${esc(name)}" aria-label="${esc(`${label}: ${name}`)}">${icon(external ? "i-arrow" : "i-whatsapp")}<span>${esc(label)}</span></a>`;
  }

  const card = ({ url, image, altText, title, text, foot = "", badge = "", tag = "h3" }) => `<article class="dish-card">
  <div class="dish-media">${img(image, altText, { sizes: "(min-width: 1080px) 300px, (min-width: 640px) 45vw, 92vw" })}${badge ? `<span class="dish-badge">${esc(badge)}</span>` : ""}</div>
  <div class="dish-body"><${tag}>${url ? `<a href="${esc(url)}">${esc(title)}</a>` : esc(title)}</${tag}>${text ? `<p>${esc(text)}</p>` : ""}${foot ? `<div class="dish-footer">${foot}</div>` : ""}</div>
</article>`;

  function itemCard(item) {
    const name = L(item.name);
    const slug = pick(item.slug, lang);
    return card({
      url: slug ? linkTo(`menu/${pick(item.slug)}`) : "", image: item.image, altText: alt(item, name), title: name, text: L(item.description),
      foot: `${price(item.price) || `<span class="menu-sizes">${sizes(item)}</span>`}${orderButton(item, name, t("menu.order"), "btn btn-sm")}`
    });
  }
  const grid = cards => `<div class="card-grid">${cards.join("\n")}</div>`;

  function branchList() {
    return grid((config.branches || []).map(b => {
      const slug = pick(b.slug);
      const hours = (b.hours || []).map(h => `${L(h.day)}: ${L(h.time)}`);
      return `<article class="info-card"><h3>${slug ? `<a href="${esc(linkTo(`branches/${slug}`))}">${esc(L(b.name))}</a>` : esc(L(b.name))}</h3><p>${esc(L(b.address))}</p>${hours.map(h => `<p>${esc(h)}</p>`).join("")}</article>`;
    }));
  }

  const faqList = items => `<div class="faq-list">${items.map(f => `<details class="faq-item"><summary><h3>${esc(L(f.q))}</h3></summary><div>${paragraphs(f.a)}</div></details>`).join("\n")}</div>`;

  function video(b) {
    const url = pick(b.url);
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) return `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" title="${esc(L(b.title) || "Video")}" loading="lazy" allowfullscreen></iframe></div>`;
    if (/^videos\/[\w./-]+$/.test(url)) return `<video src="${esc(root + url)}" controls preload="metadata" aria-label="${esc(L(b.title) || "Video")}"></video>`;
    return fail(`Video "${url}": use a YouTube link or a file like "videos/name.mp4"`);
  }

  const renderers = {
    heading: b => { const n = Math.min(6, Math.max(2, Number(b.level) || 2)); return `<h${n}>${esc(L(b.text))}</h${n}>`; },
    text: b => paragraphs(b.text),
    list: b => { const tag = b.ordered ? "ol" : "ul"; return `<${tag}>${(b.items || []).map(i => `<li>${rich(i)}</li>`).join("")}</${tag}>`; },
    image: b => `<figure>${img(b.image, L(b.imageAlt), { sizes: "(min-width: 860px) 820px, 92vw" })}${L(b.caption) ? `<figcaption>${esc(L(b.caption))}</figcaption>` : ""}</figure>`,
    columns: b => `<div class="columns">${(b.columns || []).map(c => `<div>${paragraphs(c)}</div>`).join("")}</div>`,
    table: b => `<div class="table-wrap"><table>${b.head ? `<thead><tr>${b.head.map(c => `<th scope="col">${esc(L(c))}</th>`).join("")}</tr></thead>` : ""}<tbody>${(b.rows || []).map(r => `<tr>${r.map(c => `<td>${rich(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
    video,
    menu: b => grid((b.items || []).map(s => itemBySlug(s)).filter(i => isAvailable(i)).map(itemCard)),
    branches: branchList,
    faq: b => faqList(b.items || []),
    cta: b => { const url = href(b.link); return `<p class="block-cta"><a class="btn btn-lg" href="${esc(url)}"${isHttp(url) ? ' target="_blank" rel="noopener"' : ""}><span>${esc(L(b.label))}</span>${icon("i-arrow", "icon flip-rtl")}</a></p>`; }
  };
  const blocks = (list, where) => (list || []).map(b => (renderers[b.type] ? renderers[b.type](b) : fail(`Unknown block type "${b.type}" in ${where}`))).join("\n");

  const section = (html, cls = "", id = "") => `<section class="section theme-light ${cls}"${id ? ` id="${id}"` : ""}><div class="container">${html}</div></section>`;

  function pageHead(h1, intro, crumbs, meta = "") {
    const trail = crumbs.length ? `<nav class="breadcrumbs" aria-label="${esc(t("page.breadcrumb"))}"><ol>${crumbs.map((c, i) => `<li>${i < crumbs.length - 1 ? `<a href="${esc(c.href)}">${esc(c.name)}</a>` : `<span aria-current="page">${esc(c.name)}</span>`}</li>`).join("")}</ol></nav>` : "";
    return `<section class="page-head theme-dark section-blobs"><div class="blobs" aria-hidden="true"><span></span><span></span><span></span></div><div class="container">${trail}<h1>${esc(h1)}</h1>${intro ? `<p class="page-intro">${esc(intro)}</p>` : ""}${meta ? `<p class="page-meta">${esc(meta)}</p>` : ""}</div></section>`;
  }

  // Dish or offer page
  function detail(entry, name, { back, backLabel, orderLabel, related = [] }) {
    const old = Number(pick(entry.oldPrice));
    const tags = (entry.tags || []).map(g => `<span class="detail-tag">${esc(t(`tag.${pick(g).toLowerCase()}`).replace(/^tag\./, ""))}</span>`).join("");
    const at = (entry.branches || []).map(s => (config.branches || []).find(b => pick(b.slug) === s) || fail(`Unknown branch "${s}" on "${name}"`)).map(b => L(b.name));
    const facts = [["page.ingredients", L(entry.ingredients)], ["page.allergens", L(entry.allergens)], ["page.availableAt", at.join(lang === "ar" ? "، " : ", ")]]
      .filter(f => f[1]).map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`).join("");
    return section(`<div class="detail-grid"><div class="detail-media">${img(entry.image, alt(entry, name), { eager: true, sizes: "(min-width: 900px) 560px, 92vw" })}</div>
<div class="detail-body">${tags ? `<p class="detail-tags">${tags}</p>` : ""}<p class="detail-text">${esc(L(entry.description))}</p>
${price(entry.price) || (entry.sizes ? `<p class="menu-sizes">${sizes(entry)}</p>` : "")}${old ? `<span class="price-old">${old} ${esc(t("currency"))}</span>` : ""}
${L(entry.note) ? `<p class="offer-note">${esc(L(entry.note))}</p>` : ""}${facts ? `<dl class="detail-facts">${facts}</dl>` : ""}
<p class="detail-actions">${orderButton(entry, name, orderLabel)}<a class="btn btn-lg btn-glass" href="${esc(back)}">${esc(backLabel)}</a></p></div></div>`)
      + (related.length ? section(`<h2>${esc(t("page.related"))}</h2>${grid(related.map(itemCard))}`, "section-alt") : "");
  }

  // Extra details below the branch card and map
  function branchExtras(b) {
    const parts = [];
    if ((b.specialHours || []).length) parts.push(`<h2>${esc(t("page.specialHours"))}</h2><ul>${b.specialHours.map(h => `<li>${esc([L(h.note), pick(h.date)].filter(Boolean).join(" · "))}: <bdi dir="ltr">${h.open && h.close ? esc(`${pick(h.open)} – ${pick(h.close)}`) : esc(t("page.closed"))}</bdi></li>`).join("")}</ul>`);
    if ((b.facilities || []).length) parts.push(`<h2>${esc(t("page.facilities"))}</h2><ul>${b.facilities.map(f => `<li>${esc(L(f))}</li>`).join("")}</ul>`);
    if ((b.images || []).length) parts.push(`<h2>${esc(t("page.photos"))}</h2><div class="card-grid photo-grid">${b.images.map(i => img(i.image || i, i.image ? alt(i, L(b.name)) : L(b.name), { sizes: "(min-width: 640px) 45vw, 92vw" })).join("")}</div>`);
    if (isHttp(pick(b.googleBusinessProfile))) parts.push(`<p class="block-cta"><a class="btn" href="${esc(pick(b.googleBusinessProfile))}" target="_blank" rel="noopener">${esc(t("page.gbp"))}</a></p>`);
    return parts.length ? section(`<div class="prose">${parts.join("")}</div>`) : "";
  }

  const article = (html, cover = "") => section(`<div class="prose">${cover}${html}</div>`);

  return { esc, L, alt, img, card, grid, section, article, pageHead, blocks, faqList, detail, branchExtras, branchList };
};
