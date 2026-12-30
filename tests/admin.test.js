// Admin panel: login vault, role checks, rich text, photos, saving and the deploy helpers
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { execFileSync, spawnSync } = require("child_process");
const { JSDOM } = require("jsdom");
const Ajv = require("ajv");
const validate = require("../src/build/validate.js");
const { buildSite, headersFile } = require("../src/build/site.js");
const { buildId } = require("../scripts/build-id.js");
const { createRepo, projectFiles } = require("./mock-github.js");

const ROOT = path.join(__dirname, "..");
const mod = file => import(`file://${path.join(ROOT, file).replace(/\\/g, "/")}`);
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "al-furooj-admin-"));

function contentFiles() {
  const files = {};
  (function walk(sub) {
    fs.readdirSync(path.join(ROOT, "content", sub), { withFileTypes: true }).forEach(e => {
      const rel = sub ? `${sub}/${e.name}` : e.name;
      if (e.isDirectory()) walk(rel); else files[rel] = fs.readFileSync(path.join(ROOT, "content", rel), "utf8");
    });
  })("");
  return files;
}
const schemaFiles = () => Object.fromEntries(fs.readdirSync(path.join(ROOT, "schemas")).map(f => [f, readJson(`schemas/${f}`)]));

// ---------- Login vault ----------
test("vault: the right login decrypts the token, anything else does not", async () => {
  const { encryptUser, unlock } = await mod("admin/js/vault.js");
  const entry = await encryptUser("Sara", "four random words here", { token: "github_pat_x", role: "seo", login: "sara-gh", name: "Sara" }, 1000);
  const vault = { users: [entry] };
  assert.deepEqual(await unlock(vault, "sara", "four random words here"), { token: "github_pat_x", role: "seo", login: "sara-gh", name: "Sara" });
  assert.equal(await unlock(vault, "sara", "wrong password"), null);
  assert.equal(await unlock(vault, "someone", "four random words here"), null);
  assert.ok(!JSON.stringify(entry).includes("github_pat_x") && !JSON.stringify(entry).toLowerCase().includes("sara"));
});

// ---------- Roles ----------
test("access: an SEO analyst may edit content but not admin-only files or fields", async () => {
  const { violations, canChange, roleOf } = await mod("admin/js/access.js");
  const rules = readJson("admin/access.json");
  const seo = { ...JSON.parse(fs.readFileSync(path.join(ROOT, "content/seo.json"), "utf8")) };
  const text = o => JSON.stringify(o);
  assert.equal(roleOf(rules.admins[0], rules), "admin");
  assert.equal(roleOf("stranger", rules), null);
  assert.ok(canChange("seo", "content/menu.json", null, rules));
  assert.ok(!canChange("seo", "content/tracking.json", null, rules));
  assert.ok(!canChange("seo", "content/seo.json", "siteUrl", rules));
  assert.ok(canChange("seo", "content/seo.json", "robotsTxt", rules));
  assert.deepEqual(violations("seo", [{ path: "content/menu.json", before: "a", after: "b" }, { path: "images/x.webp", before: null, after: "x" }], rules), []);
  assert.deepEqual(violations("seo", [{ path: "content/tracking.json", before: "a", after: "b" }], rules), [{ path: "content/tracking.json" }]);
  assert.deepEqual(violations("seo", [{ path: "build.js", before: "a", after: "b" }], rules), [{ path: "build.js" }]);
  assert.deepEqual(violations("seo", [{ path: "content/seo.json", before: text(seo), after: text({ ...seo, robotsTxt: ["User-agent: *"] }) }], rules), []);
  assert.deepEqual(violations("seo", [{ path: "content/seo.json", before: text(seo), after: text({ ...seo, allowIndexing: true }) }], rules), [{ path: "content/seo.json", fields: ["allowIndexing"] }]);
  // On drafts, bringing a file up to date with main is fine
  assert.deepEqual(violations("seo", [{ path: "content/tracking.json", before: "old", after: "main", main: "main" }], rules), []);
  assert.deepEqual(violations("admin", [{ path: "content/tracking.json", before: "a", after: "b" }], rules), []);
  assert.equal(violations(null, [{ path: "content/menu.json", before: "a", after: "b" }], rules).length, 1);
});

