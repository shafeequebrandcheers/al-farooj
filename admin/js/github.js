/* =========================================================
   GITHUB - the small part of the GitHub REST API the admin uses
   Reads and writes the repository with the logged-in user's
   token. One save = one commit (blobs -> tree -> commit -> ref).
   ========================================================= */
const enc = new TextEncoder();
const dec = new TextDecoder();

export class GitHubError extends Error {
  constructor(status, message, body) { super(message); this.status = status; this.body = body; }
}

export const b64ToBytes = text => Uint8Array.from(atob(text.replace(/\s/g, "")), c => c.charCodeAt(0));
export const bytesToB64 = bytes => { let s = ""; const a = new Uint8Array(bytes); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
export const textToB64 = text => bytesToB64(enc.encode(text));

export function createGitHub({ token, owner, repo, api = "https://api.github.com", fetchImpl = (...a) => fetch(...a) }) {
  const base = `${api.replace(/\/+$/, "")}/repos/${owner}/${repo}`;

  async function call(method, path, body, { allow = [] } = {}) {
    const res = await fetchImpl(path.startsWith("http") ? path : path.startsWith("/user") ? `${api}${path}` : `${base}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store"
    });
    if (allow.includes(res.status)) return { status: res.status, data: res.status === 204 ? null : await res.json().catch(() => null) };
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new GitHubError(res.status, data.message || `GitHub error ${res.status}`, data);
    }
    return { status: res.status, data: res.status === 204 ? null : await res.json() };
  }
  const get = async (path, opts) => (await call("GET", path, null, opts)).data;

  return {
    user: () => get("/user"),
    repoInfo: () => get(""),

    // Branch head commit sha, or null when the branch does not exist
    async headOf(branch) {
      const r = await call("GET", `/git/ref/heads/${encodeURIComponent(branch)}`, null, { allow: [404] });
      return r.status === 404 ? null : r.data.object.sha;
    },
    createBranch: (branch, sha) => call("POST", "/git/refs", { ref: `refs/heads/${branch}`, sha }),
    // force: false = refused when someone else saved in between
    async moveBranch(branch, sha) {
      const r = await call("PATCH", `/git/refs/heads/${encodeURIComponent(branch)}`, { sha, force: false }, { allow: [409, 422] });
      return r.status === 200;
    },
    commit: sha => get(`/git/commits/${sha}`),
    tree: sha => get(`/git/trees/${sha}?recursive=1`),
    async blobText(sha) { const b = await get(`/git/blobs/${sha}`); return dec.decode(b64ToBytes(b.content)); },
    async blobBytes(sha) { const b = await get(`/git/blobs/${sha}`); return b64ToBytes(b.content); },

    // changes: [{ path, text }] or [{ path, bytes }] or [{ path, delete: true }]
    async commitChanges({ parent, baseTree, changes, message }) {
      const entries = [];
      for (const c of changes) {
        if (c.delete) entries.push({ path: c.path, mode: "100644", type: "blob", sha: null });
        else if (c.bytes) {
          const blob = (await call("POST", "/git/blobs", { content: bytesToB64(c.bytes), encoding: "base64" })).data;
          entries.push({ path: c.path, mode: "100644", type: "blob", sha: blob.sha });
        } else if (c.sha) entries.push({ path: c.path, mode: "100644", type: "blob", sha: c.sha });
        else entries.push({ path: c.path, mode: "100644", type: "blob", content: c.text });
      }
      const tree = (await call("POST", "/git/trees", { base_tree: baseTree, tree: entries })).data;
      const commit = (await call("POST", "/git/commits", { message, tree: tree.sha, parents: [parent] })).data;
      return { sha: commit.sha, tree: tree.sha };
    },

    compare: (base, head) => get(`/compare/${encodeURIComponent(base)}...${encodeURIComponent(head)}`),
    // 201 merged, 204 nothing to merge, 409 conflict
    async merge(base, head, message) {
      const r = await call("POST", "/merges", { base, head, commit_message: message }, { allow: [204, 409] });
      return { status: r.status, sha: r.data && r.data.sha };
    },

    runs: query => get(`/actions/runs?${new URLSearchParams(query)}`),
    workflowRuns: (file, query) => get(`/actions/workflows/${encodeURIComponent(file)}/runs?${new URLSearchParams(query)}`),
    jobs: runId => get(`/actions/runs/${runId}/jobs`)
  };
}
