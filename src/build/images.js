/* =========================================================
   IMAGES - resized WebP and AVIF copies for responsive srcset
   AVIF is offered first (smaller); browsers without it use WebP.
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
    const v = [], a = [];
    const copy = async (w, format, list) => {
      const cached = path.join(cache, `${hash}-${w}.${format}`);
      if (!fs.existsSync(cached)) {
        const resized = sharp(data).resize({ width: w });
        await (format === "avif" ? resized.avif({ quality: 52, effort: 2 }) : resized.webp({ quality: 76 })).toFile(cached);
      }
      // Skip copies that are not actually smaller than the original
      if (fs.statSync(cached).size >= data.length) return;
      const out = `images/r/${base}-${w}-${hash.slice(0, 6)}.${format}`;
      fs.copyFileSync(cached, path.join(dist, out));
      list.push([w, out]);
    };
    const raster = !/\.svg$/i.test(file);
    for (const w of WIDTHS.filter(w => w < width * 0.9)) {
      await copy(w, "webp", v);
      if (raster) await copy(w, "avif", a);
    }
    // Full-size AVIF too, so large screens also get the smaller format
    if (raster && a.length) await copy(width, "avif", a);
    variants[file] = { w: width, h: height, v, a };
  }
  return { variants };
};
