/* =========================================================
   MOCK GITHUB - an in-memory repository with the part of the
   GitHub API the admin panel uses. For tests and for trying the
   admin locally without touching the real repository:
     node tests/mock-github.js        then open the printed URL
   Login there: tester / correct horse battery staple
   ========================================================= */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const sha1 = data => crypto.createHash("sha1").update(data).digest("hex");

function createRepo({ files, owner = "test-owner", repo = "test-repo", login = "shafeequebrandcheers" } = {}) {
  const blobs = new Map(), trees = new Map(), commits = new Map(), refs = new Map(), runs = [];
  const putBlob = buf => { const s = sha1(Buffer.concat([Buffer.from("blob "), buf])); blobs.set(s, buf); return s; };
  const putTree = map => { const s = sha1(JSON.stringify([...map].sort())); trees.set(s, new Map(map)); return s; };
  const putCommit = (tree, parents, message) => { const s = sha1(`${tree}${parents.join()}${message}${Math.random()}`); commits.set(s, { tree, parents, message, date: new Date().toISOString() }); return s; };
  const ancestors = sha => { const seen = new Set(), todo = [sha]; while (todo.length) { const c = todo.pop(); if (c && !seen.has(c)) { seen.add(c); todo.push(...commits.get(c).parents); } } return seen; };
  const mergeBase = (a, b) => { const A = ancestors(a); const todo = [b], seen = new Set(); while (todo.length) { const c = todo.shift(); if (A.has(c)) return c; if (!seen.has(c)) { seen.add(c); todo.push(...commits.get(c).parents); } } return null; };
  const treeOf = sha => trees.get(commits.get(sha).tree);
  const resolve = ref => (refs.has(ref) ? refs.get(ref) : commits.has(ref) ? ref : null);
  let runId = 1;
  const push = (branch, sha) => {
    refs.set(branch, sha);
    const run = { id: runId++, head_sha: sha, head_branch: branch, event: "push", status: "queued", conclusion: null, created_at: new Date().toISOString(), display_title: commits.get(sha).message.split("\n")[0], html_url: `https://github.com/${owner}/${repo}/actions/runs/${runId}`, deploys: branch === "main" };
    runs.unshift(run);
    setTimeout(() => { run.status = "in_progress"; }, 300).unref();
    setTimeout(() => { run.status = "completed"; run.conclusion = "success"; }, 1200).unref();
  };

  const initial = new Map(Object.entries(files).map(([p, buf]) => [p, putBlob(buf)]));
  refs.set("main", putCommit(putTree(initial), [], "Initial"));

  function diff(baseSha, headSha) {
    const a = treeOf(baseSha), b = treeOf(headSha);
    const out = [];
    new Set([...a.keys(), ...b.keys()]).forEach(p => {
      if (a.get(p) === b.get(p)) return;
      out.push({ filename: p, status: !a.has(p) ? "added" : !b.has(p) ? "removed" : "modified", additions: 1, deletions: a.has(p) ? 1 : 0 });
    });
    return out;
  }

  // Three-way merge by file (enough for the admin's use)
  function merge(baseSha, oursSha, theirsSha) {
    const base = treeOf(baseSha), ours = treeOf(oursSha), theirs = treeOf(theirsSha);
    const out = new Map(ours);
    for (const p of new Set([...base.keys(), ...ours.keys(), ...theirs.keys()])) {
      const b = base.get(p), o = ours.get(p), t = theirs.get(p);
      if (o === t || t === b) continue;
      if (o === b) { if (t === undefined) out.delete(p); else out.set(p, t); continue; }
      return null; // both changed the file
    }
    return out;
  }

  async function handle(method, url, body) {
    const u = new URL(url, "http://x");
    const p = u.pathname.replace(/^\/mock-api/, "");
    if (p === "/user") return [200, { login }];
    const prefix = `/repos/${owner}/${repo}`;
    if (!p.startsWith(prefix)) return [404, { message: "Not Found" }];
    const r = p.slice(prefix.length);
    let m;
    if (method === "GET" && (m = r.match(/^\/git\/ref\/heads\/(.+)$/))) { const b = decodeURIComponent(m[1]); return refs.has(b) ? [200, { object: { sha: refs.get(b) } }] : [404, { message: "Not Found" }]; }
    if (method === "POST" && r === "/git/refs") { push(body.ref.replace("refs/heads/", ""), body.sha); return [201, {}]; }
    if (method === "PATCH" && (m = r.match(/^\/git\/refs\/heads\/(.+)$/))) {
      const b = decodeURIComponent(m[1]);
      if (!body.force && refs.has(b) && !ancestors(body.sha).has(refs.get(b))) return [422, { message: "Update is not a fast forward" }];
      push(b, body.sha);
      return [200, { object: { sha: body.sha } }];
    }
    if (method === "GET" && (m = r.match(/^\/git\/commits\/(\w+)$/))) { const c = commits.get(m[1]); return c ? [200, { sha: m[1], tree: { sha: c.tree }, parents: c.parents.map(sha => ({ sha })), message: c.message }] : [404, {}]; }
    if (method === "GET" && (m = r.match(/^\/git\/trees\/(\w+)$/))) { const t = trees.get(m[1]); return t ? [200, { sha: m[1], tree: [...t].map(([path, sha]) => ({ path, type: "blob", mode: "100644", sha, size: blobs.get(sha).length })) }] : [404, {}]; }
    if (method === "GET" && (m = r.match(/^\/git\/blobs\/(\w+)$/))) { const b = blobs.get(m[1]); return b ? [200, { sha: m[1], content: b.toString("base64"), encoding: "base64" }] : [404, {}]; }
    if (method === "POST" && r === "/git/blobs") return [201, { sha: putBlob(Buffer.from(body.content, body.encoding === "base64" ? "base64" : "utf8")) }];
    if (method === "POST" && r === "/git/trees") {
      const t = new Map(body.base_tree ? trees.get(body.base_tree) : []);
      body.tree.forEach(e => { if (e.sha === null) t.delete(e.path); else t.set(e.path, e.sha || putBlob(Buffer.from(e.content, "utf8"))); });
      return [201, { sha: putTree(t) }];
    }
    if (method === "POST" && r === "/git/commits") return [201, { sha: putCommit(body.tree, body.parents, body.message) }];
    if (method === "GET" && (m = r.match(/^\/compare\/(.+)\.\.\.(.+)$/))) {
      const base = resolve(decodeURIComponent(m[1])), head = resolve(decodeURIComponent(m[2]));
      const mb = mergeBase(base, head);
      const ahead = [...ancestors(head)].filter(c => !ancestors(base).has(c));
      const behind = [...ancestors(base)].filter(c => !ancestors(head).has(c));
      return [200, { ahead_by: ahead.length, behind_by: behind.length, files: diff(mb, head), commits: ahead.reverse().map(sha => ({ sha, commit: { message: commits.get(sha).message, author: { date: commits.get(sha).date } } })) }];
    }
    if (method === "POST" && r === "/merges") {
      const base = refs.get(body.base), head = resolve(body.head);
      if (ancestors(base).has(head)) return [204, null];
      const mb = mergeBase(base, head);
      const merged = merge(mb, base, head);
      if (!merged) return [409, { message: "Merge conflict" }];
      const sha = putCommit(putTree(merged), [base, head], body.commit_message);
      push(body.base, sha);
      return [201, { sha }];
    }
    if (method === "GET" && r === "/actions/runs") { const sha = u.searchParams.get("head_sha"); return [200, { workflow_runs: runs.filter(x => !sha || x.head_sha === sha).slice(0, Number(u.searchParams.get("per_page") || 30)) }]; }
    if (method === "GET" && (m = r.match(/^\/actions\/workflows\/[^/]+\/runs$/))) { const b = u.searchParams.get("branch"); return [200, { workflow_runs: runs.filter(x => (!b || x.head_branch === b) && x.status === "completed") }]; }
    if (method === "GET" && (m = r.match(/^\/actions\/runs\/(\d+)\/jobs$/))) { const run = runs.find(x => String(x.id) === m[1]); return [200, { jobs: run && run.deploys ? [{ name: "Deploy production", conclusion: "success" }] : [] }]; }
    if (method === "GET" && r === "") return [200, { name: repo, private: true }];
    return [404, { message: `Mock: ${method} ${r} not supported` }];
  }

  // A fetch() that answers from the in-memory repository
  const fetchImpl = async (url, opts = {}) => {
    const [status, data] = await handle(opts.method || "GET", url, opts.body ? JSON.parse(opts.body) : null);
    return { status, ok: status < 300, json: async () => data };
  };
  const read = (branch, file) => { const s = treeOf(refs.get(branch)).get(file); return s ? blobs.get(s).toString("utf8") : null; };
  return { owner, repo, handle, fetchImpl, refs, runs, read, commits };
}

