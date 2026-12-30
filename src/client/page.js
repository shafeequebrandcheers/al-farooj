/* PAGE - shared browser helpers, header, scrolling and reveal effects */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const smooth = () => (reduceMotion.matches ? "auto" : "smooth");
  const isRtl = () => document.documentElement.dir === "rtl";
  const t = (key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.split(`{${k}}`).join(v), window.SITE.texts[key] ?? key);
  window.Page = { $, reduceMotion, smooth, isRtl, t };

  // Remember the chosen language for the start page
  document.querySelectorAll("[data-lang-toggle]").forEach(a => a.addEventListener("click", () => {
    try { localStorage.setItem("alfurooj-lang", a.hreflang); } catch (e) { /* storage blocked */ }
  }));

  // Hero: play the video if there is one
  const media = $("hero-media");
  if (media && media.dataset.video && !reduceMotion.matches) {
    const img = media.querySelector("img");
    const video = document.createElement("video");
    Object.assign(video, { src: media.dataset.video, poster: img ? img.src : "", autoplay: true, muted: true, loop: true, playsInline: true });
    media.replaceChildren(video);
  }

  // Offer bar
  $("announcement-close").addEventListener("click", () => { $("announcement").hidden = true; });

  // ---------- Header ----------
  const header = $("site-header");
  const toggle = $("mobile-toggle");
  const nav = $("nav-links");
  const mobileBar = $("mobile-bar");
  const backToTop = $("back-to-top");

  const setOpen = open => {
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", t(open ? "a11y.closeMenu" : "a11y.openMenu"));
    header.classList.remove("is-hidden");
    // Keep the keyboard inside the open menu
    [$("main"), document.querySelector(".site-footer"), mobileBar, $("whatsapp-float"), backToTop].forEach(n => { n.inert = open; });
    if (open) nav.querySelector("a").focus({ preventScroll: true });
  };
  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
  nav.addEventListener("click", event => { if (event.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
  });
  window.matchMedia("(min-width: 1200px)").addEventListener("change", e => { if (e.matches) setOpen(false); });

  // Keep --header-h in sync with the real header (the offer bar may be shown or dismissed)
  // --header-h: full header (sticky offsets). --nav-h: nav bar only, used for anchor scrolling,
  // because the offer bar collapses as soon as the page scrolls.
  const navShell = header.querySelector(".nav-shell");
  const syncHeader = () => {
    document.documentElement.style.setProperty("--header-h", `${header.offsetHeight}px`);
    document.documentElement.style.setProperty("--nav-h", `${navShell.offsetHeight}px`);
  };
  syncHeader();
  if ("ResizeObserver" in window) new ResizeObserver(syncHeader).observe(header);

  let lastY = window.scrollY;
  let ticking = false;
  // Home: the bottom bar replaces the WhatsApp bubble once the first screen is scrolled. Other pages show it at once.
  const barFrom = $("home") ? 0.3 : -1;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 24);
    // Hide on scroll down, show on scroll up (never while the menu is open)
    if (nav.classList.contains("is-open") || y < 640 || y < lastY - 2) header.classList.remove("is-hidden");
    else if (y > lastY + 2) header.classList.add("is-hidden");
    document.documentElement.classList.toggle("header-hidden", header.classList.contains("is-hidden"));
    lastY = y;
    const showBar = y > window.innerHeight * barFrom;
    mobileBar.classList.toggle("is-visible", showBar);
    document.documentElement.classList.toggle("bar-visible", showBar);
    backToTop.classList.toggle("is-visible", y > window.innerHeight * 1.5);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  update();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });

  backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: smooth() });
    const logo = document.querySelector(".logo");
    if (logo) logo.focus({ preventScroll: true });
  });

  // Highlight the nav link of the section in view
  if ("IntersectionObserver" in window) {
    const links = [...document.querySelectorAll(".nav-links a[data-nav]")];
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        links.forEach(l => {
          const on = l.dataset.nav === entry.target.id;
          l.classList.toggle("is-active", on);
          if (on) l.setAttribute("aria-current", "true"); else l.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach(l => { const s = $(l.dataset.nav); if (s && !s.hidden) observer.observe(s); });
  }

  // ---------- Reveal on scroll ----------
  const revealNodes = document.querySelectorAll(".reveal, .reveal-img");
  if (!("IntersectionObserver" in window) || reduceMotion.matches) revealNodes.forEach(n => n.classList.add("is-visible"));
  else {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
    revealNodes.forEach(n => observer.observe(n));
  }
})();
