/* =========================================================
   STORE - the content being edited, and saving it to GitHub
   - loads content/, schemas/ and the photo list from the
     drafts branch (created from main when missing)
   - tracks changes, with undo / redo
   - checks everything with the build's own code (window.SiteCore)
   - Save draft  = one commit on drafts (free preview deploy)
   - Publish     = merge drafts into main (one production deploy)
   ========================================================= */
import { formatJson } from "./format.js";
import { createSchemas } from "./schema.js";
import { violations } from "./access.js";
import { replaceRefs } from "./refs.js";

const CONTENT = "content/";
const isContentJson = p => p.startsWith(CONTENT) && p.endsWith(".json");
const semantic = text => { try { return JSON.stringify(JSON.parse(text)); } catch (e) { return text; } };

export class ConflictError extends Error {
  constructor(paths) { super("conflict"); this.paths = paths; }
}

export function createStore({ gh, settings, user, onChange = () => {} }) {
  const core = window.SiteCore;
  const main = settings.mainBranch || "main";
  const drafts = settings.draftsBranch || "drafts";
  const state = {
    head: null, tree: new Map(), files: {}, original: {}, shas: {}, schemas: {}, rules: null,
    binaries: new Map(), deleted: new Set(), history: [], future: [], snap: {}, timers: {}, version: 0, syncNote: ""
  };
  let schemaTools = null;
  let pageCache = { version: -1 };
  const emit = what => { state.version++; onChange(what); };

  // ---------- Loading ----------
  async function readTree(commitSha) {
    const commit = await gh.commit(commitSha);
    const tree = await gh.tree(commit.tree.sha);
    state.tree = new Map(tree.tree.filter(e => e.type === "blob").map(e => [e.path, { sha: e.sha, size: e.size }]));
    return commit.tree.sha;
  }

  async function load() {
    const mainSha = await gh.headOf(main);
    if (!mainSha) throw new Error(`The branch "${main}" does not exist.`);
    let draftsSha = await gh.headOf(drafts);
    state.syncNote = "";
    if (!draftsSha) { await gh.createBranch(drafts, mainSha); draftsSha = mainSha; }
    else if (draftsSha !== mainSha) {
      // Bring drafts up to date with anything saved straight to main
      const cmp = await gh.compare(drafts, main);
      if (cmp.ahead_by > 0) {
        if (cmp.behind_by === 0) { if (await gh.moveBranch(drafts, mainSha)) draftsSha = mainSha; }
        else {
          const r = await gh.merge(drafts, main, `Admin: bring drafts up to date with ${main}`);
          if (r.status === 409) state.syncNote = "conflict";
          else if (r.sha) draftsSha = r.sha;
        }
      }
    }
    state.head = draftsSha;
    await readTree(draftsSha);
    const wanted = [...state.tree.keys()].filter(p => isContentJson(p) || /^schemas\/.+\.json$/.test(p) || p === "admin/access.json");
    const texts = await Promise.all(wanted.map(p => gh.blobText(state.tree.get(p).sha)));
    state.files = {}; state.original = {}; state.shas = {}; state.schemas = {}; state.snap = {};
    wanted.forEach((p, i) => {
      if (isContentJson(p)) {
        const rel = p.slice(CONTENT.length);
        state.files[rel] = JSON.parse(texts[i]);
        state.original[rel] = texts[i];
        state.shas[rel] = state.tree.get(p).sha;
        state.snap[rel] = JSON.stringify(state.files[rel]);
      } else if (p === "admin/access.json") state.rules = JSON.parse(texts[i]);
      else state.schemas[p.slice("schemas/".length)] = JSON.parse(texts[i]);
    });
    schemaTools = createSchemas(state.schemas);
    state.binaries.clear(); state.deleted.clear(); state.history = []; state.future = [];
    emit("load");
  }

  // ---------- Changes and undo ----------
  function checkpoint(rel) {
    clearTimeout(state.timers[rel]);
    delete state.timers[rel];
    const now = rel in state.files ? JSON.stringify(state.files[rel]) : null;
    if (now === state.snap[rel]) return;
    state.history.push({ rel, before: state.snap[rel] ?? null, after: now });
    if (state.history.length > 200) state.history.shift();
    state.future = [];
    state.snap[rel] = now;
  }
  const flush = () => Object.keys(state.timers).forEach(checkpoint);
  // Call after changing state.files[rel]; quick edits are grouped into one undo step
  function touch(rel, { group = true } = {}) {
    clearTimeout(state.timers[rel]);
    if (group) state.timers[rel] = setTimeout(() => { checkpoint(rel); emit("history"); }, 700);
    else checkpoint(rel);
    emit("change");
  }
  function restore(rel, text) {
    if (text === null) delete state.files[rel]; else state.files[rel] = JSON.parse(text);
    state.snap[rel] = text;
  }
  function undo() { flush(); const e = state.history.pop(); if (!e) return null; restore(e.rel, e.before); state.future.push(e); emit("undo"); return e.rel; }
  function redo() { const e = state.future.pop(); if (!e) return null; restore(e.rel, e.after); state.history.push(e); emit("redo"); return e.rel; }

  const isDirty = rel => !(rel in state.original) || semantic(state.original[rel]) !== JSON.stringify(state.files[rel]);
  const dirtyFiles = () => Object.keys(state.files).filter(isDirty);
  const deletedFiles = () => Object.keys(state.original).filter(rel => !(rel in state.files));
  const hasChanges = () => dirtyFiles().length > 0 || deletedFiles().length > 0 || state.binaries.size > 0 || [...state.deleted].length > 0;

  function discard() {
    Object.keys(state.files).forEach(rel => { if (!(rel in state.original)) delete state.files[rel]; });
    Object.entries(state.original).forEach(([rel, text]) => { state.files[rel] = JSON.parse(text); state.snap[rel] = JSON.stringify(state.files[rel]); });
    state.binaries.forEach(b => URL.revokeObjectURL(b.url));
    state.binaries.clear(); state.deleted.clear(); state.history = []; state.future = [];
    emit("discard");
  }

  // ---------- Files and photos ----------
  const exists = path => (state.binaries.has(path) || state.tree.has(path)) && !state.deleted.has(path);
  const images = () => [...new Set([...state.tree.keys(), ...state.binaries.keys()])].filter(p => /^images\/(?!r\/).+\.(webp|jpe?g|png|svg|avif)$/i.test(p) && exists(p)).sort();

  function createFile(rel, data) { state.files[rel] = data; touch(rel, { group: false }); }
  function deleteFile(rel) { delete state.files[rel]; touch(rel, { group: false }); }

  function addImage(path, bytes, type) {
    const old = state.binaries.get(path);
    if (old) URL.revokeObjectURL(old.url);
    state.binaries.set(path, { bytes, url: URL.createObjectURL(new Blob([bytes], { type: type || "image/webp" })) });
    state.deleted.delete(path);
    emit("media");
  }
  function deleteImage(path) {
    const b = state.binaries.get(path);
    if (b) { URL.revokeObjectURL(b.url); state.binaries.delete(path); }
    if (state.tree.has(path)) state.deleted.add(path);
    emit("media");
  }
  const blobCache = new Map();
  async function imageBytes(path) {
    if (state.binaries.has(path)) return state.binaries.get(path).bytes;
    const entry = state.tree.get(path);
    return entry ? gh.blobBytes(entry.sha) : null;
  }
  // A URL that shows the photo even before it is on the live site
  async function imageUrl(path) {
    if (state.binaries.has(path)) return state.binaries.get(path).url;
    if (blobCache.has(path)) return blobCache.get(path);
    const bytes = await imageBytes(path);
    if (!bytes) return "";
    const url = URL.createObjectURL(new Blob([bytes], { type: /\.svg$/i.test(path) ? "image/svg+xml" : "" }));
    blobCache.set(path, url);
    return url;
  }
  async function renameImage(from, to) {
    const bytes = await imageBytes(from);
    if (!bytes) throw new Error(`${from} not found`);
    addImage(to, bytes);
    deleteImage(from);
    const changed = replaceRefs(state.files, from, to);
    changed.forEach(rel => touch(rel, { group: false }));
    return changed;
  }

  // ---------- Checks (same code as the build) ----------
  function check() {
    const V = core.validate;
    const problems = [];
    V.REQUIRED.filter(f => !state.files[f]).forEach(f => problems.push(`${f}: the file is missing.`));
    Object.entries(state.files).forEach(([rel, data]) => {
      const schemaFile = `${V.schemaFor(rel)}.schema.json`;
      if (!state.schemas[schemaFile]) { problems.push(`${rel}: unknown file. Check its name and folder.`); return; }
      problems.push(...V.formatErrors(rel, data, schemaTools.validate(schemaFile, data)));
    });
    if (problems.length) return [...new Set(problems)];
    problems.push(...V.contentProblems(state.files, exists));
    if (problems.length) return problems;
    try { pages(true); } catch (e) { return e.problems || [e.message]; }
    return [];
  }

  // Pages of the site with their addresses. Each entry carries __id, so a
  // page can be followed when its slug (address) changes.
  function tagged(files) {
    const copy = JSON.parse(JSON.stringify(files));
    Object.entries(copy).forEach(([rel, data]) => {
      if (/^(pages|landing|blog)\//.test(rel) || rel === "home.json") data.__id = rel;
      if (rel === "menu.json") (data.categories || []).forEach((c, i) => { c.__id = `menu.json/categories/${i}`; (c.items || []).forEach(item => { item.__id = `menu:${item.id}`; }); });
      if (rel === "offers.json") (data.offers || []).forEach((o, i) => { o.__id = `offers.json/offers/${i}`; });
      if (rel === "branches.json") (data.branches || []).forEach((b, i) => { b.__id = `branches.json/branches/${i}`; });
    });
    return copy;
  }
  function siteOf(files, strict) {
    const { load: Ld, routes: R, redirects: Rd, helpers } = core;
    const config = Ld.assemble(files);
    const siteUrl = (settings.siteUrl || helpers.pick(config.seo.siteUrl) || "").replace(/\/+$/, "");
    const routes = R(config, siteUrl);
    if (strict) {
      R.checkLinks(files, routes.byKey);
      Rd(config.seo.redirects, routes.allPaths, { warn() {}, fileExists: exists });
    }
    return { config, siteUrl, routes };
  }
  function pages(strict = false) {
    if (strict) return siteOf(state.files, true);
    if (pageCache.version === state.version) return pageCache.value;
    let value = null;
    try { value = siteOf(tagged(state.files), false); } catch (e) { value = null; }
    pageCache = { version: state.version, value };
    return value;
  }
  // Title, description and address Google would show, for the entry with this __id
  function seoPreview(id) {
    const site = pages();
    if (!site) return null;
    const page = site.routes.pages.find(p => p.entry.__id === id);
    if (!page) return null;
    const { config, siteUrl, routes } = site;
    const abs = v => v || "";
    const seo = core.pageSeo({ config, siteUrl: siteUrl || "https://example.com", defaultLang: config.seo.defaultLanguage, defaultShare: "", abs, routes: { ...routes, urlOf: (p, l) => `${siteUrl || "https://example.com"}/${p.path[l]}` } });
    const out = {};
    page.langs.forEach(l => { try { out[l] = seo.meta(page, l); } catch (e) { out[l] = { error: (e.problems || [e.message]).join(" ") }; } });
    return { page, meta: out };
  }

  // Addresses that changed since the last save -> suggested 301 redirects
  function slugRedirects() {
    let before, after;
    try {
      const orig = {};
      Object.entries(state.original).forEach(([rel, text]) => { orig[rel] = JSON.parse(text); });
      before = siteOf(tagged(orig), false).routes;
      after = siteOf(tagged(state.files), false).routes;
    } catch (e) { return []; }
    const list = [];
    const existing = new Set(((state.files["redirects.json"] || {}).redirects || []).map(r => r.from));
    before.pages.forEach(old => {
      const now = after.pages.find(p => p.entry.__id === old.entry.__id);
      if (!now) return;
      old.langs.forEach(l => {
        const from = `/${old.path[l]}`, to = now.path[l] && `/${now.path[l]}`;
        if (to && from !== to && !after.allPaths.has(old.path[l]) && !existing.has(from)) list.push({ from, to, type: 301 });
      });
    });
    return list;
  }
  function addRedirects(list) {
    const file = state.files["redirects.json"];
    list.forEach(r => {
      file.redirects.forEach(x => { if (x.to === r.from) x.to = r.to; }); // no chains
      file.redirects.push(r);
    });
    touch("redirects.json", { group: false });
  }

  // ---------- Saving ----------
  function changeList() {
    const changes = dirtyFiles().map(rel => ({ path: CONTENT + rel, text: formatJson(state.files[rel]) }));
    deletedFiles().forEach(rel => changes.push({ path: CONTENT + rel, delete: true }));
    state.binaries.forEach((b, path) => changes.push({ path, bytes: b.bytes }));
    state.deleted.forEach(path => { if (!state.binaries.has(path)) changes.push({ path, delete: true }); });
    return changes;
  }

  async function save(summary) {
    flush();
    const changes = changeList();
    if (!changes.length) return null;
    const message = `Admin (${user.name}): ${summary || "update content"}\n\nSaved from the admin panel by ${user.login}.`;
    for (let attempt = 0; attempt < 3; attempt++) {
      const head = await gh.headOf(drafts);
      let baseTree;
      if (head !== state.head) {
        // Someone saved in between: fine if they changed other files
        const cmp = await gh.compare(state.head, head);
        const mine = new Set(changes.map(c => c.path));
        const overlap = (cmp.files || []).map(f => f.filename).filter(p => mine.has(p));
        if (overlap.length) throw new ConflictError(overlap);
        baseTree = (await gh.commit(head)).tree.sha;
      } else baseTree = (await gh.commit(head)).tree.sha;
      const result = await gh.commitChanges({ parent: head, baseTree, changes, message });
      if (await gh.moveBranch(drafts, result.sha)) {
        const others = head !== state.head;
        state.head = result.sha;
        await readTree(result.sha);
        changes.forEach(c => {
          if (!isContentJson(c.path)) return;
          const rel = c.path.slice(CONTENT.length);
          if (c.delete) { delete state.original[rel]; delete state.shas[rel]; }
          else { state.original[rel] = c.text; state.shas[rel] = (state.tree.get(c.path) || {}).sha; }
        });
        state.binaries.forEach((b, path) => blobCache.set(path, b.url));
        state.binaries.clear(); state.deleted.clear();
        if (others) await refresh();
        emit("saved");
        return result.sha;
      }
    }
    throw new Error("The drafts branch kept changing. Try again.");
  }

  // Re-reads files changed by someone else (keeps your unsaved edits)
  async function refresh() {
    const head = await gh.headOf(drafts);
    if (head !== state.head) { state.head = head; await readTree(head); }
    const stale = [...state.tree.keys()].filter(p => isContentJson(p) && state.shas[p.slice(CONTENT.length)] !== state.tree.get(p).sha && !isDirty(p.slice(CONTENT.length)));
    for (const p of stale) {
      const rel = p.slice(CONTENT.length);
      const text = await gh.blobText(state.tree.get(p).sha);
      state.files[rel] = JSON.parse(text); state.original[rel] = text; state.shas[rel] = state.tree.get(p).sha; state.snap[rel] = JSON.stringify(state.files[rel]);
    }
    if (stale.length) emit("refresh");
    return stale.length;
  }

  // ---------- Publishing ----------
  async function pending() {
    const cmp = await gh.compare(main, drafts);
    return { ahead: cmp.ahead_by, behind: cmp.behind_by, files: (cmp.files || []).map(f => ({ path: f.filename, status: f.status, additions: f.additions, deletions: f.deletions })), commits: (cmp.commits || []).map(c => ({ sha: c.sha, message: c.commit.message.split("\n")[0], date: c.commit.author && c.commit.author.date })) };
  }
  // SEO analysts may not publish changes to admin-only settings (GitHub Actions would undo them)
  async function publishBlockers(list) {
    if (user.role === "admin" || !state.rules) return [];
    const mainHead = await gh.headOf(main);
    const mainTree = new Map((await gh.tree((await gh.commit(mainHead)).tree.sha)).tree.map(e => [e.path, e.sha]));
    const changes = [];
    for (const f of list.files) {
      const text = sha => (sha ? gh.blobText(sha) : Promise.resolve(null));
      const isSplit = (state.rules.adminOnlyFields || {})[f.path];
      // Only files with admin-only fields need their contents compared
      changes.push({ path: f.path, before: isSplit ? await text(mainTree.get(f.path)) : "before", after: isSplit ? await text((state.tree.get(f.path) || {}).sha) : f.status === "removed" ? null : "after" });
    }
    return violations(user.role, changes, state.rules);
  }
  async function publish(summary) {
    const r = await gh.merge(main, drafts, `Publish (${user.name}): ${summary || "content updates"}\n\nPublished from the admin panel by ${user.login}.`);
    if (r.status === 409) throw new Error("conflict");
    const mainSha = await gh.headOf(main);
    if (await gh.moveBranch(drafts, mainSha)) { state.head = mainSha; await readTree(mainSha); }
    emit("published");
    return r;
  }

  // ---------- Deploy status ----------
  async function runFor(sha) {
    const r = await gh.runs({ head_sha: sha, per_page: 5 });
    return (r.workflow_runs || [])[0] || null;
  }
  async function recentRuns() {
    const r = await gh.runs({ per_page: 8 });
    return r.workflow_runs || [];
  }
  // Production deploys this calendar month (Netlify free plan: about 20)
  async function deploysThisMonth() {
    const d = new Date();
    const from = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01`;
    const r = await gh.workflowRuns(settings.workflow || "deploy.yml", { branch: main, created: `>=${from}`, status: "success", per_page: 60 });
    let count = 0;
    for (const run of r.workflow_runs || []) {
      const jobs = await gh.jobs(run.id);
      if ((jobs.jobs || []).some(j => j.name === "Deploy production" && j.conclusion === "success")) count++;
    }
    return count;
  }

  return {
    state, load, touch, undo, redo, flush, discard, isDirty, dirtyFiles, deletedFiles, hasChanges,
    exists, images, createFile, deleteFile, addImage, deleteImage, renameImage, imageUrl, imageBytes,
    check, pages, seoPreview, slugRedirects, addRedirects, save, refresh, pending, publishBlockers, publish,
    runFor, recentRuns, deploysThisMonth,
    schemas: () => schemaTools,
    get files() { return state.files; },
    canUndo: () => state.history.length > 0 || Object.keys(state.timers).length > 0,
    canRedo: () => state.future.length > 0
  };
}
