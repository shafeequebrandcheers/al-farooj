/* =========================================================
   ADMIN APP - login, navigation and the screens
   Dashboard · Pages · Blogs · Menu & offers · Branches · Media
   SEO & redirects · Settings & tracking (admins only)
   ========================================================= */
import { unlock } from "./vault.js";
import { createGitHub, GitHubError } from "./github.js";
import { createStore, ConflictError } from "./store.js";
import { createForms } from "./forms.js";
import { createMedia } from "./media.js";
import { h, toast, dialog, confirmBox, timeAgo } from "./ui.js";
import { makeT } from "./i18n.js";
import { slugify } from "./refs.js";

const SESSION = "alfurooj-admin-session";
const LANG = "alfurooj-admin-lang";
const FAILS = "alfurooj-admin-fails";
const app = document.getElementById("app");
const base = new URL("./", location.href);

let lang = localStorage.getItem(LANG) || "en";
let t = makeT(lang);
let settings, vault, session, gh, store, forms, media;
let watching = null;

const json = async file => { const r = await fetch(new URL(file, base), { cache: "no-store" }); if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.json(); };
const pickText = (v, l = lang) => (v && typeof v === "object" ? v[l] || v.en || "" : v || "");
const siteBase = () => (settings.siteUrl || new URL("../", base).href).replace(/\/?$/, "/");
const previewBase = () => (settings.previewUrl || "").replace(/\/?$/, "/");
const isLocal = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

function setLang(l) {
  lang = l;
  t = makeT(l);
  localStorage.setItem(LANG, l);
  document.documentElement.lang = l;
  document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
}

// ---------- Boot ----------
async function boot() {
  setLang(lang);
  try { [settings, vault] = await Promise.all([json("settings.json"), json("vault.json")]); }
  catch (e) { app.replaceChildren(h("div", { class: "center-card" }, h("h1", { text: t("app.title") }), h("p", { text: t("boot.error") }), h("pre", { text: e.message }))); return; }
  // Local testing against a mock API: ?api=/mock-api (only on localhost)
  const api = new URLSearchParams(location.search).get("api");
  if (api && isLocal()) settings.api = new URL(api, location.href).href.replace(/\/$/, "");
  const saved = sessionStorage.getItem(SESSION);
  if (saved) { session = JSON.parse(saved); await start(); }
  else loginScreen();
}

// ---------- Login ----------
function loginScreen(message = "") {
  const user = h("input", { type: "text", autocomplete: "username", required: true, id: "login-user" });
  const pass = h("input", { type: "password", autocomplete: "current-password", required: true, id: "login-pass" });
  const msg = h("p", { class: "login-msg", role: "alert", text: message });
  const btn = h("button", { type: "submit", class: "btn btn-primary btn-block", text: t("login.submit") });
  const noUsers = !(vault.users || []).length;
  const form = h("form", { class: "center-card login", onsubmit: async e => {
    e.preventDefault();
    const fails = Number(localStorage.getItem(FAILS) || 0);
    const wait = fails >= 3 ? Math.min(30000, 1000 * 2 ** (fails - 3)) : 0;
    btn.disabled = true;
    msg.textContent = t("login.checking");
    await new Promise(r => setTimeout(r, wait));
    const payload = await unlock(vault, user.value, pass.value);
    if (!payload) {
      localStorage.setItem(FAILS, String(fails + 1));
      msg.textContent = t("login.wrong");
      btn.disabled = false;
      pass.value = "";
      pass.focus();
      return;
    }
    localStorage.removeItem(FAILS);
    session = { ...payload, username: user.value.trim() };
    delete session.password;
    sessionStorage.setItem(SESSION, JSON.stringify(session));
    await start();
  } },
  h("div", { class: "brand" }, h("span", { class: "brand-mark", text: "AF" }), h("div", {}, h("h1", { text: t("app.title") }), h("p", { class: "muted", text: t("login.subtitle") }))),
  noUsers ? h("p", { class: "notice", text: t("login.noUsers") }) : null,
  h("label", { for: "login-user", text: t("login.username") }), user,
  h("label", { for: "login-pass", text: t("login.password") }), pass,
  msg, btn,
  h("button", { type: "button", class: "link-btn", text: lang === "en" ? "العربية" : "English", onclick: () => { setLang(lang === "en" ? "ar" : "en"); loginScreen(); } }));
  app.replaceChildren(form);
  user.focus();
}

function logout() {
  if (store && store.hasChanges() && !window.confirm(t("logout.unsaved"))) return;
  sessionStorage.removeItem(SESSION);
  session = null; store = null;
  loginScreen(t("logout.done"));
}

