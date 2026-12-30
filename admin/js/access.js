/* =========================================================
   ACCESS - who may change which files (rules in admin/access.json)
   admin: everything. seo (SEO analyst): content, images and
   videos, except admin-only files and fields. Used by the admin
   panel (to hide what a user may not change) and by GitHub
   Actions (scripts/check-access.mjs), which enforces it.
   ========================================================= */
const globRe = glob => new RegExp(`^${glob.split("**").map(part => part.split("*").map(s => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*")).join(".*")}$`);
export const matches = (path, globs) => (globs || []).some(g => globRe(g).test(path));

export function roleOf(login, rules) {
  const has = list => (list || []).some(x => x.toLowerCase() === String(login || "").toLowerCase());
  return has(rules.admins) ? "admin" : has(rules.bots) ? "bot" : has(rules.seo) ? "seo" : null;
}

const parse = text => { try { return text == null ? {} : JSON.parse(text); } catch (e) { return null; } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// May this role change this file (and, for split files, this top-level field)?
export function canChange(role, path, field, rules) {
  if (role === "admin" || role === "bot") return true;
  if (role !== "seo" || !matches(path, rules.editable) || matches(path, rules.adminOnlyFiles)) return false;
  return !(field && ((rules.adminOnlyFields || {})[path] || []).includes(field));
}

// changes: [{ path, before, after, main }] with file texts (null = no file).
// main (optional, drafts branch only): the file on main. A change that only
// makes a file equal to main again (bringing drafts up to date) is allowed.
// Returns [{ path, fields? }] for every change the role may not make.
export function violations(role, changes, rules) {
  if (role === "admin" || role === "bot") return [];
  const bad = [];
  changes.forEach(({ path, before, after, main }) => {
    if (before === after) return;
    if (main !== undefined && after === main) return;
    const fields = (rules.adminOnlyFields || {})[path];
    if (role === "seo" && fields && matches(path, rules.editable) && !matches(path, rules.adminOnlyFiles)) {
      const [b, a, m] = [parse(before), parse(after), main === undefined ? undefined : parse(main)];
      if (!b || !a) { bad.push({ path }); return; }
      const changed = fields.filter(f => !same(b[f], a[f]) && !(m && same(a[f], m[f])));
      if (changed.length) bad.push({ path, fields: changed });
      return;
    }
    if (!canChange(role, path, null, rules)) bad.push({ path });
  });
  return bad;
}
