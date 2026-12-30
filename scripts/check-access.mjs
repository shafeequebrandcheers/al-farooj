#!/usr/bin/env node
/* =========================================================
   CHECK ACCESS - run by GitHub Actions on every push.
   Fails when someone changed files their role may not change
   (rules: admin/access.json) and lists those files so the
   workflow can put them back. GitHub tells us who pushed
   (github.actor), which a commit's author name cannot fake.
     node scripts/check-access.mjs --actor X --before SHA --after SHA
          --branch drafts --rules admin/access.json --out bad.txt
   The workflow runs this file as it is on main (trusted), not
   the pushed copy, so a push cannot switch the check off.
   ========================================================= */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { roleOf, violations } from "../admin/js/access.js";

const arg = name => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] || "" : ""; };
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const show = (ref, path) => { try { return git("show", `${ref}:${path}`); } catch (e) { return null; } };
const ZERO = /^0+$/;

const actor = arg("actor"), branch = arg("branch"), after = arg("after"), out = arg("out");
const rules = JSON.parse(fs.readFileSync(arg("rules"), "utf8"));
const role = roleOf(actor, rules);
const onMain = branch === "main";
// A new branch has no "before": compare with main
const before = !arg("before") || ZERO.test(arg("before")) ? "origin/main" : arg("before");

if (role === "admin" || role === "bot") { console.log(`✓ ${actor} is ${role}: no limits.`); process.exit(0); }

const paths = git("diff", "--name-only", "--no-renames", before, after).split("\n").filter(Boolean);
const changes = paths.map(path => ({ path, before: show(before, path), after: show(after, path), ...(onMain ? {} : { main: show("origin/main", path) }) }));
const bad = violations(role, changes, rules);

if (!bad.length) { console.log(`✓ ${actor} (${role}) changed only what this role may change (${paths.length} file(s)).`); process.exit(0); }
console.error(`✗ ${actor} (${role || "not in admin/access.json"}) changed what only an admin may change:`);
bad.forEach(b => console.error(`  - ${b.path}${b.fields ? ` (fields: ${b.fields.join(", ")})` : ""}`));
if (out) fs.writeFileSync(out, `${before}\n${bad.map(b => b.path).join("\n")}\n`);
process.exit(1);
