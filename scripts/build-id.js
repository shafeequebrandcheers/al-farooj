#!/usr/bin/env node
/* =========================================================
   BUILD ID - a fingerprint of everything in dist/
   Written to dist/build-id.txt. The deploy workflow compares it
   with the live site and skips the production deploy when
   nothing changed (each Netlify production deploy uses credits).
     node scripts/build-id.js dist
   ========================================================= */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function buildId(dir) {
  const hash = crypto.createHash("sha256");
  const files = [];
  (function walk(sub) {
    fs.readdirSync(path.join(dir, sub), { withFileTypes: true }).forEach(e => {
      const rel = sub ? `${sub}/${e.name}` : e.name;
      if (e.isDirectory()) walk(rel);
      else if (rel !== "build-id.txt") files.push(rel);
    });
  })("");
  files.sort().forEach(f => { hash.update(`${f}\0`); hash.update(fs.readFileSync(path.join(dir, f))); hash.update("\0"); });
  return hash.digest("hex").slice(0, 32);
}

if (require.main === module) {
  const dir = path.resolve(process.argv[2] || "dist");
  const id = buildId(dir);
  fs.writeFileSync(path.join(dir, "build-id.txt"), `${id}\n`);
  console.log(id);
}
module.exports = { buildId };