// ---------- After login ----------
async function start() {
  app.replaceChildren(h("div", { class: "center-card" }, h("div", { class: "spinner" }), h("p", { text: t("loading") })));
  gh = createGitHub({ token: session.token, owner: settings.owner, repo: settings.repo, api: settings.api });
  try {
    const me = await gh.user();
    if (session.login && me.login.toLowerCase() !== session.login.toLowerCase()) toast(t("login.otherAccount", { login: me.login }), "warn", 9000);
    session.login = me.login;
    store = createStore({ gh, settings, user: session, onChange: what => onStoreChange(what) });
    await store.load();
  } catch (e) {
    if (e instanceof GitHubError && e.status === 401) { sessionStorage.removeItem(SESSION); loginScreen(t("login.tokenExpired")); return; }
    app.replaceChildren(h("div", { class: "center-card" }, h("h1", { text: t("boot.loadError") }), h("p", { text: e.message }), h("button", { class: "btn", text: t("retry"), onclick: start }), h("button", { class: "link-btn", text: t("logout"), onclick: logout })));
    return;
  }
  forms = createForms({ store, t: (...a) => t(...a), getLang: () => lang, role: session.role, openMediaPicker: p => media.picker(p), pickLink, previewUrlFor });
  media = createMedia({ store, t: (...a) => t(...a), getLang: () => lang });
  layout();
  if (store.state.syncNote === "conflict") toast(t("sync.conflict"), "warn", 12000);
  window.addEventListener("hashchange", route);
  route();
}

// ---------- Layout ----------
const NAV = [
  { id: "dashboard", icon: "◎" },
  { id: "pages", icon: "▤" },
  { id: "blogs", icon: "✎" },
  { id: "menu", icon: "🍗" },
  { id: "branches", icon: "⌖" },
  { id: "media", icon: "▣" },
  { id: "seo", icon: "⌕" },
  { id: "settings", icon: "⚙", admin: true }
];
let refs = {};
function layout() {
  const nav = h("nav", { class: "side-nav", "aria-label": t("nav.label") },
    NAV.filter(n => !n.admin || session.role === "admin").map(n => h("a", { href: `#/${n.id}`, dataset: { nav: n.id } }, h("span", { class: "nav-icon", "aria-hidden": "true", text: n.icon }), h("span", { text: t(`nav.${n.id}`) }))));
  refs.status = h("div", { class: "status-chip", role: "status", "aria-live": "polite" });
  refs.unsaved = h("span", { class: "unsaved" });
  refs.save = h("button", { type: "button", class: "btn btn-primary", onclick: saveDraft }, t("save.draft"), refs.unsaved);
  refs.publish = h("button", { type: "button", class: "btn btn-accent", text: t("publish.button"), onclick: publishFlow });
  refs.undo = h("button", { type: "button", class: "icon-btn", title: `${t("undo")} (Ctrl+Z)`, "aria-label": t("undo"), text: "↶", onclick: () => doUndo(false) });
  refs.redo = h("button", { type: "button", class: "icon-btn", title: `${t("redo")} (Ctrl+Shift+Z)`, "aria-label": t("redo"), text: "↷", onclick: () => doUndo(true) });
  const menuBtn = h("button", { type: "button", class: "icon-btn menu-toggle", "aria-label": t("nav.label"), "aria-expanded": "false", text: "☰", onclick: () => { const o = document.body.classList.toggle("nav-open"); menuBtn.setAttribute("aria-expanded", String(o)); } });
  refs.main = h("main", { id: "main", tabindex: "-1" });
  app.replaceChildren(
    h("header", { class: "top-bar" },
      menuBtn,
      h("a", { class: "brand small", href: "#/dashboard" }, h("span", { class: "brand-mark", text: "AF" }), h("span", { class: "brand-name", text: t("app.title") })),
      h("div", { class: "top-actions" }, refs.status, refs.undo, refs.redo, refs.save, refs.publish,
        h("button", { type: "button", class: "icon-btn", title: t("lang.switch"), text: lang === "en" ? "ع" : "EN", onclick: () => { setLang(lang === "en" ? "ar" : "en"); layout(); route(); } }),
        h("details", { class: "user-menu" }, h("summary", { "aria-label": t("user.menu") }, h("span", { class: "avatar", text: (session.name || "?").slice(0, 1).toUpperCase() })),
          h("div", { class: "user-pop" }, h("strong", { text: session.name }), h("span", { class: "muted", text: `${t(`role.${session.role}`)} · ${session.login}` }),
            settings.previewUrl ? h("a", { href: settings.previewUrl, target: "_blank", rel: "noopener", text: t("preview.open") }) : null,
            h("a", { href: siteBase(), target: "_blank", rel: "noopener", text: t("site.open") }),
            h("button", { type: "button", class: "btn btn-sm", text: t("logout"), onclick: logout }))))),
    h("div", { class: "shell" }, nav, refs.main));
  nav.addEventListener("click", () => document.body.classList.remove("nav-open"));
  updateBar();
}

