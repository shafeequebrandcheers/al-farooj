/* =========================================================
   SHARED HELPERS - used by the build AND in the browser
   - pick(): one language of a { en, ar } text
   - whatsappLink(): wa.me link with a pre-filled message
   - isOpenNow(): "Open now" from the opening hours
   - isAvailable(): offer / dish visible today?
   ========================================================= */
(function (root) {
  "use strict";

  const pick = (value, lang = "en") => {
    if (value === null || value === undefined) return "";
    if (typeof value === "number") return String(value);
    if (typeof value === "string") return value.trim();
    if (typeof value === "object" && !Array.isArray(value)) return pick(value[lang] ?? value.en ?? "", lang);
    return "";
  };
  const arr = value => (Array.isArray(value) ? value.filter(Boolean) : []);
  const digits = value => pick(value).replace(/\D/g, "");

  function whatsappLink(number, message) {
    const n = digits(number);
    if (!n) return "";
    return `https://wa.me/${n}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
  }

  // Lowest numeric price of an item (handles sizes)
  function itemPrice(item) {
    if (item.price !== undefined && item.price !== "") return pick(item.price);
    const prices = arr(item.sizes).map(s => Number(s.price)).filter(n => !isNaN(n));
    return prices.length ? String(Math.min(...prices)) : "";
  }

  // "YYYY-MM-DD" in the restaurant's time zone
  const localDate = (timeZone, date = new Date()) => {
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: timeZone || "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(date); }
    catch (e) { return date.toISOString().slice(0, 10); }
  };
  // available: false, or outside startDate / endDate
  function isAvailable(entry, timeZone) {
    if (!entry || entry.available === false) return false;
    const today = localDate(timeZone);
    return !(pick(entry.startDate) && today < pick(entry.startDate)) && !(pick(entry.endDate) && today > pick(entry.endDate));
  }
  // ---------- Opening hours ----------
  const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

  // "Sa-Th 11:00-02:00" -> { days: [5,6,0,1,2,3], open: 660, close: 120 }
  function parseHours(spec) {
    const m = pick(spec).match(/^([A-Z][a-z])(?:-([A-Z][a-z]))?\s+(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const from = DAYS.indexOf(m[1]);
    const to = m[2] ? DAYS.indexOf(m[2]) : from;
    if (from < 0 || to < 0) return null;
    const days = [];
    for (let d = from; ; d = (d + 1) % 7) { days.push(d); if (d === to) break; }
    return { days, open: +m[3] * 60 + +m[4], close: +m[5] * 60 + +m[6] };
  }

  // true / false, or null when hours are unknown
  // special: [{ date: "YYYY-MM-DD", open: "13:00", close: "02:00" }] replaces the weekly hours on that date
  function isOpenNow(specs, timeZone, now = new Date(), special = []) {
    const rules = arr(specs).map(parseHours).filter(Boolean);
    if (!rules.length) return null;
    let day, minutes;
    try {
      const parts = new Intl.DateTimeFormat("en-GB", { timeZone: timeZone || "Asia/Riyadh", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
      const get = type => (parts.find(p => p.type === type) || {}).value;
      day = DAYS.indexOf(get("weekday").slice(0, 2));
      minutes = +get("hour") * 60 + +get("minute");
    } catch (e) {
      day = (now.getDay() + 6) % 7;
      minutes = now.getHours() * 60 + now.getMinutes();
    }
    const mins = v => { const m = pick(v).match(/^(\d{1,2}):(\d{2})$/); return m ? +m[1] * 60 + +m[2] : null; };
    const on = (offset, weekday) => {
      const date = localDate(timeZone, new Date(now.getTime() + offset * 864e5));
      const s = arr(special).find(x => pick(x.date) === date);
      if (!s) return rules.filter(r => r.days.includes(weekday));
      const open = mins(s.open), close = mins(s.close);
      return open === null || close === null ? [] : [{ open, close }];
    };
    return on(0, day).some(r => minutes >= r.open && (r.close <= r.open || minutes < r.close))
      || on(-1, (day + 6) % 7).some(r => r.close <= r.open && minutes < r.close);
  }

  // Arabic and Persian digits -> 0-9
  const latinDigits = value => String(value).replace(/[٠-٩۰-۹]/g, d => d.charCodeAt(0) & 15);

  const api = { latinDigits, pick, whatsappLink, itemPrice, localDate, isAvailable, parseHours, isOpenNow };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SiteHelpers = api;
})(typeof window !== "undefined" ? window : globalThis);
