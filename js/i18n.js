/* =========================================================
   I18N - English / Arabic switching (no page reload)
   ---------------------------------------------------------
   Static text:   <span data-i18n="nav.menu">
   Attributes:    data-i18n-placeholder / data-i18n-aria / data-i18n-alt / data-i18n-title
   In scripts:    I18n.t("key", { name: "..." })   - interface strings
                  I18n.L(value)                    - config content: "text" or { en, ar }
                  I18n.onChange(fn)                - re-render when the language changes
   Language order: ?lang=ar|en  >  saved choice  >  browser language  >  English
   (the inline script in <head> applies it before first paint)
   ========================================================= */
(function () {
  "use strict";

  const STORAGE_KEY = "alfurooj-lang";
  const SUPPORTED = ["en", "ar"];
  const dict = window.I18N || {};
  const listeners = [];
  const root = document.documentElement;
  let lang = SUPPORTED.includes(root.lang) ? root.lang : "en";

  function t(key, vars) {
    let str = (dict[lang] && dict[lang][key]) ?? (dict.en && dict.en[key]) ?? key;
    if (vars) Object.keys(vars).forEach(k => { str = str.split(`{${k}}`).join(vars[k]); });
    return str;
  }

  // Resolves config values: "plain text" | { en: "...", ar: "..." } | number
  function L(value) {
    if (value === null || value === undefined) return "";
    if (typeof value === "number") return String(value);
    if (typeof value === "string") return value.trim();
    if (typeof value === "object" && !Array.isArray(value)) {
      const v = value[lang] ?? value.en ?? "";
      return typeof v === "number" ? String(v) : String(v).trim();
    }
    return "";
  }

  function applyStatic(scope = document) {
    scope.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    scope.querySelectorAll("[data-i18n-placeholder]").forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    scope.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    scope.querySelectorAll("[data-i18n-alt]").forEach(el => { el.alt = t(el.dataset.i18nAlt); });
    scope.querySelectorAll("[data-i18n-title]").forEach(el => { el.title = t(el.dataset.i18nTitle); });
    document.querySelectorAll("[data-lang-toggle]").forEach(btn => {
      btn.querySelectorAll("[lang]").forEach(s => s.classList.toggle("is-active", s.getAttribute("lang") === lang));
    });
  }

  function setDocumentLang(next) {
    lang = next;
    root.lang = next;
    root.dir = next === "ar" ? "rtl" : "ltr";
    try { localStorage.setItem(STORAGE_KEY, next); } catch (e) { /* storage blocked - ignore */ }
    // Keep ?lang= in the address bar so the current view can be shared
    try {
      const url = new URL(location.href);
      if (url.searchParams.get("lang") !== next) {
        url.searchParams.set("lang", next);
        history.replaceState(null, "", url);
      }
    } catch (e) { /* file:// or old browser - ignore */ }
  }

  function render() {
    applyStatic();
    listeners.forEach(fn => { try { fn(lang); } catch (e) { console.error(e); } });
  }

  function setLang(next, animate = true) {
    if (!SUPPORTED.includes(next) || next === lang) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!animate || reduce) { setDocumentLang(next); render(); return; }
    root.classList.add("lang-fading");
    setTimeout(() => {
      setDocumentLang(next);
      render();
      requestAnimationFrame(() => root.classList.remove("lang-fading"));
    }, 200);
  }

  document.addEventListener("click", event => {
    const toggle = event.target.closest("[data-lang-toggle]");
    if (!toggle) return;
    // Generated pages: the toggle is a normal link to the same page in the other language
    if (window.SITE) { try { localStorage.setItem(STORAGE_KEY, toggle.hreflang); } catch (e) { /* ignore */ } return; }
    setLang(lang === "ar" ? "en" : "ar");
  });

  window.I18n = {
    get lang() { return lang; },
    t, L, setLang,
    onChange(fn) { listeners.push(fn); },
    apply: applyStatic
  };

  // A shared ?lang= link counts as a choice; plain browser detection is not saved
  try { if (new URLSearchParams(location.search).get("lang") === lang) localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
  document.addEventListener("DOMContentLoaded", () => applyStatic());
})();
