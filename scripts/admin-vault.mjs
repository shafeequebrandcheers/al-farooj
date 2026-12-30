#!/usr/bin/env node
/* =========================================================
   ADMIN USERS - adds or removes admin panel logins
     npm run admin:vault            add or replace a user
     npm run admin:vault -- remove  remove a user
     npm run admin:vault -- list    how many users there are
   Writes admin/vault.json (tokens encrypted with the password).
   Commit and push it afterwards. Also add the person's GitHub
   username to admin/access.json ("admins" or "seo").
   ========================================================= */
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { encryptUser, userId } from "../admin/js/vault.js";

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "admin", "vault.json");
const vault = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : { about: "", users: [] };
vault.about = "Admin panel logins. Each GitHub token is encrypted with its user's password (AES-GCM, PBKDF2). Manage with: npm run admin:vault";
const save = () => fs.writeFileSync(FILE, `${JSON.stringify(vault, null, 2)}\n`);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
const ask = q => new Promise(r => rl.question(q, a => r(a.trim())));
function askHidden(q) {
  return new Promise(resolve => {
    const write = rl._writeToOutput;
    rl._writeToOutput = s => { if (s.includes(q)) write.call(rl, s); else write.call(rl, "*".repeat(s.length ? 1 : 0)); };
    rl.question(q, a => { rl._writeToOutput = write; process.stdout.write("\n"); resolve(a); });
  });
}

const command = process.argv[2] || "add";
try {
  if (command === "list") console.log(`${vault.users.length} user(s). Usernames are stored only as a hash.`);
  else if (command === "remove") {
    const id = await userId(await ask("Username to remove: "));
    const before = vault.users.length;
    vault.users = vault.users.filter(u => u.id !== id);
    save();
    console.log(before === vault.users.length ? "No such user." : "Removed. Also revoke that person's GitHub token.");
  } else {
    console.log("New admin panel user. The token is a GitHub fine-grained token for this repository only (see docs/ADMIN.md).");
    const username = await ask("Username (to log in): ");
    const name = await ask("Display name: ");
    const role = (await ask("Role, admin or seo [seo]: ")).toLowerCase() || "seo";
    if (!["admin", "seo"].includes(role)) throw new Error("Role must be admin or seo.");
    const login = await ask("Their GitHub username: ");
    const token = await askHidden("GitHub token (hidden): ");
    const password = await askHidden("Password (hidden): ");
    const again = await askHidden("Password again: ");
    if (!username || !token || !password || !login) throw new Error("Username, GitHub username, token and password are all required.");
    if (password !== again) throw new Error("The passwords do not match.");
    if (password.length < 14) console.warn("! Warning: the password is shorter than 14 characters. vault.json is public, so a short password can be guessed. Use 4-5 random words.");
    const entry = await encryptUser(username, password, { token, role, login, name: name || username });
    vault.users = vault.users.filter(u => u.id !== entry.id).concat(entry);
    save();
    console.log(`✓ Saved ${name || username} (${role}). Add "${login}" to "${role === "admin" ? "admins" : "seo"}" in admin/access.json, then commit and push.`);
  }
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exitCode = 1;
} finally { rl.close(); }
