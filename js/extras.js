/* =========================================================
   EXTRAS - offer bar, favicon, structured data, analytics
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  if (typeof restaurantConfig === "undefined" || !window.I18n) return;
  const config = restaurantConfig;
  const { L } = window.I18n;

  // ---------- Offer / announcement bar (bilingual, re-rendered on language change) ----------
  const bar = document.getElementById("announcement");
  const a = config.announcement || {};
  let dismissed = false;
  function renderAnnouncement() {
    if (!L(a.text) || dismissed) return;
    document.getElementById("announcement-text").textContent = L(a.text);
    const link = document.getElementById("announcement-link");
    const href = L(a.link);
    if (href && L(a.linkLabel) && /^(#|https?:\/\/)/.test(href)) {
      link.href = window.SiteHelpers.siteHref(href);
      link.textContent = `${L(a.linkLabel)} ${document.documentElement.dir === "rtl" ? "←" : "→"}`;
      link.hidden = false;
      if (/^https?:/.test(href)) { link.target = "_blank"; link.rel = "noopener"; }
    }
    bar.hidden = false;
  }
  document.getElementById("announcement-close").addEventListener("click", () => {
    dismissed = true;
    bar.hidden = true;
    document.dispatchEvent(new Event("announcement:closed"));
  });
  renderAnnouncement();
  window.I18n.onChange(renderAnnouncement);
  window.dispatchEvent(new Event("resize")); // header height changed

  // ---------- Favicon: logo, or an emoji icon ----------
  const favicon = document.getElementById("favicon");
  if (favicon && favicon.getAttribute("href") === "data:,") {
    favicon.href = L(config.logo) || `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🍗</text></svg>')}`;
  }

  // ---------- Restaurant structured data (skipped if build.js already added it) ----------
  if (!window.SITE && !document.getElementById("ld-restaurant") && window.SiteHelpers) {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "ld-restaurant";
    script.textContent = JSON.stringify(window.SiteHelpers.restaurantSchema(config, L((config.seo || {}).siteUrl)));
    document.head.append(script);
  }

  // ---------- Tracking: GTM, GA4 and ad pixels (only IDs that are set, only after consent) ----------
  const ids = config.analytics || {};
  const id = (key, pattern) => { const v = L(ids[key]); return pattern.test(v) ? v : ""; };
  const gtm = id("googleTagManagerId", /^GTM-[A-Z0-9]+$/i);
  const ga = id("googleAnalyticsId", /^G-[A-Z0-9]+$/i);
  const ads = id("googleAdsId", /^AW-[0-9]+$/i);
  const meta = id("metaPixelId", /^[0-9]+$/);
  const snap = id("snapchatPixelId", /^[a-z0-9-]+$/i);
  const tiktok = id("tiktokPixelId", /^[A-Z0-9]+$/i);
  const anyTool = gtm || ga || ads || meta || snap || tiktok;
  let active = false;

  const load = src => { const s = document.createElement("script"); s.async = true; s.src = src; document.head.append(s); };

  function startTracking() {
    if (active || !anyTool) return;
    active = true;
    window.dataLayer = window.dataLayer || [];
    if (gtm) {
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      load(`https://www.googletagmanager.com/gtm.js?id=${gtm}`);
    }
    if (ga || ads) {
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      if (ga) window.gtag("config", ga, { language: window.I18n.lang });
      if (ads) window.gtag("config", ads);
      load(`https://www.googletagmanager.com/gtag/js?id=${ga || ads}`);
    }
    if (meta) {
      const q = window.fbq = function () { q.callMethod ? q.callMethod.apply(q, arguments) : q.queue.push(arguments); };
      window._fbq = q; q.push = q; q.loaded = true; q.version = "2.0"; q.queue = [];
      load("https://connect.facebook.net/en_US/fbevents.js");
      q("init", meta); q("track", "PageView");
    }
    if (snap) {
      const q = window.snaptr = function () { q.handleRequest ? q.handleRequest.apply(q, arguments) : q.queue.push(arguments); };
      q.queue = [];
      load("https://sc-static.net/scevent.min.js");
      q("init", snap); q("track", "PAGE_VIEW");
    }
    if (tiktok) {
      window.TiktokAnalyticsObject = "ttq";
      const q = window.ttq = window.ttq || [];
      ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie"]
        .forEach(m => { q[m] = function () { q.push([m, ...arguments]); }; });
      const src = "https://analytics.tiktok.com/i18n/pixel/events.js";
      q._i = { [tiktok]: [] }; q._i[tiktok]._u = src; q._t = { [tiktok]: Date.now() }; q._o = { [tiktok]: {} };
      load(`${src}?sdkid=${tiktok}&lib=ttq`);
      q.page();
    }
    watchMenu();
  }

  // One event name for GTM (dataLayer) and GA4, always with language and branch
  function track(name, params = {}) {
    if (!active) return;
    const data = { language: window.I18n.lang, branch: (window.SITE && window.SITE.branchName) || "not_selected", ...params };
    if (gtm) window.dataLayer.push({ event: name, ...data });
    if (ga) window.gtag("event", name, { ...data, send_to: ga });
  }

  let menuSeen = false;
  function watchMenu() {
    const menu = document.getElementById("menu");
    if (!menu || menu.hidden || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      if (menuSeen || !entries.some(e => e.isIntersecting)) return;
      menuSeen = true;
      observer.disconnect();
      track("menu_view");
    }, { rootMargin: "0px 0px -30% 0px" });
    observer.observe(menu);
  }

  document.addEventListener("click", event => {
    const link = event.target.closest("a[href], [data-lang-toggle]");
    if (!link) return;
    if (link.matches("[data-lang-toggle]")) { track("language_switch", { to: link.hreflang || window.I18n.lang }); return; }
    const card = link.closest("[data-branch]");
    const params = card ? { branch: card.dataset.branch } : {};
    if (link.dataset.item) params.item = link.dataset.item;
    const href = link.getAttribute("href");
    if (link.dataset.track) track(link.dataset.track, params);
    else if (href.includes("wa.me")) track("whatsapp_click", params);
    else if (href.startsWith("tel:")) track("phone_click", params);
  });
  window.trackLead = (type, branch) => track("generate_lead", { enquiry_type: type, ...(branch ? { branch } : {}) });

  // ---------- Consent notice (shown only when a tracking ID is set) ----------
  const CONSENT_KEY = "alfurooj-consent";
  const { t } = window.I18n;
  const savedConsent = () => { try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; } };
  function askConsent() {
    const box = document.createElement("div");
    box.className = "consent theme-dark";
    box.setAttribute("role", "region");
    const text = document.createElement("p");
    const actions = document.createElement("div");
    actions.className = "consent-actions";
    const button = (key, cls, value) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = `btn btn-sm ${cls}`; b.dataset.i18n = key; b.textContent = t(key);
      b.addEventListener("click", () => {
        try { localStorage.setItem(CONSENT_KEY, value); } catch (e) { /* ignore */ }
        box.remove();
        if (value === "yes") startTracking();
        else if (active) location.reload(); // consent withdrawn: reload without the tools
      });
      return b;
    };
    text.dataset.i18n = "consent.text"; text.textContent = t("consent.text");
    box.dataset.i18nAria = "consent.label"; box.setAttribute("aria-label", t("consent.label"));
    actions.append(button("consent.accept", "", "yes"), button("consent.decline", "btn-glass", "no"));
    box.append(text, actions);
    document.body.append(box);
  }
  if (anyTool) {
    if (ids.consentRequired === false || savedConsent() === "yes") startTracking();
    else if (savedConsent() !== "no") askConsent();
    const settings = document.getElementById("cookie-settings");
    if (settings && ids.consentRequired !== false) {
      settings.hidden = false;
      settings.addEventListener("click", () => { if (!document.querySelector(".consent")) askConsent(); });
    }
  }
});
