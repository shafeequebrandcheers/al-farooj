/* OFFERS - hides offers whose last day has passed since the last build */
(() => {
  "use strict";
  const today = window.SiteHelpers.localDate(window.SITE.timeZone);
  document.querySelectorAll("[data-ends]").forEach(node => {
    if (today <= node.dataset.ends) return;
    if (node.dataset.endedText) { // offer page: say so, and remove the order button
      node.textContent = node.dataset.endedText;
      node.hidden = false;
      const order = node.parentElement.querySelector('[data-track="order_click"]');
      if (order) order.remove();
    } else node.remove();
  });
  const grid = document.getElementById("offers-grid");
  if (grid && !grid.children.length) document.getElementById("offers").hidden = true;
})();