function updateBar() {
  if (!refs.save) return;
  const n = store.dirtyFiles().length + store.deletedFiles().length + store.state.binaries.size + store.state.deleted.size;
  refs.unsaved.textContent = n ? ` (${n})` : "";
  refs.save.classList.toggle("has-changes", n > 0);
  refs.undo.disabled = !store.canUndo();
  refs.redo.disabled = !store.canRedo();
}

let checkTimer;
function onStoreChange(what) {
  updateBar();
  if (["undo", "redo", "discard", "refresh", "load"].includes(what)) route();
  if (what === "change" && currentRel) {
    clearTimeout(checkTimer);
    checkTimer = setTimeout(() => { const host = document.getElementById("form-host"); if (host && forms) forms.showErrors(host, currentRel); }, 600);
  }
}

function doUndo(redo) {
  const rel = redo ? store.redo() : store.undo();
  if (rel && currentRel !== rel && store.files[rel]) location.hash = `#/edit/${rel}`;
}

document.addEventListener("keydown", e => {
  if (!store) return;
  const mod = e.ctrlKey || e.metaKey;
  const inField = e.target.closest && e.target.closest("input, textarea, [contenteditable=true]");
  if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); saveDraft(); }
  else if (mod && e.key.toLowerCase() === "z" && !inField) { e.preventDefault(); doUndo(e.shiftKey); }
  else if (mod && e.key.toLowerCase() === "y" && !inField) { e.preventDefault(); doUndo(true); }
});
window.addEventListener("beforeunload", e => { if (store && store.hasChanges()) { e.preventDefault(); e.returnValue = ""; } });

// ---------- Routing ----------
let currentRel = null;
function route() {
  if (!store || !refs.main) return;
  const [, view = "dashboard", ...rest] = location.hash.replace(/^#/, "").split("/");
  const rel = decodeURIComponent(rest.join("/"));
  currentRel = view === "edit" ? rel : null;
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("active", a.dataset.nav === (view === "edit" ? sectionOf(rel) : view)));
  const main = refs.main;
  main.replaceChildren();
  if (view === "settings" && session.role !== "admin") { main.append(h("p", { text: t("role.noAccess") })); return; }
  const screens = { dashboard, pages: () => listScreen("pages"), blogs: () => listScreen("blogs"), menu: () => listScreen("menu"), branches: () => listScreen("branches"), seo: () => listScreen("seo"), settings: () => listScreen("settings"), media: mediaScreen, edit: () => editScreen(rel), labels: labelsScreen };
  (screens[view] || dashboard)(main);
  main.focus({ preventScroll: true });
  updateBar();
}

// Which files belong to which menu entry
const SECTIONS = {
  pages: rel => rel === "home.json" || (rel.startsWith("pages/") && !["pages/blog.json", "pages/menu.json", "pages/offers.json", "pages/branches.json"].includes(rel)) || rel.startsWith("landing/") || ["gallery.json", "reviews.json"].includes(rel),
  blogs: rel => rel.startsWith("blog/") || rel === "pages/blog.json",
  menu: rel => ["menu.json", "offers.json", "pages/menu.json", "pages/offers.json"].includes(rel),
  branches: rel => ["branches.json", "pages/branches.json"].includes(rel),
  seo: rel => ["seo.json", "redirects.json"].includes(rel),
  settings: rel => ["site.json", "tracking.json"].includes(rel) || rel.startsWith("i18n/"),
  media: rel => rel === "media.json"
};
const sectionOf = rel => Object.keys(SECTIONS).find(k => SECTIONS[k](rel)) || "pages";

function titleOf(rel) {
  const d = store.files[rel] || {};
  const own = t(`file.${rel}`);
  if (own !== `file.${rel}`) return own;
  const name = pickText(d.label) || pickText(d.title) || rel;
  return rel.startsWith("pages/") ? t("file.pageSeo", { name }) : name;
}