// The project's own files, as the repository would hold them
function projectFiles() {
  const files = {};
  const add = rel => { files[rel] = fs.readFileSync(path.join(ROOT, rel)); };
  (function walk(dir) {
    fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).forEach(e => {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(rel);
      else add(rel);
    });
  })("content");
  fs.readdirSync(path.join(ROOT, "schemas")).forEach(f => add(`schemas/${f}`));
  (function walk(dir) {
    fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).forEach(e => {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(rel); else if (!/CREDITS/.test(e.name)) add(rel);
    });
  })("images");
  add("admin/access.json");
  // Git stores text with LF line endings
  Object.keys(files).forEach(k => { if (/\.json$/.test(k)) files[k] = Buffer.from(files[k].toString("utf8").replace(/\r\n/g, "\n")); });
  return files;
}

module.exports = { createRepo, projectFiles };

// ---------- Local server: node tests/mock-github.js ----------
if (require.main === module) {
  (async () => {
    const { encryptUser } = await import("../admin/js/vault.js");
    const dist = path.join(ROOT, "dist");
    if (!fs.existsSync(path.join(dist, "admin"))) { console.error("Run npm run build first."); process.exit(1); }
    const repo = createRepo({ files: projectFiles() });
    const vault = { users: [await encryptUser("tester", "correct horse battery staple", { token: "mock-token", role: process.argv.includes("--seo") ? "seo" : "admin", login: "shafeequebrandcheers", name: "Test User" })] };
    const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".txt": "text/plain", ".xml": "application/xml" };
    const port = Number(process.env.PORT || 8790);
    http.createServer(async (req, res) => {
      if (req.url.startsWith("/mock-api/")) {
        let body = "";
        req.on("data", c => { body += c; });
        await new Promise(r => req.on("end", r));
        const [status, data] = await repo.handle(req.method, req.url, body ? JSON.parse(body) : null);
        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(data === null ? "" : JSON.stringify(data));
        return;
      }
      let file = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (file === "/admin/vault.json") { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(vault)); return; }
      if (file === "/admin/settings.json") {
        const s = JSON.parse(fs.readFileSync(path.join(dist, "admin/settings.json"), "utf8"));
        Object.assign(s, { owner: repo.owner, repo: repo.repo, previewUrl: `http://localhost:${port}/` });
        res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(s)); return;
      }
      if (file.endsWith("/")) file += "index.html";
      const full = path.join(dist, file);
      if (!full.startsWith(dist) || !fs.existsSync(full)) { res.writeHead(404); res.end("Not found"); return; }
      res.writeHead(200, { "Content-Type": types[path.extname(full)] || "application/octet-stream", "Cache-Control": "no-store" });
      fs.createReadStream(full).pipe(res);
    }).listen(port, () => console.log(`Admin with a mock GitHub: http://localhost:${port}/admin/?api=/mock-api\nLogin: tester / correct horse battery staple`));
  })();
}
