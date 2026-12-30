/* =========================================================
   VALIDATE - checks content/*.json before anything is built
   1. each file against its schema (schemas/*.schema.json)
   2. things a schema cannot see: images, references, dates
   ========================================================= */
const fs = require("fs");
const path = require("path");

const REQUIRED = ["site", "seo", "tracking", "redirects", "home", "menu", "offers", "branches", "gallery", "reviews",
  ...["menu", "offers", "about", "catering", "branches", "blog", "contact", "faq", "privacy"].map(p => `pages/${p}`), "i18n/en", "i18n/ar"].map(f => `${f}.json`);
const schemaFor = file => (/^(blog|landing)\//.test(file) ? "article" : /^pages\//.test(file) ? "page" : /^i18n\//.test(file) ? "i18n" : file.replace(/\.json$/, ""));

// "/categories/0/items/2/price" -> categories > "4 Piece Broast" > price
function readablePath(data, pointer) {
  let node = data;
  return pointer.split("/").slice(1).map(raw => {
    const key = raw.replace(/~1/g, "/").replace(/~0/g, "~");
    const isIndex = Array.isArray(node);
    node = node == null ? node : node[key];
    if (!isIndex) return key;
    const name = node && typeof node === "object" && (node.name || node.title || node.label || node.q || node.text);
    const label = node && (node.id || node.slug || (name && (name.en || name)));
    return typeof label === "string" ? `"${label.slice(0, 50)}"` : `no. ${Number(key) + 1}`;
  }).join(" > ");
}

function closest(word, options) {
  const distance = (a, b) => {
    let row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
    return row[b.length];
  };
  const best = options.map(o => [distance(word.toLowerCase(), o.toLowerCase()), o]).sort((a, b) => a[0] - b[0])[0];
  return best && best[0] <= Math.max(2, word.length / 3) ? ` Did you mean "${best[1]}"?` : "";
}

const LANG_NAMES = { en: "English", ar: "Arabic" };
const TYPES = { string: "text in quotes", number: "a number without quotes", integer: "a whole number without quotes", boolean: "true or false (no quotes)", array: "a list [ ... ]", object: "a group { ... }", null: "null" };
function explain(e) {
  switch (e.keyword) {
    case "required": return LANG_NAMES[e.params.missingProperty] ? `the ${LANG_NAMES[e.params.missingProperty]} text ("${e.params.missingProperty}") is missing.` : `"${e.params.missingProperty}" is missing.`;
    case "additionalProperties": return `"${e.params.additionalProperty}" is not a known field.${closest(e.params.additionalProperty, Object.keys(e.parentSchema.properties || {}))}`;
    case "type": return `must be ${[].concat(e.params.type).map(t => TYPES[t]).join(" or ")}.`;
    case "enum": return `must be one of: ${e.params.allowedValues.map(v => JSON.stringify(v)).join(", ")}.`;
    case "pattern": return `"${e.data}" is not in the right format. ${e.parentSchema.description || ""}`.trim();
    case "exclusiveMinimum": return `must be more than ${e.params.limit}.`;
    case "minimum": case "maximum": return `must be ${e.keyword === "minimum" ? "at least" : "at most"} ${e.params.limit}.`;
    case "minLength": return "must not be empty.";
    case "minItems": return "needs at least one entry.";
    case "anyOf": return e.parentSchema.description || "is not valid.";
    default: return `${e.message}.`;
  }
}

// Readable messages from validator errors (the admin panel uses this too)
function formatErrors(file, data, errors) {
  const anyOfPaths = errors.filter(e => e.keyword === "anyOf").map(e => e.schemaPath);
  return errors.filter(e => e.keyword !== "if" && !anyOfPaths.some(p => e.schemaPath.startsWith(`${p}/`)))
    .map(e => { const where = readablePath(data, e.instancePath); return `${file}: ${where ? `${where}: ` : ""}${explain(e)}`; });
}

function schemaProblems(files, schemaDir) {
  const Ajv = require("ajv");
  const ajv = new Ajv({ allErrors: true, verbose: true, strict: false });
  fs.readdirSync(schemaDir).filter(f => f.endsWith(".schema.json")).forEach(f => ajv.addSchema(JSON.parse(fs.readFileSync(path.join(schemaDir, f), "utf8")), f));
  const problems = REQUIRED.filter(f => !files[f]).map(f => `${f}: the file is missing.`);
  Object.entries(files).forEach(([file, data]) => {
    const check = ajv.getSchema(`${schemaFor(file)}.schema.json`);
    if (!check) { problems.push(`${file}: unknown file. Check its name and folder.`); return; }
    if (!check(data)) problems.push(...formatErrors(file, data, check.errors));
  });
  return [...new Set(problems)];
}

const realDate = d => { const x = new Date(`${d}T00:00:00Z`); return !Number.isNaN(x.getTime()) && x.toISOString().slice(0, 10) === d; };

// exists("images/x.webp") tells whether a file is in the project
function contentProblems(files, exists) {
  const problems = [];
  const walk = (node, visit, at = "") => {
    if (node && typeof node === "object") Object.entries(node).forEach(([k, v]) => { visit(k, v, `${at}/${k.replace(/~/g, "~0").replace(/\//g, "~1")}`); walk(v, visit, `${at}/${k.replace(/~/g, "~0").replace(/\//g, "~1")}`); });
  };
  const categories = files["menu.json"].categories;
  const items = categories.flatMap(c => c.items);
  const ids = new Set();
  items.forEach(i => { if (ids.has(i.id)) problems.push(`menu.json: the id "${i.id}" is used by two items.`); ids.add(i.id); });
  const branchSlugs = files["branches.json"].branches.map(b => b.slug);
  items.forEach(i => (i.branches || []).forEach(b => { if (!branchSlugs.includes(b)) problems.push(`menu.json: "${i.id}": there is no branch "${b}" in branches.json.${closest(b, branchSlugs)}`); }));
  const checkItem = (file, id) => { if (!ids.has(id)) problems.push(`${file}: there is no menu item with id "${id}".${closest(id, [...ids])}`); };
  files["home.json"].signature.forEach(s => checkItem("home.json", s.item));

  Object.entries(files).forEach(([file, data]) => {
    if (file === "seo.json" || !file.startsWith("i18n/")) walk(data, (key, value, at) => {
      const where = () => `${file}: ${readablePath(data, at)}`;
      if (typeof value === "string" && /^(images|videos)\//.test(value) && !exists(value)) problems.push(`${where()}: the file "${value}" does not exist.`);
      if (["date", "updated", "startDate", "endDate"].includes(key) && typeof value === "string" && value && !realDate(value)) problems.push(`${where()}: "${value}" is not a real date.`);
      if (key === "blocks" && Array.isArray(value)) value.filter(b => b.type === "menu").forEach(b => (b.items || []).forEach(id => checkItem(file, id)));
    });
  });
  files["offers.json"].offers.forEach(o => { if (o.startDate && o.endDate && o.startDate > o.endDate) problems.push(`offers.json: "${o.title.en || o.title}": endDate is before startDate.`); });
  const en = Object.keys(files["i18n/en.json"].texts), ar = Object.keys(files["i18n/ar.json"].texts);
  en.filter(k => !ar.includes(k)).forEach(k => problems.push(`i18n/ar.json: the text "${k}" is missing.`));
  ar.filter(k => !en.includes(k)).forEach(k => problems.push(`i18n/en.json: the text "${k}" is missing.`));
  return problems;
}

module.exports = function validate(files, root) {
  const problems = schemaProblems(files, path.join(root, "schemas"));
  return problems.length ? problems : contentProblems(files, file => fs.existsSync(path.join(root, file)));
};
Object.assign(module.exports, { REQUIRED, schemaFor, formatErrors, readablePath, explain, contentProblems });