// ---------- Dashboard ----------
async function dashboard(main) {
  const core = window.SiteCore;
  const open = core.load.openQuestions(store.files);
  const pendingBox = h("div", { class: "card" }, h("h2", { text: t("dash.pending") }), h("p", { class: "muted", text: t("loading") }));
  const runsBox = h("div", { class: "card" }, h("h2", { text: t("dash.builds") }), h("p", { class: "muted", text: t("loading") }));
  const deploysBox = h("div", { class: "card stat" }, h("h2", { text: t("dash.deploys") }), h("p", { class: "big", text: "…" }), h("p", { class: "muted", text: t("dash.deploysHelp", { n: settings.freeDeploysPerMonth || 20 }) }));
  const unsaved = store.dirtyFiles();
  main.append(
    h("div", { class: "page-head" }, h("h1", { text: t("dash.hello", { name: session.name }) }), h("p", { class: "muted", text: t(`role.${session.role}Help`) })),
    h("div", { class: "cards" },
      h("div", { class: "card stat" }, h("h2", { text: t("dash.unsaved") }), h("p", { class: "big", text: String(unsaved.length + store.state.binaries.size) }),
        unsaved.length ? h("ul", { class: "plain" }, unsaved.map(r => h("li", {}, h("a", { href: `#/edit/${r}`, text: titleOf(r) })))) : h("p", { class: "muted", text: t("dash.allSaved") }),
        store.hasChanges() ? h("div", { class: "row" }, h("button", { class: "btn btn-primary btn-sm", text: t("save.draft"), onclick: saveDraft }), h("button", { class: "btn btn-sm", text: t("discard"), onclick: async () => { if (await confirmBox(t, t("discard"), t("discard.confirm"), t("discard"), true)) store.discard(); } })) : null),
      pendingBox, deploysBox,
      h("div", { class: "card" }, h("h2", { text: t("dash.links") }),
        h("ul", { class: "plain" },
          settings.previewUrl ? h("li", {}, h("a", { href: settings.previewUrl, target: "_blank", rel: "noopener", text: t("preview.open") }), h("small", { class: "muted", text: ` ${t("preview.help")}` })) : h("li", { class: "muted", text: t("preview.notSet") }),
          h("li", {}, h("a", { href: siteBase(), target: "_blank", rel: "noopener", text: t("site.open") })))),
      runsBox,
      h("div", { class: "card wide" }, h("h2", { text: t("dash.toConfirm") }),
        open.unconfirmed.length || open.review.length ? h("ul", { class: "plain small" }, open.unconfirmed.map(x => h("li", { text: x })), open.review.map(x => h("li", { text: `${t("dash.review")}: ${x}` }))) : h("p", { class: "muted", text: t("dash.nothingOpen") })),
      seoChecks()));

  store.pending().then(p => {
    pendingBox.replaceChildren(h("h2", { text: t("dash.pending") }),
      p.ahead ? h("div", {}, h("p", { class: "big", text: String(p.files.length) }), h("p", { class: "muted", text: t("dash.pendingHelp") }),
        h("ul", { class: "plain small" }, p.commits.slice(-6).reverse().map(c => h("li", { text: c.message }))),
        h("button", { class: "btn btn-accent btn-sm", text: t("publish.button"), onclick: publishFlow })) : h("p", { class: "muted", text: t("dash.nothingPending") }));
  }).catch(e => { pendingBox.lastChild.textContent = e.message; });
  store.recentRuns().then(runs => {
    runsBox.replaceChildren(h("h2", { text: t("dash.builds") }), runs.length ? h("ul", { class: "runs" }, runs.map(r => h("li", {},
      h("span", { class: `dot ${r.status !== "completed" ? "running" : r.conclusion}` }),
      h("a", { href: r.html_url, target: "_blank", rel: "noopener", text: `${r.head_branch} · ${r.event === "schedule" ? t("run.daily") : (r.display_title || "").slice(0, 60)}` }),
      h("small", { class: "muted", text: ` ${r.status !== "completed" ? t("run.running") : t(`run.${r.conclusion}`)} · ${timeAgo(r.created_at, lang)}` })))) : h("p", { class: "muted", text: t("run.none") }));
  }).catch(() => { runsBox.lastChild.textContent = t("run.noAccess"); });
  store.deploysThisMonth().then(n => {
    const max = settings.freeDeploysPerMonth || 20;
    deploysBox.querySelector(".big").textContent = `${n} / ${max}`;
    deploysBox.classList.toggle("warn", n >= max - 3);
  }).catch(() => { deploysBox.querySelector(".big").textContent = "?"; });
}

// SEO warnings worked out in the browser, the same way the build does
function seoChecks() {
  const box = h("div", { class: "card wide" }, h("h2", { text: t("dash.seoChecks") }));
  const site = store.pages();
  if (!site) { box.append(h("p", { class: "muted", text: t("dash.seoUnavailable") })); return box; }
  const items = [];
  const titles = new Map();
  site.routes.pages.forEach(page => {
    const info = store.seoPreview(page.entry.__id);
    if (!info) return;
    page.langs.forEach(l => {
      const m = info.meta[l];
      if (!m || m.error) return;
      const where = `/${page.path[l]}`;
      if (m.title.length > 65) items.push([where, t("check.titleLong", { n: m.title.length })]);
      if (!m.description) items.push([where, t("check.noDesc")]);
      else if (m.description.length > 165) items.push([where, t("check.descLong", { n: m.description.length })]);
      if (titles.has(m.title)) items.push([where, t("check.sameTitle", { other: titles.get(m.title) })]); else titles.set(m.title, where);
    });
  });
  box.append(items.length ? h("ul", { class: "plain small" }, items.slice(0, 40).map(([w, m]) => h("li", {}, h("code", { text: w }), ` ${m}`))) : h("p", { class: "muted", text: t("dash.seoOk") }));
  return box;
}

