/* =========================================================
   IMAGES - resized WebP copies for responsive srcset
   Results are cached in node_modules/.cache so only new or
   changed photos are processed again.
   ========================================================= */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const WIDTHS = [320, 640, 960];

module.exports = async function buildVariants(root, dist, files) {
  let sharp;
  try { sharp = require("sharp"); } catch (e) { return { variants: {}, warning: "sharp is not installed: no resized images (run npm install)." }; }
  const cache = path.join(root, "node_modules", ".cache", "site-images");
  fs.mkdirSync(cache, { recursive: true });
  fs.mkdirSync(path.join(dist, "images", "r"), { recursive: true });
  const variants = {};
  // One photo at a time: sharp already uses several threads per photo
  for (const file of files) {
    const data = fs.readFileSync(path.join(root, file));
    const { width, height } = await sharp(data).metadata();
    const hash = crypto.createHash("sha1").update(data).digest("hex").slice(0, 10);
    const base = file.replace(/^images\//, "").replace(/\.\w+$/, "").replace(/\//g, "-");
    const v = [];
    for (const w of WIDTHS.filter(w => w < width * 0.9)) {
      const cached = path.join(cache, `${hash}-${w}.webp`);
      if (!fs.existsSync(cached)) await sharp(data).resize({ width: w }).webp({ quality: 76 }).toFile(cached);
      // Skip copies that are not actually smaller than the original
      if (fs.statSync(cached).size >= data.length) continue;
      const out = `images/r/${base}-${w}-${hash.slice(0, 6)}.webp`;
      fs.copyFileSync(cached, path.join(dist, out));
      v.push([w, out]);
    }
    variants[file] = { w: width, h: height, v };
  }
  return { variants };
};
