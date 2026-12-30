/* =========================================================
   SHARED HELPERS - used in the browser AND by build.js
   - restaurantSchema(): schema.org Restaurant structured data
   - whatsappLink(): wa.me link with a pre-filled message
   - parseHours() / isOpenNow(): "Open now" from schemaHours
   Bilingual config values ({ en, ar }) use English for search
   engines, with the Arabic brand name as alternateName.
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

  function absolute(value, siteUrl) {
    const v = pick(value);
    if (!v) return "";
    if (/^https?:\/\//i.test(v)) return v;
    return siteUrl ? `${siteUrl.replace(/\/+$/, "")}/${v.replace(/^\.?\//, "")}` : "";
  }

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
  // "#menu" stays an anchor when that section is on the page, otherwise it becomes the page address
  function siteHref(hash) {
    const site = root.SITE;
    if (!site || !/^#/.test(hash) || root.document.getElementById(hash.slice(1))) return hash;
    return site.urls[hash.slice(1)] || hash;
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

  // ---------- Structured data ----------
  function restaurantSchema(config, siteUrl) {
    const url = pick(siteUrl) || (typeof location !== "undefined" && /^https?:/.test(location.protocol) ? location.origin + location.pathname : "");
    const seo = config.seo || {};
    const contact = config.contact || {};
    const currency = pick(config.currency) || "SAR";
    const branches = arr(config.branches);
    const brandEn = pick(config.brandName, "en");
    const brandAr = pick(config.brandName, "ar");

    const images = [absolute(seo.shareImage, url), absolute(config.hero && config.hero.image, url), absolute(config.logo, url)].filter(Boolean);
    const sameAs = arr(config.social).map(s => pick(s.url)).filter(u => /^https?:\/\//i.test(u));

    const menu = arr(config.menu).length ? {
      "@type": "Menu",
      name: `${brandEn} Menu`,
      inLanguage: ["en", "ar"],
      hasMenuSection: arr(config.menu).map(section => ({
        "@type": "MenuSection",
        name: pick(section.category),
        hasMenuItem: arr(section.items).map(item => {
          const price = itemPrice(item);
          const entry = { "@type": "MenuItem", name: pick(item.name) };
          if (pick(item.description)) entry.description = pick(item.description);
          const img = absolute(item.image, url);
          if (img) entry.image = img;
          if (price) entry.offers = { "@type": "Offer", price, priceCurrency: currency };
          return entry;
        })
      }))
    } : undefined;

    function base(branch) {
      const data = {
        "@type": "Restaurant",
        name: branches.length > 1 && branch ? `${brandEn} - ${pick(branch.name)}` : brandEn,
        alternateName: brandAr && brandAr !== brandEn ? brandAr : undefined,
        description: pick(config.description),
        servesCuisine: arr(seo.cuisine),
        priceRange: pick(seo.priceRange) || undefined,
        acceptsReservations: false,
        telephone: pick((branch && branch.phone) || contact.phone) || undefined,
        email: pick(contact.email) || undefined,
        url: url || undefined,
        image: images.length ? images : undefined,
        logo: absolute(config.logo, url) || undefined,
        sameAs: sameAs.length ? sameAs : undefined,
        hasMenu: menu
      };
      if (branch) {
        data.address = {
          "@type": "PostalAddress",
          streetAddress: pick(branch.address),
          addressLocality: pick(config.city) || undefined,
          postalCode: pick(branch.postalCode) || undefined,
          addressCountry: pick(config.country) || "SA"
        };
        if (branch.geo && pick(branch.geo.lat) && pick(branch.geo.lng)) {
          data.geo = { "@type": "GeoCoordinates", latitude: pick(branch.geo.lat), longitude: pick(branch.geo.lng) };
        }
        if (arr(branch.schemaHours).length) data.openingHours = arr(branch.schemaHours);
        if (pick(branch.mapLink)) data.hasMap = pick(branch.mapLink);
      }
      Object.keys(data).forEach(key => {
        const v = data[key];
        if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) delete data[key];
      });
      return data;
    }

    if (branches.length <= 1) return { "@context": "https://schema.org", ...base(branches[0]) };
    return { "@context": "https://schema.org", "@graph": branches.map(base) };
  }

  const api = { isAvailable, siteHref, localDate, restaurantSchema, whatsappLink, itemPrice, parseHours, isOpenNow, pick };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SiteHelpers = api;
})(typeof window !== "undefined" ? window : globalThis);
