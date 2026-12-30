/* =========================================================
   MEDIA - the photo library (images/ + content/media.json)
   Upload (crop, resize to 1600px, WebP in the browser), search,
   choose, edit details (title, tags, alt, caption), replace,
   rename (every reference is updated in the same save), delete.
   ========================================================= */
import { h, dialog, toast, confirmBox } from "./ui.js";
import { findRefs, slugify } from "./refs.js";

const MAX = 1600;
const RATIOS = [["free", 0], ["1:1", 1], ["4:3", 4 / 3], ["3:2", 3 / 2], ["16:9", 16 / 9], ["1200×630", 1200 / 630]];

export function createMedia({ store, t, getLang }) {
  const lib = () => {
    if (!store.files["media.json"]) store.createFile("media.json", { $schema: "../schemas/media.schema.json", media: [] });
    return store.files["media.json"];
  };
  const infoOf = path => ((store.files["media.json"] || {}).media || []).find(m => m.file === path);
  const ensureInfo = path => { let m = infoOf(path); if (!m) { m = { file: path }; lib().media.push(m); } return m; };
  const folders = () => [...new Set(["images", ...store.images().map(p => p.split("/").slice(0, -1).join("/"))])].sort();

  // ---------- Crop + resize ----------
  async function loadImage(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }

  // Asks how to crop, returns WebP bytes (or the original SVG)
  async function prepare(file) {
    if (/svg/.test(file.type)) return { bytes: new Uint8Array(await file.arrayBuffer()), ext: "svg", type: "image/svg+xml" };
    const img = await loadImage(file);
    const canvas = h("canvas", { class: "crop-canvas" });
    const ratioSel = h("select", { "aria-label": t("media.ratio") }, RATIOS.map(([l, v]) => h("option", { value: String(v), text: l === "free" ? t("media.noCrop") : l })));
    const zoom = h("input", { type: "range", min: "1", max: "3", step: "0.01", value: "1", "aria-label": t("media.zoom") });
    const quality = h("input", { type: "range", min: "0.5", max: "0.95", step: "0.01", value: "0.82", "aria-label": t("media.quality") });
    const sizeInfo = h("p", { class: "help" });
    let offX = 0.5, offY = 0.5;
    const area = () => {
      const r = Number(ratioSel.value), z = Number(zoom.value);
      let w = img.naturalWidth, hh = img.naturalHeight;
      if (r) { if (w / hh > r) w = hh * r; else hh = w / r; }
      w /= z; hh /= z;
      return { w, h: hh, x: (img.naturalWidth - w) * offX, y: (img.naturalHeight - hh) * offY };
    };
    const draw = () => {
      const a = area();
      const scale = Math.min(1, 520 / a.w, 360 / a.h);
      canvas.width = Math.round(a.w * scale); canvas.height = Math.round(a.h * scale);
      canvas.getContext("2d").drawImage(img, a.x, a.y, a.w, a.h, 0, 0, canvas.width, canvas.height);
      const s = Math.min(1, MAX / Math.max(a.w, a.h));
      sizeInfo.textContent = `${Math.round(a.w * s)} × ${Math.round(a.h * s)} px`;
    };
    // Drag the picture to choose what stays inside the crop
    let drag = null;
    canvas.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, ox: offX, oy: offY }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", e => {
      if (!drag) return;
      const a = area();
      const sx = (img.naturalWidth - a.w) || 1, sy = (img.naturalHeight - a.h) || 1;
      const k = a.w / canvas.width;
      offX = Math.min(1, Math.max(0, drag.ox - ((e.clientX - drag.x) * k) / sx));
      offY = Math.min(1, Math.max(0, drag.oy - ((e.clientY - drag.y) * k) / sy));
      draw();
    });
    canvas.addEventListener("pointerup", () => { drag = null; });
    [ratioSel, zoom].forEach(el => el.addEventListener("input", draw));
    draw();
    const ok = await dialog({ t, title: t("media.crop"), wide: true, body: h("div", { class: "crop" }, canvas,
      h("div", { class: "crop-tools" },
        h("label", {}, t("media.ratio"), ratioSel), h("label", {}, t("media.zoom"), zoom), h("label", {}, t("media.quality"), quality),
        h("p", { class: "help", text: t("media.dragHelp") }), sizeInfo)),
    buttons: [{ label: t("cancel"), value: false }, { label: t("media.useThis"), value: true, primary: true }] });
    if (!ok) return null;
    const a = area();
    const s = Math.min(1, MAX / Math.max(a.w, a.h));
    const out = h("canvas", { width: Math.round(a.w * s), height: Math.round(a.h * s) });
    const ctx = out.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, a.x, a.y, a.w, a.h, 0, 0, out.width, out.height);
    const blob = await new Promise(r => out.toBlob(r, "image/webp", Number(quality.value)));
    if (!blob || blob.type !== "image/webp") {
      const jpg = await new Promise(r => out.toBlob(r, "image/jpeg", Number(quality.value)));
      return { bytes: new Uint8Array(await jpg.arrayBuffer()), ext: "jpg", type: "image/jpeg" };
    }
    return { bytes: new Uint8Array(await blob.arrayBuffer()), ext: "webp", type: "image/webp" };
  }

  async function upload(file, { replacing } = {}) {
    if (!/^image\//.test(file.type)) { toast(t("media.notImage"), "error"); return null; }
    const prepared = await prepare(file);
    if (!prepared) return null;
    if (replacing) {
      // Same address = every page keeps using it. A different format needs a new name.
      const ext = replacing.split(".").pop().toLowerCase();
      const same = ext === prepared.ext || (ext === "jpeg" && prepared.ext === "jpg");
      if (same) { store.addImage(replacing, prepared.bytes, prepared.type); return replacing; }
      const to = replacing.replace(/\.\w+$/, `.${prepared.ext}`);
      store.addImage(to, prepared.bytes, prepared.type);
      await moveRefs(replacing, to);
      store.deleteImage(replacing);
      return to;
    }
    const folderSel = h("select", { "aria-label": t("media.folder") }, folders().map(f => h("option", { value: f, text: `${f}/` })));
    const name = h("input", { type: "text", dir: "ltr", value: slugify(file.name), "aria-label": t("media.fileName") });
    const alt = { en: h("input", { type: "text", "aria-label": "Alt (EN)" }), ar: h("input", { type: "text", dir: "rtl", "aria-label": "Alt (AR)" }) };
    const decorative = h("input", { type: "checkbox" });
    const ok = await dialog({ t, title: t("media.details"), body: h("div", { class: "stack" },
      h("label", {}, t("media.folder"), folderSel),
      h("label", {}, t("media.fileName"), h("div", { class: "row" }, name, h("span", { text: `.${prepared.ext}` }))),
      h("p", { class: "help", text: t("media.nameHelp") }),
      h("label", {}, `${t("field.alt")} (EN)`, alt.en), h("label", {}, `${t("field.alt")} (ع)`, alt.ar),
      h("label", { class: "switch" }, decorative, h("span", { text: t("media.decorative") }))),
    buttons: [{ label: t("cancel"), value: false }, { label: t("media.add"), value: true, primary: true }] });
    if (!ok) return null;
    let base = `${folderSel.value}/${slugify(name.value)}`, path = `${base}.${prepared.ext}`;
    for (let n = 2; store.exists(path); n++) path = `${base}-${n}.${prepared.ext}`;
    store.addImage(path, prepared.bytes, prepared.type);
    const info = ensureInfo(path);
    if (decorative.checked) info.alt = { en: "", ar: "" };
    else if (alt.en.value || alt.ar.value) info.alt = { en: alt.en.value, ar: alt.ar.value };
    store.touch("media.json", { group: false });
    return path;
  }

  async function moveRefs(from, to) {
    const changed = await store.renameImage(from, to);
    const m = infoOf(from);
    if (m) { m.file = to; store.touch("media.json", { group: false }); }
    return changed;
  }

  // ---------- Library ----------
  function thumb(path, cls = "thumb") {
    const img = h("img", { class: cls, alt: "", loading: "lazy", decoding: "async" });
    store.imageUrl(path).then(u => { img.src = u; }).catch(() => {});
    return img;
  }

  function library(host, { pick = null, current = "" } = {}) {
    const search = h("input", { type: "search", placeholder: t("media.search"), "aria-label": t("media.search") });
    const folderSel = h("select", { "aria-label": t("media.folder") }, h("option", { value: "", text: t("media.allFolders") }), folders().map(f => h("option", { value: f, text: `${f}/` })));
    const fileInput = h("input", { type: "file", accept: "image/*", multiple: !pick, hidden: true });
    const grid = h("div", { class: "media-grid", role: "list" });
    const side = h("aside", { class: "media-side" });
    const drop = h("div", { class: "media-drop", text: t("media.drop") });

    const matches = p => {
      const q = search.value.trim().toLowerCase();
      if (folderSel.value && !p.startsWith(`${folderSel.value}/`)) return false;
      if (!q) return true;
      const m = infoOf(p) || {};
      return [p, m.title && m.title.en, m.title && m.title.ar, ...(m.tags || []), m.alt && m.alt.en, m.alt && m.alt.ar].filter(Boolean).join(" ").toLowerCase().includes(q);
    };
    function draw() {
      grid.replaceChildren(...store.images().filter(matches).map(p => {
        const card = h("button", { type: "button", class: `media-card${p === current ? " selected" : ""}`, role: "listitem", title: p, onclick: () => { if (pick) pick(p); else details(p); } },
          thumb(p), h("span", { class: "media-name", text: p.replace(/^images\//, "") }),
          store.state.binaries.has(p) ? h("span", { class: "badge", text: t("media.unsaved") }) : null);
        return card;
      }));
      if (!grid.childElementCount) grid.append(h("p", { class: "empty", text: t("media.empty") }));
    }
    async function addFiles(files) {
      for (const f of files) {
        const p = await upload(f);
        if (p && pick) { pick(p); return; }
      }
      draw();
    }
    fileInput.addEventListener("change", () => addFiles([...fileInput.files]));
    [search, folderSel].forEach(el => el.addEventListener("input", draw));
    host.addEventListener("dragover", e => { e.preventDefault(); drop.classList.add("over"); });
    host.addEventListener("dragleave", () => drop.classList.remove("over"));
    host.addEventListener("drop", e => { e.preventDefault(); drop.classList.remove("over"); addFiles([...e.dataTransfer.files]); });

    function details(path) {
      // Details are added to media.json only once something is typed
      const m = infoOf(path) || { file: path };
      const refs = findRefs(Object.fromEntries(Object.entries(store.files).filter(([f]) => f !== "media.json")), path);
      const save = () => { if (!lib().media.includes(m)) lib().media.push(m); store.touch("media.json"); };
      const txt = (key, label) => {
        const box = h("div", { class: "bilingual" });
        ["en", "ar"].forEach(l => {
          const input = h("input", { type: "text", dir: l === "ar" ? "rtl" : "ltr", value: (m[key] && m[key][l]) || "", "aria-label": `${label} (${l})` });
          input.addEventListener("input", () => { m[key] = { en: "", ar: "", ...(m[key] || {}), [l]: input.value }; save(); });
          box.append(h("label", { class: "lang-field" }, h("span", { class: "lang-tag", text: l === "en" ? "EN" : "ع" }), input));
        });
        return h("div", { class: "field" }, h("span", { class: "field-label", text: label }), box);
      };
      const tags = h("input", { type: "text", value: (m.tags || []).join(", "), "aria-label": t("field.tags") });
      tags.addEventListener("input", () => { const l = tags.value.split(",").map(s => s.trim()).filter(Boolean); if (l.length) m.tags = l; else delete m.tags; save(); });
      const desc = h("textarea", { rows: 2, "aria-label": t("field.description") });
      desc.value = m.description || "";
      desc.addEventListener("input", () => { if (desc.value) m.description = desc.value; else delete m.description; save(); });
      const replaceInput = h("input", { type: "file", accept: "image/*", hidden: true });
      replaceInput.addEventListener("change", async () => { const f = replaceInput.files[0]; if (!f) return; const p = await upload(f, { replacing: path }); if (p) { toast(t("media.replaced")); draw(); details(p); } });
      side.replaceChildren(
        h("div", { class: "media-preview" }, thumb(path, "big")),
        h("p", {}, h("code", { text: path })),
        h("div", { class: "row wrap" },
          h("button", { type: "button", class: "btn btn-sm", text: t("media.rename"), onclick: async () => {
            const input = h("input", { type: "text", dir: "ltr", value: path.replace(/\.\w+$/, ""), "aria-label": t("media.fileName") });
            const to = await dialog({ t, title: t("media.rename"), body: h("div", { class: "stack" }, input, h("p", { class: "help", text: t("media.renameHelp") })), buttons: [{ label: t("cancel"), value: null }, { label: t("media.rename"), primary: true, value: () => input.value }] });
            if (!to) return;
            const clean = `${to.split("/").map((s, i, a) => (i < a.length - 1 ? s : slugify(s))).join("/").replace(/^\/+/, "")}.${path.split(".").pop()}`;
            if (!clean.startsWith("images/")) { toast(t("media.mustBeImages"), "error"); return; }
            if (clean === path) return;
            if (store.exists(clean)) { toast(t("media.exists"), "error"); return; }
            const changed = await moveRefs(path, clean);
            toast(t("media.renamed", { n: changed.length }));
            draw(); details(clean);
          } }),
          h("button", { type: "button", class: "btn btn-sm", text: t("media.replace"), onclick: () => replaceInput.click() }), replaceInput,
          h("button", { type: "button", class: "btn btn-sm btn-danger", text: t("media.delete"), disabled: refs.length > 0, title: refs.length ? t("media.inUse") : "", onclick: async () => {
            if (!(await confirmBox(t, t("media.delete"), t("media.deleteConfirm", { path }), t("media.delete"), true))) return;
            store.deleteImage(path);
            const all = lib().media;
            const i = all.findIndex(x => x.file === path);
            if (i >= 0) { all.splice(i, 1); store.touch("media.json", { group: false }); }
            side.replaceChildren(h("p", { class: "help", text: t("media.pickOne") }));
            draw();
          } })),
        txt("title", t("field.title")), txt("alt", t("field.alt")),
        h("p", { class: "help", text: t("media.altHelp") }),
        txt("caption", t("field.caption")),
        h("div", { class: "field" }, h("span", { class: "field-label", text: t("field.tags") }), h("p", { class: "help", text: t("seo.commaHelp") }), tags),
        h("div", { class: "field" }, h("span", { class: "field-label", text: t("field.description") }), h("p", { class: "help", text: t("media.descHelp") }), desc),
        h("div", { class: "field" }, h("span", { class: "field-label", text: t("media.usedOn") }),
          refs.length ? h("ul", { class: "refs" }, refs.map(r => h("li", {}, h("a", { href: `#/edit/${r.file}`, text: r.file }), h("small", { text: ` ${r.pointer}` })))) : h("p", { class: "help", text: t("media.unused") })));
    }

    host.replaceChildren(
      h("div", { class: "media-toolbar" }, search, folderSel, h("button", { type: "button", class: "btn btn-primary", text: t("media.upload"), onclick: () => fileInput.click() }), fileInput),
      drop,
      h("div", { class: `media-layout${pick ? " picking" : ""}` }, grid, pick ? null : side));
    if (!pick) side.append(h("p", { class: "help", text: t("media.pickOne") }));
    draw();
  }

  // Modal picker for image fields; resolves with a path or null
  function picker(current) {
    return new Promise(resolve => {
      const body = h("div", { class: "picker" });
      let done = false;
      const p = dialog({ t, title: t("media.choose"), wide: true, body, buttons: [{ label: t("cancel"), value: null }] });
      library(body, { current, pick: path => { done = true; const d = body.closest("dialog"); d.close(); d.remove(); resolve(path); } });
      p.then(v => { if (!done) resolve(v); });
    });
  }

  return { library, picker, infoOf };
}
