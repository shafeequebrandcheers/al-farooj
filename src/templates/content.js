/* =========================================================
   CONTENT - HTML for the generated pages (build time only)
   Page header + breadcrumbs, content blocks, dish / offer /
   branch details, FAQ and blog. Uses the site's own classes.
   ========================================================= */
const { pick, isAvailable } = require("../shared/helpers.js");

const esc = v => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const isHttp = v => /^https?:\/\//i.test(v || "");
const icon = (id, cls = "icon") => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"></use></svg>`;

module.exports = function createContent({ config, lang, root, t, elements, linkTo, itemById, fail }) {
  const { L, altOf: alt, picture, formatPrice, sizeList, orderButton: button, dishCard } = elements;
  const html = node => (node ? node.outerHTML : "");
  const img = (src, altText, options) => html(picture(src, altText, options));
  const itemCard = (item, options) => html(dishCard(item, options));

  function href(target) {
    const v = L(target);
    if (v.startsWith("page:")) return linkTo(v.slice(5));
    if (isHttp(v) || /^(mailto:|tel:)/i.test(v)) return v;
    return fail(`Link "${v}" is not valid: use page:menu, https://, mailto: or tel:`);
  }

  // **bold**, *italic*, __underline__, [text](page:menu), [text](https://... nofollow)
  function rich(value) {
    return esc(L(value))
      .replace(/\[([^\]]+)\]\(([^\s)]+)((?:\s+(?:nofollow|sponsored|ugc))*)\)/g, (_, label, target, rel) => {
        const url = href(target.replace(/&amp;/g, "&"));
        const external = isHttp(url);
        return `<a href="${esc(url)}"${external ? ` target="_blank" rel="${`noopener ${rel.trim()}`.trim()}"` : ""}>${label}</a>`;
      })
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(>])__([^_]+)__(?=$|[\s).,:;!?،؛؟<])/g, "$1<u>$2</u>")
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  }
  const alignClass = align => (align && align !== "start" ? ` class="align-${align}"` : "");
  const paragraphs = (value, align) => L(value).split(/\n{2,}/).filter(Boolean).map(p => `<p${alignClass(align)}>${rich(p)}</p>`).join("");

  const grid = cards => `<div class="card-grid">${cards.join("\n")}</div>`;

  function branchList() {
    return grid((config.branches || []).map(b => {
      const slug = pick(b.slug);
      const hours = (b.hours || []).map(h => `${L(h.day)}: ${L(h.time)}`);
      return `<article class="info-card"><h3>${slug ? `<a href="${esc(linkTo(`branches/${slug}`))}">${esc(L(b.name))}</a>` : esc(L(b.name))}</h3><p>${esc(L(b.address))}</p>${hours.map(h => `<p>${esc(h)}</p>`).join("")}</article>`;
    }));
  }

  const faqList = (items, heading = "h3") => `<div class="faq-list">${items.map(f => `<details class="faq-item"><summary><${heading}>${esc(L(f.q))}</${heading}></summary><div>${paragraphs(f.a)}</div></details>`).join("\n")}</div>`;

  function video(b) {
    const url = pick(b.url);
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) return `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" title="${esc(L(b.title) || "Video")}" loading="lazy" allowfullscreen></iframe></div>`;
    if (/^videos\/[\w./-]+$/.test(url)) return `<video src="${esc(root + url)}" controls preload="metadata" aria-label="${esc(L(b.title) || "Video")}"></video>`;
    return fail(`Video "${url}": use a YouTube link or a file like "videos/name.mp4"`);
  }

  const renderers = {
    heading: b => { const n = Math.min(6, Math.max(2, Number(b.level) || 2)); return `<h${n}${alignClass(b.align)}>${esc(L(b.text))}</h${n}>`; },
    text: b => paragraphs(b.text, b.align),
    hero: b => `<div class="banner theme-dark">${img(b.image, "", { sizes: "(min-width: 1280px) 1200px, 92vw" })}<div class="banner-text"><h2>${esc(L(b.title))}</h2>${paragraphs(b.text)}${L(b.label) && L(b.link) ? renderers.cta(b) : ""}</div></div>`,
    list: b => { const tag = b.ordered ? "ol" : "ul"; return `<${tag}>${(b.items || []).map(i => `<li>${rich(i)}</li>`).join("")}</${tag}>`; },
    image: b => `<figure>${img(b.image, L(b.imageAlt), { sizes: "(min-width: 860px) 820px, 92vw" })}${L(b.caption) ? `<figcaption>${esc(L(b.caption))}</figcaption>` : ""}</figure>`,
    columns: b => `<div class="columns">${(b.columns || []).map(c => `<div>${paragraphs(c)}</div>`).join("")}</div>`,
    table: b => `<div class="table-wrap"><table>${b.head ? `<thead><tr>${b.head.map(c => `<th scope="col">${esc(L(c))}</th>`).join("")}</tr></thead>` : ""}<tbody>${(b.rows || []).map(r => `<tr>${r.map(c => `<td>${rich(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
    video,
    menu: b => grid((b.items || []).map(s => itemById(s)).filter(i => isAvailable(i)).map(i => itemCard(i))),
    branches: branchList,
    faq: b => faqList(b.items || []),
    cta: b => { const url = href(b.link); return `<p class="block-cta"><a class="btn btn-lg" href="${esc(url)}"${isHttp(url) ? ' target="_blank" rel="noopener"' : ""}><span>${esc(L(b.label))}</span>${icon("i-arrow", "icon flip-rtl")}</a></p>`; }
  };
  const blocks = (list, where) => (list || []).map(b => (renderers[b.type] ? renderers[b.type](b) : fail(`Unknown block type "${b.type}" in ${where}`))).join("\n");

  const section = (html, cls = "", id = "") => `<section class="section theme-light ${cls}"${id ? ` id="${id}"` : ""}><div class="container">${html}</div></section>`;

  function pageHead(h1, intro, crumbs, meta = "") {
    const trail = crumbs.length ? `<nav class="breadcrumbs" aria-label="${esc(t("page.breadcrumb"))}"><ol>${crumbs.map((c, i) => `<li>${i < crumbs.length - 1 ? `<a href="${esc(c.href)}">${esc(c.name)}</a>` : `<span aria-current="page">${esc(c.name)}</span>`}</li>`).join("")}</ol></nav>` : "";
    return `<section class="page-head theme-dark"><div class="container">${trail}<h1>${esc(h1)}</h1>${intro ? `<p class="page-intro">${esc(intro)}</p>` : ""}${meta ? `<p class="page-meta">${esc(meta)}</p>` : ""}</div></section>`;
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
${pick(entry.price) ? html(formatPrice(entry.price)) : entry.sizes ? html(sizeList(entry)) : ""}${old ? `<span class="price-old">${old} ${esc(t("currency"))}</span>` : ""}
${L(entry.note) ? `<p class="offer-note">${esc(L(entry.note))}</p>` : ""}${facts ? `<dl class="detail-facts">${facts}</dl>` : ""}
${pick(entry.endDate) ? `<p class="offer-note" data-ends="${esc(pick(entry.endDate))}" data-ended-text="${esc(t("offers.ended"))}" hidden></p>` : ""}
<p class="detail-actions">${html(button(name, "btn btn-lg", orderLabel, entry))}${entry.landingPage ? `<a class="btn btn-lg btn-outline" href="${esc(href(entry.landingPage))}">${esc(t("offers.more"))}</a>` : ""}<a class="btn btn-lg btn-outline" href="${esc(back)}">${esc(backLabel)}</a></p></div></div>`)
      + (related.length ? section(`<h2>${esc(t("page.related"))}</h2>${grid(related.map(i => itemCard(i)))}`, "section-alt") : "");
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

  const tagList = tags => ((tags || []).length ? `<ul class="post-tags" aria-label="${esc(t("page.tags"))}">${tags.map(g => `<li>${esc(L(g))}</li>`).join("")}</ul>` : "");
  const article = (html, cover = "") => section(`<div class="prose">${cover}${html}</div>`);

  return { esc, L, alt, img, itemCard, grid, section, article, pageHead, blocks, faqList, detail, branchExtras, branchList, tagList };
};
