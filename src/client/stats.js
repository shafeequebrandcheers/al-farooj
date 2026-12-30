/* STATS - counts the numbers up when they come into view */
(() => {
  "use strict";
  const { $, reduceMotion, smooth, isRtl, t } = window.Page;
  const grid = $("stats-grid");
  if (!grid || reduceMotion.matches || !("IntersectionObserver" in window)) return;
  const targets = [...grid.querySelectorAll("[data-value]")].map(node => ({ node, value: Number(node.dataset.value) }));
  const show = part => targets.forEach(s => { s.node.textContent = Math.round(s.value * part).toLocaleString("en-US"); });
  show(0);
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    observer.disconnect();
    const start = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - start) / 1800);
      show(1 - Math.pow(1 - p, 4));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, { threshold: 0.4 });
  observer.observe(grid);
})();
