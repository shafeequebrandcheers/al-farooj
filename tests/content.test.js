// Typical editing mistakes must give a clear message
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { readFiles, assemble } = require("../src/build/load.js");
const validate = require("../src/build/validate.js");
const prepareRedirects = require("../src/build/redirects.js");
const { isOpenNow, isAvailable } = require("../src/shared/helpers.js");

const ROOT = path.join(__dirname, "..");
const load = () => readFiles(path.join(ROOT, "content"));
const problemsAfter = change => { const files = load(); change(files); return validate(files, ROOT).join("\n"); };
const firstItem = files => files["menu.json"].categories[0].items[0];

test("the current content is valid", () => assert.deepEqual(validate(load(), ROOT), []));

const mistakes = [
  ["price in quotes", f => { firstItem(f).price = "11"; }, /menu\.json: .*"2-piece-broast" > price: must be a number without quotes/],
  ["missing Arabic", f => { delete firstItem(f).name.ar; }, /the Arabic text \("ar"\) is missing/],
  ["misspelled field", f => { firstItem(f).desciption = "x"; }, /"desciption" is not a known field\. Did you mean "description"\?/],
  ["no price", f => { delete firstItem(f).price; }, /needs a "price" or "sizes"/],
  ["missing photo", f => { firstItem(f).image = "images/none.webp"; }, /the file "images\/none\.webp" does not exist/],
  ["repeated id", f => { f["menu.json"].categories[0].items[1].id = firstItem(f).id; }, /is used by two items/],
  ["unknown signature dish", f => { f["home.json"].signature[0].item = "4-piece-brost"; }, /no menu item with id "4-piece-brost"\. Did you mean "4-piece-broast"\?/],
  ["bad slug", f => { firstItem(f).slug = "Two Pieces"; }, /"Two Pieces" is not in the right format/],
  ["bad opening time", f => { f["branches.json"].branches[0].hours[0].open = "11am"; }, /"11am" is not in the right format/],
  ["impossible date", f => { f["offers.json"].offers[0].endDate = "2027-02-30"; }, /"2027-02-30" is not a real date/],
  ["unknown block", f => { f["pages/privacy.json"].blocks[0].type = "headline"; }, /must be one of: "heading"/],
  ["wrong WhatsApp number", f => { f["site.json"].contact.whatsapp = "+966 5"; }, /whatsapp: "\+966 5" is not in the right format/],
  ["missing label", f => { delete f["i18n/ar.json"].texts["nav.menu"]; }, /i18n\/ar\.json: the text "nav\.menu" is missing/],
  ["missing file", f => { delete f["offers.json"]; }, /offers\.json: the file is missing/]
];
mistakes.forEach(([name, change, message]) => test(`mistake: ${name}`, () => assert.match(problemsAfter(change), message)));

test("each fact is stored once", () => {
  const files = load();
  files["menu.json"].categories.flatMap(c => c.items).find(i => i.id === "4-piece-broast").price = 23;
  const config = assemble(files);
  assert.equal(config.signatureDishes[0].price, 23);
  assert.deepEqual(config.branches[0].hours[0], { day: { en: "Saturday – Thursday", ar: "السبت – الخميس" }, time: { en: "11:00 AM – 2:00 AM", ar: "11:00 ص – 2:00 ص" } });
});

test("redirects: loops, dead ends and existing pages are refused", () => {
  const run = list => prepareRedirects(list, new Map([["en/menu/", 1]]), { warn() {}, fileExists: () => false });
  assert.deepEqual(run([{ from: "/en/old", to: "/en/menu/" }]), [{ from: "/en/old/", to: "/en/menu/", type: 301 }]);
  assert.throws(() => run([{ from: "/a/", to: "/b/" }, { from: "/b/", to: "/a/" }]), /loop/);
  assert.throws(() => run([{ from: "/a/", to: "/nowhere/" }]), /no page exists/);
  assert.throws(() => run([{ from: "/en/menu/", to: "/en/menu/" }]), /already exists/);
});

test("opening hours: after midnight and holidays", () => {
  const at = (time, special) => isOpenNow(["Sa-Th 11:00-02:00", "Fr 13:30-02:00"], "Asia/Riyadh", new Date(`${time}:00+03:00`), special);
  assert.equal(at("2027-01-01T12:00"), false); // Friday before opening
  assert.equal(at("2027-01-02T01:30"), true);  // Friday night
  assert.equal(at("2027-01-02T03:00"), false);
  assert.equal(at("2027-01-02T12:00", [{ date: "2027-01-02" }]), false); // closed for a holiday
});

test("offers end after their last day", () => {
  assert.equal(isAvailable({ endDate: "2000-01-01" }), false);
  assert.equal(isAvailable({ endDate: "2999-01-01" }), true);
  assert.equal(isAvailable({ available: false }), false);
});

test("Arabic and Persian digits become 0-9", () => {
  assert.equal(require("../src/shared/helpers.js").latinDigits("+٩٦٦ ٥٠ ۱۲۳"), "+966 50 123");
});

test("page blocks: banner, underline, alignment and topics", () => {
  const { document } = new (require("jsdom").JSDOM)("").window;
  const config = assemble(load());
  const t = key => key;
  const elements = require("../src/templates/elements.js")({ document, config, lang: "en", root: "../", t, variants: {}, detailUrl: () => "" });
  const ui = require("../src/templates/content.js")({ config, lang: "en", root: "../", t, elements, linkTo: key => `/${key}/`, itemById: () => null, fail: m => { throw new Error(m); } });
  assert.match(ui.blocks([{ type: "text", text: "a __b__ c [x__y__z](page:menu)", align: "center" }]), /<p class="align-center">a <u>b<\/u> c <a href="\/menu\/">x__y__z<\/a><\/p>/);
  assert.match(ui.blocks([{ type: "hero", image: "images/hero.webp", title: "T", text: "x", label: "Go", link: "page:menu" }]), /class="banner[^]*<h2>T<\/h2>[^]*href="\/menu\/"/);
  assert.match(ui.tagList(["Broast"]), /<li>Broast<\/li>/);
  assert.match(ui.detail({ price: 5, landingPage: "page:faq", description: "d" }, "Offer", { back: "/", backLabel: "b", orderLabel: "o" }), /href="\/faq\/">offers\.more/);
});
