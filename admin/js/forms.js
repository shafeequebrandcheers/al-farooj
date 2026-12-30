/* =========================================================
   FORMS - edit forms made from schemas/*.schema.json
   Every { en, ar } field shows English and Arabic side by side.
   Lists can be added to, removed from and reordered (drag or
   arrow buttons). Blocks pick their fields by type. Any "seo"
   group gets the shared SEO panel with a Google preview.
   ========================================================= */
import { h, humanize, dialog } from "./ui.js";
import { kindOf } from "./schema.js";
import { richEditor } from "./richtext.js";
import { canChange } from "./access.js";

const NOTES = ["status", "toConfirm", "review"];
const HIDDEN = ["$schema"];
const LONG = /^(description|intro|text|a|note|caption|content|answer|subtitle|body|message|greeting)$/i;
const DATE = /^(date|updated|startDate|endDate)$/;
const LABEL_KEYS = ["name", "title", "label", "q", "text", "heading", "platform", "file", "from", "day", "days", "id", "slug", "author"];

const pickText = (v, lang) => (v && typeof v === "object" ? v[lang] || v.en || "" : v == null ? "" : String(v));

export function createForms({ store, t, getLang, role, openMediaPicker, pickLink, previewUrlFor }) {
  const schemas = () => store.schemas();
  const rules = () => store.state.rules || {};
  let ctxRel = "";
  const open = new Set(); // pointers of open list items, kept across re-renders

  const touch = () => store.touch(ctxRel);

  // ---------- Labels ----------
  function labelFor(key, view) {
    const k = `field.${key}`;
    const txt = t(k);
    return txt !== k ? txt : humanize(key);
  }
  // Schema descriptions are written for the JSON files; skip the ones about JSON syntax
  const JSONISH = /\{ "|"en"|in quotes|without quotes|\(no quotes\)/;
  function help(view) {
    const d = view && view.schema && view.schema.description;
    if (!d || JSONISH.test(d)) return null;
    return h("p", { class: "help", text: d.replace(/^false = /, `${t("help.off")}: `).replace(/^true = /, `${t("help.on")}: `) });
  }
  function summaryOf(value, index) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      if (value.type && typeof value.type === "string" && !value.name) {
        const inner = LABEL_KEYS.map(k => pickText(value[k], getLang())).find(Boolean);
        return `${t(`block.${value.type}`)}${inner ? ` · ${inner.replace(/[*_[\]]/g, "").slice(0, 60)}` : ""}`;
      }
      const found = LABEL_KEYS.map(k => pickText(value[k], getLang())).find(Boolean);
      if (found) return found.replace(/[*_[\]]/g, "").slice(0, 80);
    } else if (value !== null && value !== undefined && typeof value !== "object") return String(value).slice(0, 80);
    else if (value && typeof value === "object" && (value.en || value.ar)) return pickText(value, getLang()).slice(0, 80);
    return `${t("item")} ${index + 1}`;
  }

  // ---------- Inputs ----------
  function autosize(el) { const fit = () => { el.style.height = "auto"; el.style.height = `${el.scrollHeight + 2}px`; }; el.addEventListener("input", fit); requestAnimationFrame(fit); return el; }

  function textInput({ value, long, dir, label, onInput, type = "text", placeholder }) {
    const el = long ? autosize(h("textarea", { rows: 2, dir, "aria-label": label, placeholder })) : h("input", { type, dir, "aria-label": label, placeholder });
    el.value = value ?? "";
    el.addEventListener("input", () => onInput(el.value));
    return el;
  }

  // { en, ar } (or the same text for both)
  function bilingual(parent, key, view, pointer) {
    const rich = !!view.schema["x-rich"];
    const long = rich || LONG.test(key) || String(pickText(parent[key], "en")).length > 70;
    const get = lang => { const v = parent[key]; return v && typeof v === "object" ? v[lang] ?? "" : v ?? ""; };
    const set = (lang, value) => {
      const v = parent[key];
      const obj = v && typeof v === "object" ? v : { en: v ?? "", ar: v ?? "" };
      obj[lang] = value;
      parent[key] = obj;
      touch();
    };
    const side = lang => {
      const label = `${labelFor(key, view)} (${lang === "en" ? "English" : "العربية"})`;
      const input = rich
        ? richEditor({ value: get(lang), dir: lang === "ar" ? "rtl" : "ltr", label, t, pickLink, onChange: v => set(lang, v) })
        : textInput({ value: get(lang), long, dir: lang === "ar" ? "rtl" : "ltr", label, onInput: v => set(lang, v) });
      return h("label", { class: `lang-field lang-${lang}` }, h("span", { class: "lang-tag", text: lang === "en" ? "EN" : "ع" }), input);
    };
    const linkLike = /^(link|landingPage)$/.test(key);
    return h("div", { class: "bilingual" }, side("en"), side("ar"),
      linkLike ? h("button", { type: "button", class: "btn btn-sm", text: t("link.pick"), onclick: async () => {
        const choice = await pickLink(null, { noRel: true });
        if (!choice) return;
        parent[key] = { en: choice.target, ar: choice.target };
        touch();
        rerender();
      } }) : null);
  }

  function slugField(parent, key, view) {
    const v = parent[key];
    const clean = s => s.trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/[^\p{Ll}\p{Lo}\p{M}\p{N}-]/gu, "").replace(/-+/g, "-").replace(/^-|-$/g, "");
    const one = (lang, value, set) => {
      const input = h("input", { type: "text", dir: lang === "ar" ? "rtl" : "ltr", "aria-label": `${labelFor(key)}${lang ? ` (${lang})` : ""}`, value: value ?? "" });
      input.addEventListener("input", () => set(input.value));
      input.addEventListener("change", () => { input.value = clean(input.value); set(input.value); });
      return input;
    };
    if (v && typeof v === "object") return h("div", { class: "bilingual" },
      h("label", { class: "lang-field" }, h("span", { class: "lang-tag", text: "EN" }), one("en", v.en, x => { v.en = x; touch(); })),
      h("label", { class: "lang-field" }, h("span", { class: "lang-tag", text: "ع" }), one("ar", v.ar, x => { v.ar = x; touch(); })));
    return h("div", { class: "slug-row" }, one("", v, x => { parent[key] = x; touch(); }),
      h("button", { type: "button", class: "btn btn-sm", text: t("slug.perLanguage"), onclick: () => { parent[key] = { en: v || "", ar: v || "" }; touch(); rerender(); } }));
  }

  function imageField(parent, key) {
    const thumb = h("img", { class: "thumb", alt: "" });
    const pathText = h("code", { class: "path" });
    const show = () => {
      const v = parent[key] || "";
      pathText.textContent = v || t("media.none");
      thumb.hidden = !v || /^https:/.test(v);
      if (v && !/^https:/.test(v)) store.imageUrl(v).then(u => { thumb.src = u; }).catch(() => {});
    };
    show();
    return h("div", { class: "image-field" }, thumb, h("div", {}, pathText,
      h("div", { class: "row" },
        h("button", { type: "button", class: "btn btn-sm", text: t("media.choose"), onclick: async () => { const p = await openMediaPicker(parent[key]); if (p) { parent[key] = p; touch(); show(); } } }),
        h("button", { type: "button", class: "btn btn-sm", text: t("media.remove"), onclick: () => { parent[key] = ""; touch(); show(); } }))));
  }

  function enumField(parent, key, view, required) {
    const sel = h("select", { "aria-label": labelFor(key, view) },
      required ? null : h("option", { value: "", text: "—" }),
      view.schema.enum.map(v => h("option", { value: JSON.stringify(v), text: t(`enum.${v}`) !== `enum.${v}` ? t(`enum.${v}`) : String(v) })));
    sel.value = parent[key] === undefined ? "" : JSON.stringify(parent[key]);
    sel.addEventListener("change", () => { if (sel.value === "") delete parent[key]; else parent[key] = JSON.parse(sel.value); touch(); });
    return sel;
  }

  function jsonField(parent, key) {
    const area = autosize(h("textarea", { class: "code", rows: 4, spellcheck: false, dir: "ltr", "aria-label": labelFor(key) }));
    area.value = parent[key] === undefined ? "" : JSON.stringify(parent[key], null, 2);
    const msg = h("p", { class: "field-msg" });
    area.addEventListener("input", () => {
      if (!area.value.trim()) { delete parent[key]; msg.textContent = ""; touch(); return; }
      try { parent[key] = JSON.parse(area.value); msg.textContent = ""; area.classList.remove("invalid"); touch(); }
      catch (e) { msg.textContent = t("json.invalid"); area.classList.add("invalid"); }
    });
    return h("div", {}, area, msg);
  }

  // ---------- Generic field ----------
  function field(parent, key, viewIn, pointer, { required = false, removable = false } = {}) {
    const view = schemas().view(viewIn.schema, viewIn.file);
    const kind = kindOf(view);
    const s = view.schema;
    let control;
    if (key === "seo" && kind === "object") return seoPanel(parent, pointer);
    if (key === "customSchema") control = jsonField(parent, key);
    else if (kind === "text") control = bilingual(parent, key, view, pointer);
    else if (kind === "slug") control = slugField(parent, key, view);
    else if (kind === "image") control = imageField(parent, key);
    else if (kind === "enum") control = enumField(parent, key, view, required);
    else if (kind === "boolean") {
      const box = h("input", { type: "checkbox", checked: parent[key] === true, "aria-label": labelFor(key, view) });
      box.addEventListener("change", () => { parent[key] = box.checked; touch(); });
      control = h("label", { class: "switch" }, box, h("span", { text: t("bool.yes") }));
    } else if (kind === "number") {
      const input = h("input", { type: "number", step: "any", dir: "ltr", value: parent[key] ?? "", "aria-label": labelFor(key, view) });
      input.addEventListener("input", () => { if (input.value === "") delete parent[key]; else parent[key] = Number(input.value); touch(); });
      control = input;
    } else if (kind === "string") {
      const type = DATE.test(key) ? "date" : /url|link|map|embed/i.test(key) || (s.pattern && s.pattern.includes("https")) ? "url" : /email/i.test(key) ? "email" : /^(phone|whatsapp)$/i.test(key) ? "tel" : "text";
      control = textInput({ value: parent[key], long: type === "text" && (LONG.test(key) || String(parent[key] || "").length > 80), dir: type === "text" ? "auto" : "ltr", label: labelFor(key, view), type, onInput: v => { parent[key] = v; touch(); } });
    } else if (kind === "array") control = list(parent, key, view, pointer);
    else if (kind === "object") control = object(parent[key] || (parent[key] = {}), view, pointer);
    else control = jsonField(parent, key);

    const wrapper = h("div", { class: `field field-${kind}`, dataset: { pointer } },
      h("div", { class: "field-head" },
        h("span", { class: "field-label", text: labelFor(key, view) }),
        required ? null : removable ? h("button", { type: "button", class: "icon-btn small", title: t("field.removeField"), "aria-label": `${t("field.removeField")}: ${labelFor(key, view)}`, text: "×", onclick: () => { delete parent[key]; touch(); rerender(); } }) : null),
      kind === "image" ? null : help(view), control, h("p", { class: "field-error", role: "alert" }));
    return wrapper;
  }

  // ---------- Objects ----------
  function object(value, view, pointer, { top = false } = {}) {
    const s = view.schema;
    const props = s.properties || {};
    const required = s.required || [];
    const box = h("div", { class: top ? "form-top" : "group" });
    const keys = Object.keys(props).filter(k => !HIDDEN.includes(k));
    const present = keys.filter(k => required.includes(k) || value[k] !== undefined);
    const missing = keys.filter(k => !present.includes(k));
    const locked = k => top && !canChange(role, `content/${ctxRel}`, k, rules());

    // Status and notes for the client (never published) in a closed box at the top
    const noteKeys = top ? present.filter(k => NOTES.includes(k)) : [];
    if (noteKeys.length) {
      const flag = value.status === "placeholder" ? ` · ${t("notes.placeholder")}` : "";
      const notes = h("details", { class: "notes" }, h("summary", { text: `${t("notes.title")}${flag}` }));
      noteKeys.forEach(k => notes.append(field(value, k, { schema: props[k], file: view.file }, `${pointer}/${k}`, { required: required.includes(k), removable: !required.includes(k) })));
      box.append(notes);
    }
    present.filter(k => !(top && NOTES.includes(k))).forEach(k => {
      const f = field(value, k, { schema: props[k], file: view.file }, `${pointer}/${k}`, { required: required.includes(k), removable: !required.includes(k) });
      if (locked(k)) { f.classList.add("locked"); f.querySelectorAll("input, textarea, select, button, [contenteditable]").forEach(el => { el.disabled = true; if (el.isContentEditable) el.contentEditable = "false"; }); f.querySelector(".field-head").append(h("span", { class: "badge", text: t("role.adminOnly") })); }
      box.append(f);
    });
    if (missing.length) {
      const sel = h("select", { "aria-label": t("field.add") }, h("option", { value: "", text: `+ ${t("field.add")}…` }), missing.filter(k => !locked(k)).map(k => h("option", { value: k, text: labelFor(k, props[k]) })));
      sel.addEventListener("change", () => {
        const k = sel.value;
        if (!k) return;
        value[k] = emptyFor(schemas().view(props[k], view.file));
        touch();
        rerender();
      });
      if (sel.options.length > 1) box.append(h("div", { class: "add-field" }, sel));
    }
    return box;
  }

  // A new empty value that passes the schema where possible
  function emptyFor(viewIn) {
    const view = schemas().view(viewIn.schema, viewIn.file);
    const kind = kindOf(view);
    const s = view.schema;
    if (kind === "text") return { en: "", ar: "" };
    if (kind === "slug" || kind === "string" || kind === "image") return "";
    if (kind === "enum") return s.enum[0];
    if (kind === "boolean") return false;
    if (kind === "number") return 0;
    if (kind === "array") return [];
    if (kind === "object") {
      const o = {};
      (s.required || []).forEach(k => { o[k] = emptyFor({ schema: s.properties[k], file: view.file }); });
      return o;
    }
    return null;
  }

  // ---------- Lists ----------
  function list(parent, key, view, pointer) {
    const arr = parent[key] || (parent[key] = []);
    const itemView = schemas().view(view.schema.items || {}, view.file);
    const isBlocks = itemView.schema.allOf && itemView.schema.allOf.some(x => x.if && x.if.properties && x.if.properties.type);
    const itemKind = kindOf(itemView);
    const simple = ["string", "text", "number", "enum", "image", "slug"].includes(itemKind);
    const box = h("div", { class: `list${isBlocks ? " blocks" : ""}` });

    const move = (from, to) => { if (to < 0 || to >= arr.length) return; const [x] = arr.splice(from, 1); arr.splice(to, 0, x); touch(); redraw(); };
    let dragFrom = null;

    function row(item, i) {
      const p = `${pointer}/${i}`;
      const controls = h("div", { class: "item-tools" },
        h("button", { type: "button", class: "icon-btn small drag", title: t("list.drag"), "aria-label": t("list.drag"), text: "⋮⋮", draggable: true }),
        h("button", { type: "button", class: "icon-btn small", title: t("list.up"), "aria-label": `${t("list.up")} ${i + 1}`, text: "↑", disabled: i === 0, onclick: () => move(i, i - 1) }),
        h("button", { type: "button", class: "icon-btn small", title: t("list.down"), "aria-label": `${t("list.down")} ${i + 1}`, text: "↓", disabled: i === arr.length - 1, onclick: () => move(i, i + 1) }),
        h("button", { type: "button", class: "icon-btn small", title: t("list.duplicate"), "aria-label": `${t("list.duplicate")} ${i + 1}`, text: "⧉", onclick: () => { arr.splice(i + 1, 0, JSON.parse(JSON.stringify(arr[i]))); touch(); redraw(); } }),
        h("button", { type: "button", class: "icon-btn small danger", title: t("list.remove"), "aria-label": `${t("list.remove")} ${i + 1}`, text: "×", onclick: () => { arr.splice(i, 1); touch(); redraw(); } }));
      let el;
      if (simple) {
        el = h("div", { class: "list-row" }, h("div", { class: "grow" }, fieldControl(arr, i, itemView, p)), controls);
      } else {
        const details = h("details", { class: "list-item", dataset: { pointer: p } });
        const summary = h("summary", {}, h("span", { class: "item-title", text: summaryOf(item, i) }), controls);
        details.append(summary);
        const body = h("div", { class: "item-body" });
        details.append(body);
        const fill = () => {
          if (body.childElementCount) return;
          const v = blockView(item, itemView, isBlocks);
          if (kindOf(v) === "object") body.append(object(item, v, p));
          else if (kindOf(v) === "array") body.append(list(arr, i, v, p));
          else body.append(field(arr, i, v, p, { required: true }));
        };
        details.addEventListener("toggle", () => { if (details.open) { open.add(p); fill(); } else open.delete(p); });
        body.addEventListener("input", () => { summary.firstChild.textContent = summaryOf(item, i); });
        if (open.has(p)) { details.open = true; fill(); }
        el = details;
      }
      const handle = controls.querySelector(".drag");
      handle.addEventListener("dragstart", e => { dragFrom = i; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); el.classList.add("dragging"); });
      handle.addEventListener("dragend", () => el.classList.remove("dragging"));
      el.addEventListener("dragover", e => { if (dragFrom !== null) { e.preventDefault(); el.classList.add("drop"); } });
      el.addEventListener("dragleave", () => el.classList.remove("drop"));
      el.addEventListener("drop", e => { e.preventDefault(); el.classList.remove("drop"); const from = dragFrom; dragFrom = null; if (from !== null && from !== i) move(from, i); });
      return el;
    }

    function redraw() {
      box.replaceChildren(...arr.map(row), addBar());
    }
    function addBar() {
      if (isBlocks) {
        const sel = h("select", { "aria-label": t("block.add") }, h("option", { value: "", text: `+ ${t("block.add")}…` }), schemas().blockTypes().map(b => h("option", { value: b.type, text: t(`block.${b.type}`) })));
        sel.addEventListener("change", () => {
          if (!sel.value) return;
          const type = sel.value;
          const def = schemas().blockTypes().find(b => b.type === type);
          const block = { type };
          const v = { schema: def.schema, file: "common.schema.json" };
          Object.entries(def.schema.properties || {}).forEach(([k, ps]) => { if (k !== "type" && ["text", "title", "label", "items", "columns", "image"].includes(k)) block[k] = emptyFor({ schema: ps, file: v.file }); });
          if (type === "columns") block.columns = [{ en: "", ar: "" }, { en: "", ar: "" }];
          if (type === "list" || type === "faq") block.items = [emptyFor({ schema: def.schema.properties.items.items, file: v.file })];
          arr.push(block);
          open.add(`${pointer}/${arr.length - 1}`);
          touch();
          redraw();
        });
        return h("div", { class: "add-bar" }, sel);
      }
      return h("div", { class: "add-bar" }, h("button", { type: "button", class: "btn btn-sm", text: `+ ${t("list.add")}`, onclick: () => {
        const item = emptyFor(itemView);
        // Copy the shape of the last item for convenience (new id / slug left empty)
        arr.push(item);
        if (!simple) open.add(`${pointer}/${arr.length - 1}`);
        touch();
        redraw();
      } }));
    }
    redraw();
    return box;
  }

  // The schema for one block (by its type), or the item schema
  function blockView(item, itemView, isBlocks) {
    if (!isBlocks || !item || !item.type) return itemView;
    const def = schemas().blockTypes().find(b => b.type === item.type);
    return def ? { schema: { ...def.schema, properties: Object.fromEntries(Object.entries(def.schema.properties).filter(([k]) => k !== "type")) }, file: "common.schema.json" } : itemView;
  }

  // Just the input(s) for a value, without label and help
  function fieldControl(parent, key, view, pointer) {
    const f = field(parent, key, view, pointer, { required: true });
    const kids = [...f.children].filter(c => !c.classList.contains("field-head") && !c.classList.contains("help") && !c.classList.contains("field-error"));
    const wrap = h("div", { class: "field bare", dataset: { pointer } }, kids, h("p", { class: "field-error", role: "alert" }));
    return wrap;
  }

  // ---------- SEO panel ----------
  const ROBOTS = ["index, follow", "noindex, follow", "index, nofollow", "noindex, nofollow"];
  const SCHEMA_TYPES = ["Organization", "WebSite", "Restaurant", "BreadcrumbList", "Menu", "MenuItem", "Offer", "FAQPage", "BlogPosting"];

  function entryId(pointer, value) {
    if (/^(pages|landing|blog)\//.test(ctxRel) || ctxRel === "home.json") return pointer === "" ? ctxRel : null;
    if (ctxRel === "menu.json") {
      const m = pointer.match(/^\/categories\/(\d+)(\/items\/(\d+))?$/);
      if (!m) return null;
      return m[2] ? `menu:${value.id}` : `menu.json/categories/${m[1]}`;
    }
    const m = pointer.match(/^\/(offers|branches)\/(\d+)$/);
    return m ? `${ctxRel}/${m[1]}/${m[2]}` : null;
  }

  function seoPanel(parent, pointer) {
    const seo = parent.seo || (parent.seo = {});
    const ownerPointer = pointer.replace(/\/seo$/, "");
    const id = entryId(ownerPointer, parent);
    const view = schemas().view({ $ref: "common.schema.json#/definitions/seo" });
    const props = view.schema.properties;
    const box = h("section", { class: "seo-panel field", dataset: { pointer } }, h("h3", { text: t("seo.title") }), h("p", { class: "help", text: t("seo.help") }));
    const preview = h("div", { class: "serp" });
    const counter = (lang, which, max) => h("span", { class: "count", dataset: { lang, which, max } });

    const textRow = (key, max) => {
      const f = field(seo, key, { schema: props[key], file: view.file }, `${pointer}/${key}`, { required: true });
      if (max) f.querySelectorAll(".lang-field").forEach((lf, i) => lf.append(counter(i ? "ar" : "en", key, max)));
      return f;
    };
    const grid = h("div", { class: "seo-grid" });
    grid.append(textRow("title", 60), textRow("description", 160), textRow("h1"));

    // Keywords: planning notes only, never published
    const kw = h("input", { type: "text", value: seo.focusKeyword || "", "aria-label": labelFor("focusKeyword") });
    kw.addEventListener("input", () => { if (kw.value) seo.focusKeyword = kw.value; else delete seo.focusKeyword; touch(); update(); });
    const kw2 = h("input", { type: "text", value: (seo.secondaryKeywords || []).join(", "), "aria-label": labelFor("secondaryKeywords") });
    kw2.addEventListener("input", () => { const l = kw2.value.split(",").map(s => s.trim()).filter(Boolean); if (l.length) seo.secondaryKeywords = l; else delete seo.secondaryKeywords; touch(); });
    grid.append(h("div", { class: "field", dataset: { pointer: `${pointer}/focusKeyword` } }, h("span", { class: "field-label", text: labelFor("focusKeyword") }), h("p", { class: "help", text: t("seo.keywordHelp") }), kw, h("ul", { class: "kw-checks" }), h("p", { class: "field-error" })),
      h("div", { class: "field", dataset: { pointer: `${pointer}/secondaryKeywords` } }, h("span", { class: "field-label", text: labelFor("secondaryKeywords") }), h("p", { class: "help", text: t("seo.commaHelp") }), kw2, h("p", { class: "field-error" })));

    // Address and indexing
    const canonical = h("input", { type: "url", dir: "ltr", value: typeof seo.canonical === "string" ? seo.canonical : "", placeholder: t("seo.canonicalAuto"), "aria-label": labelFor("canonical") });
    canonical.addEventListener("input", () => { if (canonical.value) seo.canonical = canonical.value; else delete seo.canonical; touch(); });
    const robots = h("select", { "aria-label": labelFor("robots") }, ROBOTS.map(r => h("option", { value: r, text: r })));
    robots.value = ROBOTS.includes(seo.robots) ? seo.robots : "index, follow";
    robots.addEventListener("change", () => { if (robots.value === "index, follow") delete seo.robots; else seo.robots = robots.value; touch(); update(); });
    const sitemap = h("input", { type: "checkbox", checked: seo.sitemap !== false });
    sitemap.addEventListener("change", () => { if (sitemap.checked) delete seo.sitemap; else seo.sitemap = false; touch(); });
    grid.append(
      h("div", { class: "field", dataset: { pointer: `${pointer}/canonical` } }, h("span", { class: "field-label", text: labelFor("canonical") }), canonical, h("p", { class: "field-error" })),
      h("div", { class: "field", dataset: { pointer: `${pointer}/robots` } }, h("span", { class: "field-label", text: labelFor("robots") }), robots, h("label", { class: "switch" }, sitemap, h("span", { text: t("seo.inSitemap") })), h("p", { class: "field-error" })));

    // Social sharing
    const social = h("details", { class: "sub" }, h("summary", { text: t("seo.social") }));
    social.append(textRow("shareTitle"), textRow("shareDescription"), field(seo, "shareImage", { schema: props.shareImage, file: view.file }, `${pointer}/shareImage`, { required: true }));

    // Structured data (JSON-LD)
    const structured = h("details", { class: "sub" }, h("summary", { text: t("seo.structured") }));
    const auto = h("input", { type: "checkbox", checked: seo.schema !== false });
    auto.addEventListener("change", () => { if (auto.checked) delete seo.schema; else seo.schema = false; touch(); });
    const types = h("div", { class: "chips" }, SCHEMA_TYPES.map(ty => {
      const c = h("input", { type: "checkbox", checked: (seo.schemaTypes || []).includes(ty) });
      c.addEventListener("change", () => {
        const l = new Set(seo.schemaTypes || []);
        if (c.checked) l.add(ty); else l.delete(ty);
        if (l.size) seo.schemaTypes = [...l]; else delete seo.schemaTypes;
        touch();
      });
      return h("label", { class: "chip" }, c, ty);
    }));
    const custom = autosize(h("textarea", { class: "code", rows: 4, dir: "ltr", spellcheck: false, placeholder: '{ "@context": "https://schema.org", "@type": "Restaurant", ... }', "aria-label": t("seo.customSchema") }));
    custom.value = seo.customSchema ? JSON.stringify(seo.customSchema, null, 2) : "";
    const customMsg = h("p", { class: "field-msg" });
    const customOn = h("input", { type: "checkbox", checked: seo.customSchema !== undefined });
    const checkCustom = () => {
      if (!customOn.checked || !custom.value.trim()) { delete seo.customSchema; customMsg.textContent = ""; touch(); return; }
      try {
        const v = JSON.parse(custom.value);
        const nodes = [].concat(v["@graph"] || v);
        const bad = nodes.filter(n => !n || typeof n !== "object" || !n["@type"]);
        if (bad.length) throw new Error(t("seo.needsType"));
        const ctx = nodes.every(n => !n["@context"] || /schema\.org/.test(n["@context"]));
        seo.customSchema = v;
        customMsg.textContent = ctx ? `✓ ${t("seo.valid")} (${nodes.map(n => n["@type"]).join(", ")})` : t("seo.context");
        customMsg.className = `field-msg ${ctx ? "ok" : "warn"}`;
        touch();
      } catch (e) { customMsg.textContent = e.message || t("json.invalid"); customMsg.className = "field-msg bad"; }
    };
    custom.addEventListener("input", checkCustom);
    customOn.addEventListener("change", checkCustom);
    structured.append(
      h("label", { class: "switch" }, auto, h("span", { text: t("seo.autoSchema") })),
      h("p", { class: "help", text: t("seo.typesHelp") }), types,
      h("label", { class: "switch" }, customOn, h("span", { text: t("seo.customSchema") })),
      h("div", { class: "field", dataset: { pointer: `${pointer}/customSchema` } }, custom, customMsg, h("button", { type: "button", class: "btn btn-sm", text: t("seo.validate"), onclick: checkCustom }), h("p", { class: "field-error" })));

    function update() {
      const info = id ? store.seoPreview(id) : null;
      preview.replaceChildren(h("div", { class: "serp-head", text: t("seo.preview") }));
      ["en", "ar"].forEach(lang => {
        const m = info && info.meta[lang];
        const title = (m && m.title) || pickText(seo.title, lang) || "—";
        const desc = (m && m.description) || pickText(seo.description, lang) || "";
        const url = m ? m.url : "";
        const link = info && previewUrlFor(info.page, lang);
        preview.append(h("div", { class: "serp-item", dir: lang === "ar" ? "rtl" : "ltr" },
          h("div", { class: "serp-url", dir: "ltr", text: url ? url.replace(/^https?:\/\//, "").replace(/\/$/, "").split("/").join(" › ") : t("seo.noUrl") }),
          h("div", { class: "serp-title", text: title.length > 62 ? `${title.slice(0, 60)}…` : title }),
          h("div", { class: "serp-desc", text: desc.length > 162 ? `${desc.slice(0, 158)}…` : desc }),
          m && /noindex/.test(m.robots) ? h("div", { class: "badge warn", text: t("seo.hidden") }) : null,
          link ? h("a", { href: link, target: "_blank", rel: "noopener", class: "serp-open", text: t("seo.openPreview") }) : null));
      });
      // Counters use what will really be published (automatic value when empty)
      box.querySelectorAll(".count").forEach(c => {
        const m = info && info.meta[c.dataset.lang];
        const own = pickText(seo[c.dataset.which], c.dataset.lang);
        const used = own || (m && (c.dataset.which === "title" ? m.title : m.description)) || "";
        const n = [...used].length, max = Number(c.dataset.max);
        c.textContent = `${n}/${max}${own ? "" : ` (${t("seo.auto")})`}`;
        c.className = `count ${n > max ? "over" : n < max * 0.5 ? "short" : "good"}`;
      });
      const checks = box.querySelector(".kw-checks");
      if (checks) {
        const k = (seo.focusKeyword || "").toLowerCase().trim();
        const m = info && info.meta.en;
        checks.replaceChildren(...(k && m ? [["seo.kwTitle", m.title], ["seo.kwDesc", m.description], ["seo.kwH1", m.h1]].map(([key, text]) => h("li", { class: String(text || "").toLowerCase().includes(k) ? "ok" : "no", text: t(key) })) : []));
      }
    }
    box.addEventListener("input", () => setTimeout(update, 50));
    box.addEventListener("change", () => setTimeout(update, 50));
    box.append(h("div", { class: "seo-layout" }, h("div", {}, grid, social, structured), preview));
    setTimeout(update, 0);
    return box;
  }

  // ---------- Whole file ----------
  let currentHost = null;
  function rerender() { if (currentHost) render(currentHost, ctxRel); }

  function render(host, rel) {
    if (rel !== ctxRel) open.clear();
    ctxRel = rel;
    currentHost = host;
    const V = window.SiteCore.validate;
    const schemaFile = `${V.schemaFor(rel)}.schema.json`;
    const view = schemas().view({ $ref: `${schemaFile}#` }, schemaFile);
    const data = store.files[rel];
    const scroll = window.scrollY;
    host.replaceChildren(object(data, view, "", { top: true }));
    window.scrollTo(0, scroll);
    showErrors(host, rel);
  }

  // Marks fields with schema errors (same messages as the build)
  function showErrors(host, rel) {
    const V = window.SiteCore.validate;
    host.querySelectorAll(".has-error").forEach(el => el.classList.remove("has-error"));
    host.querySelectorAll(".field-error").forEach(el => { el.textContent = ""; });
    const data = store.files[rel];
    if (!data) return 0;
    const errors = store.schemas().validate(`${V.schemaFor(rel)}.schema.json`, data);
    const anyOf = errors.filter(e => e.keyword === "anyOf").map(e => e.schemaPath);
    const shown = errors.filter(e => e.keyword !== "if" && !anyOf.some(p => e.schemaPath.startsWith(`${p}/`)));
    shown.forEach(e => {
      let p = e.keyword === "required" ? `${e.instancePath}/${e.params.missingProperty}` : e.keyword === "additionalProperties" ? e.instancePath : e.instancePath;
      let el = null;
      while (!(el = host.querySelector(`[data-pointer="${CSS.escape(p)}"]`)) && p) p = p.replace(/\/[^/]*$/, "");
      const target = el || host;
      target.classList.add("has-error");
      const msgBox = target.querySelector(":scope > .field-error") || target.querySelector(".field-error");
      if (msgBox) msgBox.textContent = [msgBox.textContent, V.explain(e)].filter(Boolean).join(" ");
      // Open the list items that contain the error
      let d = target.closest("details");
      while (d) { d.open = true; d = d.parentElement && d.parentElement.closest("details"); }
    });
    return shown.length;
  }

  return { render, rerender, showErrors, emptyFor };
}
