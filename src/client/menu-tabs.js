/* MENU TABS - switches menu categories (mouse, touch and keyboard) */
(() => {
  "use strict";
  const { $, reduceMotion, smooth, isRtl, t } = window.Page;
  const tabs = $("menu-tabs");
  if (!tabs) return;
  function select(tab, focus) {
    const all = [...tabs.querySelectorAll('[role="tab"]')];
    all.forEach(other => {
      const on = other === tab;
      other.setAttribute("aria-selected", String(on));
      other.tabIndex = on ? 0 : -1;
      const panel = $(other.getAttribute("aria-controls"));
      panel.hidden = !on;
      if (on && !reduceMotion.matches) {
        panel.classList.remove("is-entering");
        void panel.offsetWidth; // restart the entrance animation
        panel.classList.add("is-entering");
      }
    });
    if (focus) tab.focus({ preventScroll: true });
    // Centre the tab inside the strip without moving the page
    const delta = tab.getBoundingClientRect().left + tab.offsetWidth / 2 - (tabs.getBoundingClientRect().left + tabs.clientWidth / 2);
    tabs.scrollBy({ left: delta, behavior: smooth() });
  }
  tabs.addEventListener("click", event => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab) return;
    select(tab, false);
    const top = $("menu-panels").getBoundingClientRect().top;
    if (top < 0) $("menu-panels").scrollIntoView({ behavior: smooth() });
  });
  tabs.addEventListener("keydown", event => {
    const all = [...tabs.querySelectorAll('[role="tab"]')];
    const i = all.indexOf(document.activeElement);
    if (i === -1) return;
    const fwd = isRtl() ? "ArrowLeft" : "ArrowRight";
    const back = isRtl() ? "ArrowRight" : "ArrowLeft";
    let next = null;
    if (event.key === fwd) next = all[(i + 1) % all.length];
    if (event.key === back) next = all[(i - 1 + all.length) % all.length];
    if (event.key === "Home") next = all[0];
    if (event.key === "End") next = all[all.length - 1];
    if (next) { event.preventDefault(); select(next, true); }
  });
})();
