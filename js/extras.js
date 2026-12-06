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
      link.href = href;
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
  if (!document.getElementById("ld-restaurant") && window.SiteHelpers) {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "ld-restaurant";
    script.textContent = JSON.stringify(window.SiteHelpers.restaurantSchema(config, L((config.seo || {}).siteUrl)));
    document.head.append(script);
  }

  // ---------- Google Analytics 4 (only when an ID is set) ----------
  const gaId = L((config.analytics || {}).googleAnalyticsId);
  if (/^G-[A-Z0-9]+$/i.test(gaId)) {
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.append(tag);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", gaId, { language: window.I18n.lang });

    document.addEventListener("click", event => {
      const link = event.target.closest("a[href], [data-lang-toggle]");
      if (!link) return;
      if (link.matches("[data-lang-toggle]")) { window.gtag("event", "language_switch", { to: window.I18n.lang === "ar" ? "en" : "ar" }); return; }
      const href = link.getAttribute("href");
      if (href.includes("wa.me")) window.gtag("event", "whatsapp_click", { link_text: link.textContent.trim().slice(0, 60) });
      else if (href.startsWith("tel:")) window.gtag("event", "phone_click");
      else if (/maps\.google|google\.[a-z.]+\/maps/.test(href)) window.gtag("event", "directions_click");
    });
  }

  window.trackLead = type => {
    if (typeof window.gtag === "function") window.gtag("event", "generate_lead", { enquiry_type: type, language: window.I18n.lang });
  };
});