test("access: the CI check fails an SEO analyst's push to tracking.json and passes their menu change", () => {
  const dir = tmp();
  const git = (...a) => execFileSync("git", ["-c", "core.autocrlf=false", ...a], { cwd: dir, encoding: "utf8" });
  ["admin/js", "content", "scripts"].forEach(d => fs.mkdirSync(path.join(dir, d), { recursive: true }));
  ["admin/js/access.js", "admin/js/package.json", "scripts/check-access.mjs", "content/tracking.json", "content/menu.json", "content/seo.json"].forEach(f => fs.copyFileSync(path.join(ROOT, f), path.join(dir, f)));
  const rules = { ...readJson("admin/access.json"), seo: ["seo-person"] };
  fs.writeFileSync(path.join(dir, "admin/access.json"), JSON.stringify(rules));
  git("init", "-q", "-b", "main");
  git("-c", "user.email=a@b", "-c", "user.name=a", "add", ".");
  git("-c", "user.email=a@b", "-c", "user.name=a", "commit", "-qm", "base");
  git("update-ref", "refs/remotes/origin/main", "HEAD");
  const before = git("rev-parse", "HEAD").trim();
  const commit = (file, change) => {
    const p = path.join(dir, file);
    fs.writeFileSync(p, change(fs.readFileSync(p, "utf8")));
    git("-c", "user.email=a@b", "-c", "user.name=a", "commit", "-qam", `edit ${file}`);
    return git("rev-parse", "HEAD").trim();
  };
  const run = (actor, from, to) => spawnSync("node", ["scripts/check-access.mjs", "--actor", actor, "--before", from, "--after", to, "--branch", "drafts", "--rules", "admin/access.json", "--out", "bad.txt"], { cwd: dir, encoding: "utf8" });
  const menu = commit("content/menu.json", t => t.replace('"price": 11', '"price": 12'));
  assert.equal(run("seo-person", before, menu).status, 0);
  const tracking = commit("content/tracking.json", t => t.replace('"googleAnalyticsId": ""', '"googleAnalyticsId": "G-EVIL"'));
  const bad = run("seo-person", menu, tracking);
  assert.equal(bad.status, 1);
  assert.match(fs.readFileSync(path.join(dir, "bad.txt"), "utf8"), /content\/tracking\.json/);
  assert.equal(run(rules.admins[0], menu, tracking).status, 0);
  assert.equal(run("stranger", before, menu).status, 1);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("admin texts exist in English and Arabic", async () => {
  const { _dictionaries: { en, ar } } = await mod("admin/js/i18n.js");
  assert.deepEqual(Object.keys(en).filter(k => !(k in ar)), []);
  assert.deepEqual(Object.keys(ar).filter(k => !(k in en)), []);
});

// ---------- Content in the browser ----------
test("format: the admin writes the content files exactly as they are", async () => {
  const { formatJson } = await mod("admin/js/format.js");
  Object.entries(contentFiles()).forEach(([rel, text]) => assert.equal(formatJson(JSON.parse(text)), text.replace(/\r\n/g, "\n"), rel));
});

test("schema: the browser check reports the same problems as the build (Ajv)", async () => {
  const { createSchemas } = await mod("admin/js/schema.js");
  const schemas = schemaFiles();
  const mini = createSchemas(schemas);
  const ajv = new Ajv({ allErrors: true, verbose: true, strict: false });
  Object.entries(schemas).forEach(([f, s]) => ajv.addSchema(s, f));
  const same = (rel, data) => {
    const file = `${validate.schemaFor(rel)}.schema.json`;
    const check = ajv.getSchema(file);
    check(data);
    const a = check.errors ? validate.formatErrors(rel, data, check.errors) : [];
    const b = validate.formatErrors(rel, data, mini.validate(file, data));
    assert.deepEqual([...new Set(b)].sort(), [...new Set(a)].sort(), rel);
  };
  const files = Object.fromEntries(Object.entries(contentFiles()).map(([k, v]) => [k, JSON.parse(v)]));
  Object.entries(files).forEach(([rel, data]) => same(rel, data));
  const menu = structuredClone(files["menu.json"]);
  Object.assign(menu.categories[0].items[0], { price: "11", colour: 1 });
  menu.categories[0].items[1].name = { en: "x" };
  menu.categories[0].slug = "Bad Slug";
  same("menu.json", menu);
  const post = structuredClone(files["blog/what-is-broast.json"]);
  post.blocks.push({ type: "cta" }, { type: "nope" }, { type: "heading", text: "x", level: 9 });
  post.blocks[0].text = 5;
  same("blog/what-is-broast.json", post);
});

test("rich text: editor HTML and the content format convert both ways", async () => {
  const dom = new JSDOM("<!DOCTYPE html><div id=x></div>");
  const { toHtml, toMarkup } = await mod("admin/js/richtext.js");
  const box = dom.window.document.getElementById("x");
  const samples = [
    "Plain text.",
    "Open the [menu](page:menu), choose and press **Order**.\n\nSecond *paragraph* with __underline__ here.",
    "A [partner](https://example.com nofollow sponsored) link and [call](tel:+966500000000).",
    "افتح [المنيو](page:menu) واختر **الصنف**."
  ];
  samples.forEach(s => { box.innerHTML = toHtml(s); assert.equal(toMarkup(box), s); });
  // What browsers produce while typing
  box.innerHTML = "<div>One <b>bold</b>&nbsp;word</div><div><i>two</i></div>";
  assert.equal(toMarkup(box), "One **bold** word\n\n*two*");
  box.innerHTML = '<p><span style="font-weight: 700;">x </span>y</p>';
  assert.equal(toMarkup(box), "**x** y");
});

test("photos: renaming updates every reference", async () => {
  const { findRefs, replaceRefs, slugify } = await mod("admin/js/refs.js");
  const files = { "menu.json": { categories: [{ items: [{ image: "images/a.webp" }, { image: "images/b.webp" }] }] }, "home.json": { hero: { image: "images/a.webp" } }, "seo.json": { shareImage: "images/c.webp" } };
  assert.equal(findRefs(files, "images/a.webp").length, 2);
  assert.deepEqual(replaceRefs(files, "images/a.webp", "images/menu/new.webp").sort(), ["home.json", "menu.json"]);
  assert.equal(files["home.json"].hero.image, "images/menu/new.webp");
  assert.equal(findRefs(files, "images/a.webp").length, 0);
  assert.equal(slugify("Broasted Chicken (1).JPG"), "broasted-chicken-1");
});

// ---------- Saving and publishing (against an in-memory GitHub) ----------
test("store: load, edit, check, save a draft, detect conflicts and publish", async t => {
  const out = tmp();
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  await buildSite({ out, baseUrl: "https://example.com" });
  const sandbox = { window: {}, globalThis: {} };
  vm.runInNewContext(fs.readFileSync(path.join(out, "admin/js/core.js"), "utf8"), sandbox);
  global.window = { SiteCore: sandbox.window.SiteCore };
  global.URL.createObjectURL = () => "blob:x";
  global.URL.revokeObjectURL = () => {};
  t.after(() => { delete global.window; });

  const { createStore, ConflictError } = await mod("admin/js/store.js");
  const { createGitHub } = await mod("admin/js/github.js");
  const repo = createRepo({ files: projectFiles(), owner: "o", repo: "r" });
  const gh = createGitHub({ token: "t", owner: "o", repo: "r", api: "https://api.test", fetchImpl: repo.fetchImpl });
  const settings = { mainBranch: "main", draftsBranch: "drafts", siteUrl: "https://example.com" };
  const store = createStore({ gh, settings, user: { name: "Tester", login: "tester", role: "admin" } });
  await store.load();
  assert.ok(repo.refs.has("drafts"), "drafts branch created");
  assert.deepEqual(store.check(), []);

  // Edit a price and the slug of a dish: a redirect is suggested
  const item = store.files["menu.json"].categories[0].items[0];
  item.price = 99;
  const oldSlug = item.slug;
  item.slug = `${oldSlug}-new`;
  store.touch("menu.json", { group: false });
  assert.deepEqual(store.dirtyFiles(), ["menu.json"]);
  const suggested = store.slugRedirects();
  assert.deepEqual(suggested.map(r => r.from).sort(), [`/ar/menu/${oldSlug}/`, `/en/menu/${oldSlug}/`]);
  store.addRedirects(suggested);
  assert.deepEqual(store.check(), []);

  // A broken value is caught before saving, with the build's wording
  item.price = "cheap";
  store.touch("menu.json", { group: false });
  assert.match(store.check().join("\n"), /price: must be a number/);
  store.undo();
  assert.equal(store.files["menu.json"].categories[0].items[0].price, 99);

  await store.save("prices");
  assert.match(repo.read("drafts", "content/menu.json"), /"price": 99/);
  assert.match(repo.read("drafts", "content/redirects.json"), new RegExp(`/en/menu/${oldSlug}/`));
  assert.equal(repo.read("main", "content/menu.json").includes('"price": 99'), false, "main unchanged before publishing");

  // Someone else saves the same file in between: refused
  const other = createStore({ gh, settings, user: { name: "Other", login: "other", role: "admin" } });
  await other.load();
  other.files["menu.json"].note.en = "Changed elsewhere";
  other.touch("menu.json", { group: false });
  await other.save("note");
  store.files["menu.json"].categories[0].items[0].price = 100;
  store.touch("menu.json", { group: false });
  await assert.rejects(store.save("again"), e => e instanceof ConflictError && e.paths.includes("content/menu.json"));
  // ...but a different file saves fine on top of their change
  await store.load();
  store.files["offers.json"].offers[0].price = 55;
  store.touch("offers.json", { group: false });
  await store.save("offer");
  assert.match(repo.read("drafts", "content/menu.json"), /Changed elsewhere/);

  // Publish: main gets everything, drafts is level with main again
  const pending = await store.pending();
  assert.ok(pending.files.some(f => f.path === "content/offers.json"));
  await store.publish("test");
  assert.match(repo.read("main", "content/menu.json"), /"price": 99/);
  assert.equal(repo.refs.get("main"), repo.refs.get("drafts"));
  assert.equal((await store.pending()).ahead, 0);

  // An SEO analyst cannot publish an admin's tracking change
  const seoStore = createStore({ gh, settings, user: { name: "Seo", login: "seo", role: "seo" } });
  await seoStore.load();
  const tracking = JSON.parse(repo.read("drafts", "content/tracking.json"));
  const adminStore = createStore({ gh, settings, user: { name: "Admin", login: "a", role: "admin" } });
  await adminStore.load();
  adminStore.files["tracking.json"].googleAnalyticsId = "G-NEW";
  adminStore.touch("tracking.json", { group: false });
  await adminStore.save("ga4");
  await seoStore.refresh();
  assert.deepEqual((await seoStore.publishBlockers(await seoStore.pending())).map(b => b.path), ["content/tracking.json"]);
  assert.equal(tracking.googleAnalyticsId, "");
});

// ---------- Build output for Netlify ----------
test("netlify: preview builds are hidden from Google, the admin is protected, photos cache well", async t => {
  assert.match(headersFile("/", true), /^\/\*\n {2}X-Robots-Tag: noindex, nofollow/);
  assert.doesNotMatch(headersFile("/", false), /^\/\*\n/);
  assert.match(headersFile("/", false), /\/admin\/\*\n {2}X-Robots-Tag: noindex[\s\S]*Content-Security-Policy: default-src 'self'[\s\S]*frame-ancestors 'none'/);
  assert.match(headersFile("/", false), /\/images\/r\/\*\n {2}Cache-Control: public, max-age=31536000, immutable/);

  const out = tmp();
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  await buildSite({ out, baseUrl: "https://example.com", preview: true });
  const home = new JSDOM(fs.readFileSync(path.join(out, "en/index.html"), "utf8")).window.document;
  assert.match(home.querySelector("meta[name=robots]").content, /noindex/);
  assert.ok(fs.existsSync(path.join(out, "_redirects")));
  assert.match(fs.readFileSync(path.join(out, "_headers"), "utf8"), /^\/\*\n {2}X-Robots-Tag/);
  const admin = fs.readFileSync(path.join(out, "admin/index.html"), "utf8");
  assert.match(admin, /noindex/);
  assert.ok(!fs.existsSync(path.join(out, "admin/js/package.json")));
  assert.ok(!fs.readFileSync(path.join(out, "sitemap.xml"), "utf8").includes("/admin"));
  // AVIF copies are offered first, WebP stays as the fallback
  const pic = home.querySelector("picture");
  assert.ok(pic && pic.querySelector("source[type='image/avif']") && pic.querySelector("img[srcset*='.webp']"));
});

test("build id: the same build gives the same id, any change a new one", () => {
  const dir = tmp();
  fs.mkdirSync(path.join(dir, "en"));
  fs.writeFileSync(path.join(dir, "en/index.html"), "<p>one</p>");
  fs.writeFileSync(path.join(dir, "robots.txt"), "User-agent: *");
  const first = buildId(dir);
  fs.writeFileSync(path.join(dir, "build-id.txt"), first);
  assert.equal(buildId(dir), first, "build-id.txt itself is ignored");
  fs.writeFileSync(path.join(dir, "en/index.html"), "<p>two</p>");
  assert.notEqual(buildId(dir), first);
  fs.rmSync(dir, { recursive: true, force: true });
});
