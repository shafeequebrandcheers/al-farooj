/* =========================================================
   FORMAT - writes JSON in the same layout as the content files,
   so a save changes only the lines that really changed.
   Short groups stay on one line: { "en": "Fries", "ar": "بطاطس" }
   ========================================================= */
const WIDTH = 135;
const primitive = v => !v || typeof v !== "object";
const flat = v => primitive(v) || (!Array.isArray(v) && Object.values(v).every(primitive));
// Lists of plain values or of small { en, ar } groups, and groups of plain values
const canInline = v => (Array.isArray(v) ? v.every(flat) : Object.values(v).every(x => primitive(x) || (Array.isArray(x) && x.every(primitive))));

function inline(value) {
  if (Array.isArray(value)) return value.length ? `[ ${value.map(inline).join(", ")} ]` : "[]";
  if (value && typeof value === "object") {
    const keys = Object.keys(value);
    return keys.length ? `{ ${keys.map(k => `${JSON.stringify(k)}: ${inline(value[k])}`).join(", ")} }` : "{}";
  }
  return JSON.stringify(value);
}

function format(value, indent = "", prefix = 0) {
  if (!value || typeof value !== "object") return JSON.stringify(value);
  const one = inline(value);
  if (prefix + indent.length > 0 && canInline(value) && indent.length + prefix + one.length <= WIDTH) return one;
  const inner = `${indent}  `;
  if (Array.isArray(value)) return `[\n${value.map(v => inner + format(v, inner)).join(",\n")}\n${indent}]`;
  return `{\n${Object.keys(value).map(k => { const key = `${JSON.stringify(k)}: `; return inner + key + format(value[k], inner, key.length); }).join(",\n")}\n${indent}}`;
}

export const formatJson = value => `${format(value)}\n`;
