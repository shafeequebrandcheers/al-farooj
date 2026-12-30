/* =========================================================
   REFS - finding and replacing photo paths in the content
   Used when a photo is renamed or deleted in the media library.
   ========================================================= */

// Every place a value equal to `path` appears: [{ file, pointer }]
export function findRefs(files, path) {
  const found = [];
  const walk = (node, file, at) => {
    if (typeof node === "string") { if (node === path) found.push({ file, pointer: at }); return; }
    if (node && typeof node === "object") Object.entries(node).forEach(([k, v]) => walk(v, file, `${at}/${k}`));
  };
  Object.entries(files).forEach(([file, data]) => walk(data, file, ""));
  return found;
}

// Replaces every value equal to `from` with `to` (in place). Returns the files changed.
export function replaceRefs(files, from, to) {
  const changed = new Set();
  const walk = (node, file) => {
    if (!node || typeof node !== "object") return;
    Object.keys(node).forEach(k => {
      if (node[k] === from) { node[k] = to; changed.add(file); }
      else walk(node[k], file);
    });
  };
  Object.entries(files).forEach(([file, data]) => walk(data, file));
  return [...changed];
}

// "Broasted Chicken (1).JPG" -> "broasted-chicken-1"
export const slugify = text => String(text || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/\.[a-z0-9]+$/, "").replace(/[^\p{Ll}\p{Lo}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "photo";
