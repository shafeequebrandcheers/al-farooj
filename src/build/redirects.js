/* =========================================================
   REDIRECTS - checks the list and finds loops / dead ends
   ========================================================= */
const { ContentError } = require("./load.js");

const fail = message => { throw new ContentError([`redirects.json: ${message}`]); };
const isHttp = v => /^https?:\/\//i.test(v || "");

module.exports = function prepareRedirects(list, allPaths, { warn, fileExists }) {
  const norm = p => { let v = p; try { v = decodeURI(p); } catch (e) { /* keep */ } return `/${v.replace(/^\/+|\/+$/g, "")}${/\.\w+$/.test(v) || v === "/" ? "" : "/"}`; };
  const map = new Map();
  list.forEach(r => {
    const type = r.type || 301;
    if (![301, 302].includes(type)) fail(`Redirect type must be 301 or 302 (found ${r.type})`);
    if (!/^\/[^\s"'<>?#\\]*$/.test(r.from || "") || r.from.includes("..")) fail(`Redirect "from" must be a path like /en/old-page/ (found "${r.from}")`);
    if (!isHttp(r.to) && !/^\/[^\s"'<>\\]*$/.test(r.to || "")) fail(`Redirect "to" must be a path like /en/menu/ or a full https:// address (found "${r.to}")`);
    const from = norm(r.from), to = isHttp(r.to) ? r.to : norm(r.to);
    if (from === "/" || allPaths.has(from.slice(1))) fail(`Redirect from ${from}: a page already exists at this address`);
    if (map.has(from)) fail(`Two redirects start from ${from}`);
    map.set(from, { from, to, type });
  });
  map.forEach(r => {
    const seen = new Set([r.from]);
    for (let next = r.to; map.has(next); next = map.get(next).to) {
      if (seen.has(next)) fail(`Redirect loop: ${[...seen, next].join(" → ")}`);
      seen.add(next);
      warn(`Redirect chain from ${r.from}: point it straight to the final page.`);
    }
    if (!isHttp(r.to) && !map.has(r.to) && r.to !== "/" && !allPaths.has(r.to.slice(1)) && !fileExists(r.to)) fail(`Redirect to ${r.to}: no page exists at this address`);
  });
  return [...map.values()];
};
