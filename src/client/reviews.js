/* REVIEWS - slider with buttons and dots */
(() => {
  "use strict";
  const { $, reduceMotion, smooth, isRtl, t } = window.Page;
  if (!$("testimonial-track")) return;
  const slides = () => [...$("testimonial-track").children];
  function currentSlide() {
    const tr = $("testimonial-track").getBoundingClientRect();
    let best = 0, bestDist = Infinity;
    slides().forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const d = Math.abs(isRtl() ? r.right - tr.right : r.left - tr.left);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    return best;
  }
  function goToSlide(i) {
    const track = $("testimonial-track");
    const all = slides();
    if (!all.length) return;
    const target = all[(i + all.length) % all.length];
    const tr = track.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    track.scrollBy({ left: isRtl() ? r.right - tr.right : r.left - tr.left, behavior: smooth() });
  }
  // On wide screens several reviews are visible, so the last ones share a position and need no dot
  function updateDots() {
    const track = $("testimonial-track");
    const width = slides()[0].getBoundingClientRect().width;
    const visible = Math.max(1, Math.round(track.clientWidth / width));
    const last = Math.max(0, slides().length - visible);
    const i = atEnd() ? last : Math.min(currentSlide(), last);
    $("slider-dots").querySelectorAll(".slider-dot").forEach((d, n) => { d.hidden = n > last; d.setAttribute("aria-current", String(n === i)); });
    slider.querySelector(".slider-controls").hidden = last === 0;
  }

  const track = $("testimonial-track");
  const slider = $("testimonial-slider");
  const atEnd = () => Math.abs(track.scrollLeft) + track.clientWidth >= track.scrollWidth - 4;
  $("slider-prev").addEventListener("click", () => goToSlide(currentSlide() - 1));
  $("slider-next").addEventListener("click", () => (atEnd() ? goToSlide(0) : goToSlide(currentSlide() + 1)));
  $("slider-dots").addEventListener("click", event => { const d = event.target.closest("[data-i]"); if (d) goToSlide(Number(d.dataset.i)); });
  let raf = 0;
  track.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(updateDots); }, { passive: true });
  track.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") { event.preventDefault(); goToSlide(currentSlide() + (isRtl() ? -1 : 1)); }
    if (event.key === "ArrowLeft") { event.preventDefault(); goToSlide(currentSlide() + (isRtl() ? 1 : -1)); }
  });
  window.addEventListener("resize", updateDots, { passive: true });
  updateDots();
})();