// ---------- Lists ----------
function listScreen(section) {
  const main = refs.main;
  const files = Object.keys(store.files).filter(SECTIONS[section]).sort((a, b) => order(a) - order(b) || a.localeCompare(b));
  const head = h("div", { class: "page-head" }, h("h1", { text: t(`nav.${section}`) }), h("p", { class: "muted", text: t(`section.${section}Help`) }));
  const actions = h("div", { class: "row" });
  if (section === "pages") actions.append(h("button", { class: "btn btn-primary", text: t("new.landing"), onclick: () => newArticle("landing") }));
  if (section === "blogs") actions.append(h("button", { class: "btn btn-primary", text: t("new.post"), onclick: () => newArticle("blog") }));
  if (section === "settings") actions.append(h("a", { class: "btn", href: "#/labels", text: t("labels.title") }));
  head.append(actions);
  const group = (title, list) => list.length ? h("section", { class: "list-group" }, title ? h("h2", { text: title }) : null, h("div", { class: "doc-list" }, list.map(docCard))) : null;
  if (section === "pages") main.append(head,
    group(t("group.pages"), files.filter(f => f === "home.json" || f.startsWith("pages/"))),
    group(t("group.landing"), files.filter(f => f.startsWith("landing/"))),
    group(t("group.sections"), files.filter(f => ["gallery.json", "reviews.json"].includes(f))));
  else if (section === "blogs") main.append(head, group(t("group.posts"), files.filter(f => f.startsWith("blog/")).sort((a, b) => String(store.files[b].date).localeCompare(String(store.files[a].date)))), group(t("group.blogPage"), files.filter(f => f === "pages/blog.json")));
  else main.append(head, group("", files.filter(f => !f.startsWith("i18n/"))));
}
const ORDER = ["home.json", "menu.json", "offers.json", "branches.json", "seo.json", "redirects.json", "site.json", "tracking.json"];
const order = rel => (ORDER.includes(rel) ? ORDER.indexOf(rel) : 50);

