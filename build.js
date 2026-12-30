#!/usr/bin/env node
/* =========================================================
   BUILD COMMANDS (content is in content/*.json)
     npm run validate       check the JSON files only
     npm run build          write the website to dist/
     npm run preview        build and open a local copy
     npm run launch-check   fail while anything is unconfirmed
   Options: --base-url https://www.example.com   --out folder
            --preview (staging copy: never indexed by Google)
            --hosting github (use this host instead of the one in seo.json)
   ========================================================= */
const path = require("path");
const { prepare, buildSite, ROOT } = require("./src/build/site.js");
const { ContentError } = require("./src/build/load.js");

const argv = process.argv.slice(2);
const has = name => argv.includes(`--${name}`);
const value = name => (has(name) ? argv[argv.indexOf(`--${name}`) + 1] || "" : "");

(async () => {
  const options = { baseUrl: value("base-url"), content: value("content") ? path.resolve(value("content")) : undefined, hosting: value("hosting") };
  if (has("check")) {
    prepare(options);
    console.log("✓ All content files are valid");
    return;
  }
  const result = await buildSite({ ...options, preview: has("preview"), out: path.resolve(ROOT, value("out") || "dist") });
  console.log(`✓ Built ${result.files} pages (${result.pages} pages, English + Arabic)`);
  result.warnings.forEach(w => console.log(`  ! ${w}`));
  if (result.blockers.length) console.log(`\nBefore launch:\n${result.blockers.map(b => `  - ${b}`).join("\n")}`);
  if (has("strict") && result.blockers.length) { console.error("\n✗ Not ready to launch."); process.exitCode = 1; }
})().catch(error => {
  if (error instanceof ContentError) console.error(`✗ ${error.problems.length} problem(s) found:\n${error.problems.map(p => `  - ${p}`).join("\n")}`);
  else console.error(error);
  process.exitCode = 1;
});
