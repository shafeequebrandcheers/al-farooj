/* =========================================================
   VAULT - admin login without a server
   Each user's GitHub token is stored encrypted (AES-GCM) in
   admin/vault.json. The key comes from username + password
   (PBKDF2-SHA256), so only the right login can decrypt it.
   The file is public: a long password is what keeps it safe.
   Works in the browser and in Node (npm run admin:vault).
   ========================================================= */
export const ITERATIONS = 600000;
const subtle = globalThis.crypto.subtle;
const enc = new TextEncoder();
const dec = new TextDecoder();

const toB64 = bytes => { let s = ""; new Uint8Array(bytes).forEach(b => { s += String.fromCharCode(b); }); return btoa(s); };
const fromB64 = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
const clean = username => String(username || "").trim().toLowerCase();

// Users are looked up by a hash of the username, so names are not readable in the file
export async function userId(username) {
  const hash = await subtle.digest("SHA-256", enc.encode(`alfurooj-admin:${clean(username)}`));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function keyFor(username, password, salt, iterations) {
  const base = await subtle.importKey("raw", enc.encode(`${clean(username)}\n${password}`), "PBKDF2", false, ["deriveKey"]);
  return subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

// payload: { token, role: "admin" | "seo", login (GitHub username), name }
export async function encryptUser(username, password, payload, iterations = ITERATIONS) {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFor(username, password, salt, iterations);
  const data = await subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(JSON.stringify(payload)));
  return { id: await userId(username), iterations, salt: toB64(salt), iv: toB64(iv), data: toB64(data) };
}

// Returns the payload, or null for a wrong username or password
export async function unlock(vault, username, password) {
  const id = await userId(username);
  const entry = ((vault && vault.users) || []).find(u => u.id === id);
  if (!entry) {
    // Same amount of work as a real attempt, so timing does not reveal valid usernames
    await keyFor(username, password, new Uint8Array(16), ITERATIONS).catch(() => null);
    return null;
  }
  try {
    const key = await keyFor(username, password, fromB64(entry.salt), entry.iterations || ITERATIONS);
    const plain = await subtle.decrypt({ name: "AES-GCM", iv: fromB64(entry.iv) }, key, fromB64(entry.data));
    return JSON.parse(dec.decode(plain));
  } catch (e) {
    return null;
  }
}