function docCard(rel) {
  const d = store.files[rel];
  const bits = [];
  if (/^(blog|landing)\//.test(rel)) bits.push(d.published ? t("status.published") : t("status.draft"));
  if (d.date) bits.push(d.date);
  if (d.status === "placeholder") bits.push(t("status.placeholder"));
  if (store.isDirty(rel)) bits.push(t("status.unsaved"));
  return h("a", { class: `doc-card${store.isDirty(rel) ? " dirty" : ""}`, href: `#/edit/${rel}` },
    h("strong", { text: titleOf(rel) }), h("code", { class: "muted", text: rel }), bits.length ? h("span", { class: "doc-meta", text: bits.join(" · ") }) : null);
}

async function newArticle(kind) {
  const name = h("input", { type: "text", "aria-label": t("new.titleEn") });
  const nameAr = h("input", { type: "text", dir: "rtl", "aria-label": t("new.titleAr") });
  const ok = await dialog({ t, title: t(kind === "blog" ? "new.post" : "new.landing"), body: h("div", { class: "stack" }, h("label", {}, t("new.titleEn"), name), h("label", {}, t("new.titleAr"), nameAr), h("p", { class: "help", text: t("new.help") })), buttons: [{ label: t("cancel"), value: false }, { label: t("create"), value: true, primary: true }] });
  if (!ok || !name.value.trim()) return;
  const slug = slugify(name.value);
  let rel = `${kind}/${slug}.json`;
  for (let n = 2; store.files[rel]; n++) rel = `${kind}/${slug}-${n}.json`;
  const today = new Date().toISOString().slice(0, 10);
  const data = { $schema: "../../schemas/article.schema.json", status: "placeholder", toConfirm: [t("new.toConfirm")], slug: rel.slice(kind.length + 1, -5), published: false };
  if (kind === "blog") Object.assign(data, { date: today, author: pickText(store.files["site.json"].brandName, "en"), category: { en: "", ar: "" }, tags: [] });
  Object.assign(data, { label: { en: name.value.trim(), ar: nameAr.value.trim() || name.value.trim() }, intro: { en: "", ar: "" }, image: "", seo: {}, blocks: [{ type: "text", text: { en: "", ar: "" } }] });
  store.createFile(rel, data);
  location.hash = `#/edit/${rel}`;
}

// ---------- Editor ----------
function previewUrlFor(page, l) {
  return previewBase() && page && page.path[l] ? `${previewBase()}${page.path[l]}` : "";
}
function pageOf(rel) {
  const site = store.pages();
  if (!site) return null;
  return site.routes.pages.find(p => p.entry.__id === rel) || null;
}

function editScreen(rel) {
  const main = refs.main;
  if (!store.files[rel]) { main.append(h("p", { text: t("edit.missing") }), h("a", { href: "#/dashboard", text: t("nav.dashboard") })); return; }
  const page = pageOf(rel);
  const deletable = /^(blog|landing)\//.test(rel);
  const host = h("div", { id: "form-host", class: "form-host" });
  main.append(
    h("div", { class: "page-head sticky" },
      h("div", {}, h("a", { class: "crumb", href: `#/${sectionOf(rel)}`, text: `← ${t(`nav.${sectionOf(rel)}`)}` }), h("h1", { text: titleOf(rel) }), h("code", { class: "muted", text: `content/${rel}` })),
      h("div", { class: "row wrap" },
        page && previewBase() ? h("a", { class: "btn btn-sm", href: previewUrlFor(page, "en"), target: "_blank", rel: "noopener", text: t("preview.page") }) : null,
        store.isDirty(rel) && store.state.original[rel] ? h("button", { class: "btn btn-sm", text: t("edit.revert"), onclick: async () => {
          if (!(await confirmBox(t, t("edit.revert"), t("edit.revertConfirm"), t("edit.revert"), true))) return;
          store.files[rel] = JSON.parse(store.state.original[rel]);
          store.touch(rel, { group: false });
          route();
        } }) : null,
        deletable ? h("button", { class: "btn btn-sm btn-danger", text: t("edit.delete"), onclick: async () => {
          if (!(await confirmBox(t, t("edit.delete"), t("edit.deleteConfirm"), t("edit.delete"), true))) return;
          store.deleteFile(rel);
          location.hash = `#/${sectionOf(rel)}`;
        } }) : null)),
    rel.startsWith("i18n/") ? null : host);
  if (rel.startsWith("i18n/")) { location.hash = "#/labels"; return; }
  forms.render(host, rel);
}

// Buttons and small labels: English and Arabic side by side
function labelsScreen(main) {
  const en = store.files["i18n/en.json"], ar = store.files["i18n/ar.json"];
  const search = h("input", { type: "search", placeholder: t("labels.search"), "aria-label": t("labels.search") });
  const tbody = h("tbody");
  const draw = () => {
    const q = search.value.toLowerCase();
    tbody.replaceChildren(...Object.keys(en.texts).filter(k => !q || `${k} ${en.texts[k]} ${ar.texts[k] || ""}`.toLowerCase().includes(q)).slice(0, 300).map(k => {
      const a = h("input", { type: "text", value: en.texts[k], "aria-label": `${k} (EN)` });
      const b = h("input", { type: "text", dir: "rtl", value: ar.texts[k] || "", "aria-label": `${k} (AR)` });
      a.addEventListener("input", () => { en.texts[k] = a.value; store.touch("i18n/en.json"); });
      b.addEventListener("input", () => { ar.texts[k] = b.value; store.touch("i18n/ar.json"); });
      return h("tr", {}, h("th", { scope: "row" }, h("code", { text: k })), h("td", {}, a), h("td", {}, b));
    }));
  };
  search.addEventListener("input", draw);
  main.append(h("div", { class: "page-head" }, h("div", {}, h("a", { class: "crumb", href: "#/settings", text: `← ${t("nav.settings")}` }), h("h1", { text: t("labels.title") }), h("p", { class: "muted", text: t("labels.help") }))), search,
    h("div", { class: "table-wrap" }, h("table", { class: "labels" }, h("thead", {}, h("tr", {}, h("th", { text: t("labels.key") }), h("th", { text: "English" }), h("th", { text: "العربية" }))), tbody)));
  draw();
}

function mediaScreen(main) {
  const host = h("div", {});
  main.append(h("div", { class: "page-head" }, h("h1", { text: t("nav.media") }), h("p", { class: "muted", text: t("section.mediaHelp") })), host);
  media.library(host);
}

// ---------- Link picker (rich text, buttons) ----------
async function pickLink(current, { noRel = false } = {}) {
  const site = store.pages();
  const pages = site ? site.routes.pages.filter(p => p.type !== "404") : [];
  const kind = h("select", { "aria-label": t("link.kind") }, ["page", "url", "tel", "mailto"].map(k => h("option", { value: k, text: t(`link.${k}`) })));
  const pageSel = h("select", { "aria-label": t("link.page") }, pages.map(p => h("option", { value: `page:${p.key}`, text: `${pickText(p.name)} — /${p.key === "home" ? "" : p.key}` })));
  const url = h("input", { type: "text", dir: "ltr", placeholder: "https://", "aria-label": t("link.address") });
  const rels = ["nofollow", "sponsored", "ugc"].map(r => h("label", { class: "chip" }, h("input", { type: "checkbox", value: r }), r));
  const cur = current && current.target;
  if (cur) {
    if (cur.startsWith("page:")) { kind.value = "page"; pageSel.value = cur; }
    else if (/^tel:/.test(cur)) { kind.value = "tel"; url.value = cur.slice(4); }
    else if (/^mailto:/.test(cur)) { kind.value = "mailto"; url.value = cur.slice(7); }
    else { kind.value = "url"; url.value = cur; }
    (current.rel || "").split(/\s+/).forEach(r => { const box = rels.find(l => l.textContent === r); if (box) box.firstChild.checked = true; });
  }
  const relBox = h("div", { class: "stack" }, h("p", { class: "help", text: t("link.relHelp") }), h("div", { class: "chips" }, rels));
  const sync = () => { pageSel.hidden = kind.value !== "page"; url.hidden = kind.value === "page"; relBox.hidden = noRel || kind.value !== "url"; };
  kind.addEventListener("change", sync); sync();
  const ok = await dialog({ t, title: t("link.title"), body: h("div", { class: "stack" }, kind, pageSel, url, relBox, h("p", { class: "help", text: t("link.newTab") })), buttons: [{ label: t("cancel"), value: false }, { label: t("ok"), value: true, primary: true }] });
  if (!ok) return null;
  let target = kind.value === "page" ? pageSel.value : kind.value === "tel" ? `tel:${url.value.replace(/[^\d+]/g, "")}` : kind.value === "mailto" ? `mailto:${url.value.trim()}` : url.value.trim();
  if (kind.value === "url" && target && !/^https?:\/\//.test(target)) target = `https://${target}`;
  if (!target || target === "page:") return null;
  const rel = kind.value === "url" ? rels.filter(l => l.firstChild.checked).map(l => l.firstChild.value).join(" ") : "";
  return { target, rel };
}

// ---------- Save draft ----------
let busy = false;
async function saveDraft() {
  if (busy || !store) return;
  store.flush();
  if (!store.hasChanges()) { toast(t("save.nothing")); return; }
  const problems = store.check();
  if (problems.length) {
    await dialog({ t, title: t("save.problems"), wide: true, body: h("div", {}, h("p", { text: t("save.problemsHelp") }), h("ul", { class: "problems" }, problems.slice(0, 50).map(p => {
      const file = p.split(":")[0];
      return h("li", {}, store.files[file] ? h("a", { href: `#/edit/${file}`, onclick: () => document.querySelector("dialog").close(), text: p }) : p);
    }))), buttons: [{ label: t("ok"), value: true, primary: true }] });
    document.querySelectorAll("dialog").forEach(d => d.remove());
    return;
  }
  const redirects = store.slugRedirects();
  if (redirects.length) {
    const choice = await dialog({ t, title: t("redirects.title"), body: h("div", {}, h("p", { text: t("redirects.help") }), h("ul", { class: "plain" }, redirects.map(r => h("li", {}, h("code", { text: r.from }), " → ", h("code", { text: r.to }))))), buttons: [{ label: t("cancel"), value: null }, { label: t("redirects.skip"), value: "skip" }, { label: t("redirects.add"), value: "add", primary: true }] });
    if (!choice) return;
    if (choice === "add") store.addRedirects(redirects);
  }
  const files = [...store.dirtyFiles().map(r => titleOf(r)), ...store.deletedFiles().map(r => `${t("save.deleted")}: ${r}`), ...[...store.state.binaries.keys()].map(p => `${t("save.photo")}: ${p}`), ...[...store.state.deleted].map(p => `${t("save.deleted")}: ${p}`)];
  const note = h("input", { type: "text", placeholder: t("save.notePlaceholder"), "aria-label": t("save.note") });
  const ok = await dialog({ t, title: t("save.draft"), body: h("div", { class: "stack" }, h("p", { text: t("save.help") }), h("ul", { class: "plain" }, files.map(f => h("li", { text: f }))), h("label", {}, t("save.note"), note)), buttons: [{ label: t("cancel"), value: false }, { label: t("save.draft"), value: true, primary: true }] });
  if (!ok) return;
  busy = true;
  refs.save.disabled = true;
  try {
    const summary = note.value.trim() || [...new Set(store.dirtyFiles().map(r => titleOf(r)))].slice(0, 4).join(", ") + (store.state.binaries.size ? ` + ${store.state.binaries.size} ${t("save.photos")}` : "");
    const sha = await store.save(summary);
    toast(t("save.done"), "ok", 6000);
    if (sha) watch(sha, "preview");
    route();
  } catch (e) {
    if (e instanceof ConflictError) {
      const reload = await dialog({ t, title: t("conflict.title"), body: h("div", {}, h("p", { text: t("conflict.help") }), h("ul", { class: "plain" }, e.paths.map(p => h("li", {}, h("code", { text: p })))), h("p", { text: t("conflict.what") })), buttons: [{ label: t("cancel"), value: false }, { label: t("conflict.reload"), value: true, danger: true }] });
      if (reload) await store.load();
    } else toast(`${t("save.failed")}: ${e.message}`, "error", 10000);
  } finally { busy = false; refs.save.disabled = false; updateBar(); }
}

// ---------- Publish ----------
async function publishFlow() {
  if (busy || !store) return;
  if (store.hasChanges()) {
    const go = await confirmBox(t, t("publish.button"), t("publish.saveFirst"), t("save.draft"));
    if (go) await saveDraft();
    if (store.hasChanges()) return;
  }
  busy = true;
  try {
    const p = await store.pending();
    if (!p.ahead) { toast(t("publish.nothing")); return; }
    const blockers = await store.publishBlockers(p);
    if (blockers.length) {
      await dialog({ t, title: t("publish.blocked"), body: h("div", {}, h("p", { text: t("publish.blockedHelp") }), h("ul", { class: "plain" }, blockers.map(b => h("li", {}, h("code", { text: b.path }), b.fields ? ` (${b.fields.join(", ")})` : "")))), buttons: [{ label: t("ok"), value: true, primary: true }] });
      return;
    }
    let used = null;
    try { used = await store.deploysThisMonth(); } catch (e) { used = null; }
    const max = settings.freeDeploysPerMonth || 20;
    const note = h("input", { type: "text", placeholder: t("save.notePlaceholder"), "aria-label": t("save.note") });
    const ok = await dialog({ t, title: t("publish.title"), wide: true, body: h("div", { class: "stack" },
      h("p", { text: t("publish.help") }),
      h("h3", { text: t("publish.changes") }),
      h("ul", { class: "plain small" }, p.commits.map(c => h("li", { text: c.message }))),
      h("h3", { text: t("publish.files", { n: p.files.length }) }),
      h("ul", { class: "files" }, p.files.map(f => h("li", {}, h("span", { class: `file-status ${f.status}`, text: t(`fs.${f.status}`) }), h("code", { text: f.path }), f.additions || f.deletions ? h("small", { class: "muted", text: ` +${f.additions} −${f.deletions}` }) : null))),
      used !== null ? h("p", { class: used >= max - 3 ? "notice warn" : "notice", text: t("publish.credits", { used, max }) }) : null,
      settings.previewUrl ? h("p", {}, h("a", { href: settings.previewUrl, target: "_blank", rel: "noopener", text: t("publish.checkPreview") })) : null,
      h("label", {}, t("save.note"), note)),
    buttons: [{ label: t("cancel"), value: false }, { label: t("publish.go"), value: true, primary: true }] });
    if (!ok) return;
    refs.publish.disabled = true;
    await store.publish(note.value.trim() || p.commits.map(c => c.message.replace(/^Admin \([^)]*\):\s*/, "")).slice(-3).join("; "));
    toast(t("publish.done"), "ok", 8000);
    const mainSha = await gh.headOf(settings.mainBranch || "main");
    watch(mainSha, "live");
    route();
  } catch (e) {
    toast(e.message === "conflict" ? t("publish.conflict") : `${t("publish.failed")}: ${e.message}`, "error", 10000);
  } finally { busy = false; if (refs.publish) refs.publish.disabled = false; }
}

// ---------- Build status ----------
function watch(sha, kind) {
  clearInterval(watching);
  const chip = refs.status;
  const started = Date.now();
  const show = (cls, text, href) => chip.replaceChildren(h("span", { class: `dot ${cls}` }), href ? h("a", { href, target: "_blank", rel: "noopener", text }) : h("span", { text }));
  show("running", t(`watch.${kind}Waiting`));
  const tick = async () => {
    try {
      const run = await store.runFor(sha);
      if (!run) { if (Date.now() - started > 120000) { show("neutral", t("watch.noRun")); clearInterval(watching); } return; }
      if (run.status !== "completed") { show("running", t(`watch.${kind}Building`), run.html_url); return; }
      clearInterval(watching);
      if (run.conclusion === "success") {
        const url = kind === "preview" ? settings.previewUrl : siteBase();
        show("success", t(`watch.${kind}Ready`), url || run.html_url);
        toast(t(`watch.${kind}Ready`), "ok");
      } else show("failure", t("watch.failed"), run.html_url);
    } catch (e) { /* keep trying */ }
    if (Date.now() - started > 15 * 60000) clearInterval(watching);
  };
  watching = setInterval(tick, 8000);
  setTimeout(tick, 3000);
}

boot();
