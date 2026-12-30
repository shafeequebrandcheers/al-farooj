/* =========================================================
   SCHEMA - checks content against schemas/*.schema.json in the
   browser, and helps the forms read the schemas.
   Supports the JSON Schema keywords these schemas use. Errors
   have the same shape as Ajv's, so the build's messages
   (validate.js formatErrors) are reused word for word.
   GitHub Actions still runs the full check (Ajv) on every save.
   ========================================================= */
export function createSchemas(schemas) {
  // schemas: { "common.schema.json": {...}, ... }
  function resolveRef(ref, from) {
    const [file, pointer = ""] = ref.split("#");
    const doc = schemas[file || from];
    if (!doc) throw new Error(`Unknown schema ${ref}`);
    const node = pointer.split("/").filter(Boolean).reduce((n, k) => (n ? n[k.replace(/~1/g, "/").replace(/~0/g, "~")] : n), doc);
    if (!node) throw new Error(`Unknown schema ${ref}`);
    return { node, file: file || from };
  }

  const typeOf = v => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);
  const isType = (v, t) => (t === "integer" ? Number.isInteger(v) : t === "number" ? typeof v === "number" && Number.isFinite(v) : typeOf(v) === t);
  const esc = k => String(k).replace(/~/g, "~0").replace(/\//g, "~1");
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function check(schema, data, at, sp, file, errors) {
    if (schema === true || !schema || typeof schema !== "object") return;
    const err = (keyword, params, message) => errors.push({ keyword, instancePath: at, schemaPath: `${sp}/${keyword}`, params, message, parentSchema: schema, data });
    if (schema.$ref) {
      const r = resolveRef(schema.$ref, file);
      check(r.node, data, at, `${sp}/$ref`, r.file, errors);
    }
    if (schema.type) {
      const types = [].concat(schema.type);
      if (!types.some(t => isType(data, t))) { err("type", { type: schema.type }, `must be ${types.join(",")}`); return; }
    }
    if (schema.enum && !schema.enum.some(v => equal(v, data))) err("enum", { allowedValues: schema.enum }, "must be equal to one of the allowed values");
    if ("const" in schema && !equal(schema.const, data)) err("const", { allowedValue: schema.const }, "must be equal to constant");
    if (typeof data === "string") {
      if (schema.pattern && !new RegExp(schema.pattern, "u").test(data)) err("pattern", { pattern: schema.pattern }, `must match pattern "${schema.pattern}"`);
      if (schema.minLength !== undefined && [...data].length < schema.minLength) err("minLength", { limit: schema.minLength }, "must NOT have fewer characters");
      if (schema.maxLength !== undefined && [...data].length > schema.maxLength) err("maxLength", { limit: schema.maxLength }, "must NOT have more characters");
    }
    if (typeof data === "number") {
      if (schema.minimum !== undefined && data < schema.minimum) err("minimum", { limit: schema.minimum }, `must be >= ${schema.minimum}`);
      if (schema.maximum !== undefined && data > schema.maximum) err("maximum", { limit: schema.maximum }, `must be <= ${schema.maximum}`);
      if (schema.exclusiveMinimum !== undefined && data <= schema.exclusiveMinimum) err("exclusiveMinimum", { limit: schema.exclusiveMinimum }, `must be > ${schema.exclusiveMinimum}`);
    }
    if (Array.isArray(data)) {
      if (schema.minItems !== undefined && data.length < schema.minItems) err("minItems", { limit: schema.minItems }, "must NOT have fewer items");
      if (schema.items && typeof schema.items === "object" && !Array.isArray(schema.items)) data.forEach((v, i) => check(schema.items, v, `${at}/${i}`, `${sp}/items`, file, errors));
    }
    if (typeOf(data) === "object") {
      (schema.required || []).forEach(k => { if (!(k in data)) err("required", { missingProperty: k }, `must have required property '${k}'`); });
      const props = schema.properties || {};
      Object.keys(data).forEach(k => {
        if (props[k]) check(props[k], data[k], `${at}/${esc(k)}`, `${sp}/properties/${esc(k)}`, file, errors);
        else if (schema.additionalProperties === false) errors.push({ keyword: "additionalProperties", instancePath: at, schemaPath: `${sp}/additionalProperties`, params: { additionalProperty: k }, message: "must NOT have additional properties", parentSchema: schema, data });
        else if (schema.additionalProperties && typeof schema.additionalProperties === "object") check(schema.additionalProperties, data[k], `${at}/${esc(k)}`, `${sp}/additionalProperties`, file, errors);
      });
    }
    (schema.allOf || []).forEach((s, i) => check(s, data, at, `${sp}/allOf/${i}`, file, errors));
    if (schema.anyOf) {
      const tries = schema.anyOf.map((s, i) => { const e = []; check(s, data, at, `${sp}/anyOf/${i}`, file, e); return e; });
      if (!tries.some(e => !e.length)) { tries.forEach(e => errors.push(...e)); err("anyOf", {}, "must match a schema in anyOf"); }
    }
    if (schema.if) {
      const e = [];
      check(schema.if, data, at, `${sp}/if`, file, e);
      const branch = e.length ? schema.else : schema.then;
      if (branch !== undefined) {
        const before = errors.length;
        check(branch, data, at, `${sp}/${e.length ? "else" : "then"}`, file, errors);
        if (errors.length > before) err("if", { failingKeyword: e.length ? "else" : "then" }, "must match schema");
      }
    }
  }

  return {
    // Errors for one content file (Ajv-shaped), [] when valid
    validate(schemaFile, data) {
      const errors = [];
      check({ $ref: `${schemaFile}#` }, data, "", "#", schemaFile, errors);
      return errors;
    },

    // A usable view of a schema node for the forms: follows $ref and
    // merges allOf, keeping the outer description / x-rich.
    view(node, file = "common.schema.json") {
      let s = node || {}, f = file;
      const extra = {};
      for (let guard = 0; guard < 10; guard++) {
        ["description", "title", "x-rich"].forEach(k => { if (s[k] !== undefined && extra[k] === undefined) extra[k] = s[k]; });
        if (s.$ref) { const r = resolveRef(s.$ref, f); s = r.node; f = r.file; continue; }
        if (s.allOf && s.allOf.length === 1 && Object.keys(s).every(k => ["allOf", "description", "title", "x-rich"].includes(k))) { s = s.allOf[0]; continue; }
        break;
      }
      // The outer (more specific) description wins
      return { schema: { ...s, ...extra }, file: f };
    },

    // Schema of a block, chosen by its "type" (the if/then list in common.schema.json)
    blockTypes() {
      const block = schemas["common.schema.json"].definitions.block;
      return block.allOf.map(x => ({ type: x.if.properties.type.const, schema: x.then }));
    },
    resolveRef
  };
}

// Which kind of field a schema node is, for the form builder
export function kindOf(view) {
  const s = view.schema;
  const types = [].concat(s.type || (s.properties ? "object" : s.items ? "array" : "any"));
  const bilingual = types.includes("object") && types.includes("string") && s.properties && s.properties.en && s.properties.ar;
  if (bilingual) return s.pattern ? "slug" : "text";
  if (s.pattern && /\^images\//.test(s.pattern)) return "image";
  if (s.enum) return "enum";
  if (types.length === 1) return types[0] === "integer" ? "number" : types[0];
  if (types.includes("object") || types.includes("array")) return "json";
  return types[0] === "any" ? "json" : types[0];
}
