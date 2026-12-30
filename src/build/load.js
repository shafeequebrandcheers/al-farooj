/* =========================================================
   LOAD - reads content/*.json and joins it into one object
   Also fills in what is derived, so each fact is typed once:
     - signature dishes take their price from the menu
     - opening-hours text comes from days / open / close
   ========================================================= */
const fs = require("fs");
const path = require("path");

class ContentError extends Error {
  constructor(problems) { super(problems.join("\n")); this.problems = problems; }
}

function parse(text, file) {
  try { return JSON.parse(text.replace(/^\uFEFF/, "")); } catch (error) {
    const at = Number((error.message.match(/position (\d+)/) || [])[1]);
    const where = Number.isNaN(at) ? "" : ` near line ${text.slice(0, at).split("\n").length}`;
    throw new ContentError([`${file}: the file is not valid JSON${where}. Check for a missing or extra comma, quote or bracket.`]);
  }
}

// { "menu.json": {...}, "pages/about.json": {...}, ... }
function readFiles(dir) {
  const files = {};
  (function walk(sub) {
    fs.readdirSync(path.join(dir, sub), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).forEach(entry => {
      const rel = sub ? `${sub}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(rel);
      else if (entry.name.endsWith(".json")) files[rel] = parse(fs.readFileSync(path.join(dir, rel), "utf8"), rel);
    });
  })("");
  return files;
}

// ---------- Opening hours ----------
const DAY_NAMES = {
  en: { Mo: "Monday", Tu: "Tuesday", We: "Wednesday", Th: "Thursday", Fr: "Friday", Sa: "Saturday", Su: "Sunday" },
  ar: { Mo: "الاثنين", Tu: "الثلاثاء", We: "الأربعاء", Th: "الخميس", Fr: "الجمعة", Sa: "السبت", Su: "الأحد" }
};
const clock = (time, lang) => {
  const [h, m] = time.split(":").map(Number);
  const half = lang === "ar" ? (h < 12 ? "ص" : "م") : h < 12 ? "AM" : "PM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${half}`;
};
const bilingual = make => ({ en: make("en"), ar: make("ar") });
const hoursText = h => ({
  day: bilingual(lang => h.days.split("-").map(d => DAY_NAMES[lang][d]).join(" – ")),
  time: bilingual(lang => `${clock(h.open, lang)} – ${clock(h.close, lang)}`)
});

const meta = ({ $schema, status, toConfirm, review, ...rest }) => rest;
const inFolder = (files, folder) => Object.keys(files).filter(f => f.startsWith(`${folder}/`)).map(f => meta(files[f]));

// Joins validated files into the object used by the builder
function assemble(files) {
  const file = name => meta(files[name]);
  const { enquiry, whatsappButton, whatsappGreeting, whatsappOrderMessage, ...site } = file("site.json");
  const { hero, features, signature, ...home } = file("home.json");
  const { note, categories } = file("menu.json");
  const items = new Map(categories.flatMap(c => c.items).map(i => [i.id, i]));
  const { content: about, ...aboutPage } = file("pages/about.json");
  const { content: catering, ...cateringPage } = file("pages/catering.json");
  return {
    ...site, hero, features,
    signatureDishes: signature.map(({ item, ...own }) => ({ ...items.get(item), ...own, slug: undefined, id: undefined })),
    offers: file("offers.json").offers,
    menu: categories, menuNote: note, about,
    gallery: file("gallery.json").photos,
    testimonials: file("reviews.json").reviews,
    catering,
    branches: file("branches.json").branches.map(b => ({ ...b, hours: b.hours.map(hoursText), schemaHours: b.hours.map(h => `${h.days} ${h.open}-${h.close}`) })),
    enquiry, whatsappButton, whatsappGreeting, whatsappOrderMessage,
    analytics: file("tracking.json"),
    seo: { ...file("seo.json"), redirects: file("redirects.json").redirects },
    pages: {
      home, menu: file("pages/menu.json"), offers: file("pages/offers.json"), about: aboutPage, catering: cateringPage,
      branches: file("pages/branches.json"), blog: file("pages/blog.json"), contact: file("pages/contact.json"),
      faq: file("pages/faq.json"), privacy: file("pages/privacy.json")
    },
    media: Object.fromEntries(((files["media.json"] || {}).media || []).map(m => [m.file, m])),
    landingPages: inFolder(files, "landing"),
    blog: { posts: inFolder(files, "blog") }
  };
}

// Files that still need the client (status) or an Arabic check (review)
function openQuestions(files) {
  const unpublished = f => /^(blog|landing)\//.test(f) && files[f].published !== true;
  const entries = Object.entries(files).filter(([f]) => !unpublished(f));
  return {
    unconfirmed: entries.filter(([, d]) => d.status === "placeholder").map(([f, d]) => `${f}: ${(d.toConfirm || ["content not confirmed"]).join("; ")}`),
    review: entries.filter(([, d]) => d.review && Object.keys(d.review).length).map(([f, d]) => `${f} (${Object.keys(d.review).length})`)
  };
}

module.exports = { ContentError, readFiles, assemble, openQuestions, interfaceTexts: files => ({ en: files["i18n/en.json"].texts, ar: files["i18n/ar.json"].texts }) };
