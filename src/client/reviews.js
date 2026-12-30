/* REVIEWS - slider with buttons, dots and gentle autoplay */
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
  function updateDots() {
    const track = $("testimonial-track");
    const atEnd = Math.abs(track.scrollLeft) + track.clientWidth >= track.scrollWidth - 4;
    const i = atEnd && track.scrollWidth > track.clientWidth ? slides().length - 1 : currentSlide();
    $("slider-dots").querySelectorAll(".slider-dot").forEach((d, n) => d.setAttribute("aria-current", n === i ? "true" : "false"));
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
  // Gentle autoplay: only while visible, never while hovered/focused, off for reduced motion
  if (reduceMotion.matches) return;
  let paused = false, visible = false;
  slider.addEventListener("pointerenter", () => { paused = true; });
  slider.addEventListener("pointerleave", () => { paused = false; });
  slider.addEventListener("focusin", () => { paused = true; });
  slider.addEventListener("focusout", () => { paused = false; });
  slider.addEventListener("touchstart", () => { paused = true; }, { passive: true });
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.5 }).observe(slider);
  setInterval(() => {
    if (paused || !visible || document.hidden) return;
    if (atEnd()) goToSlide(0); else goToSlide(currentSlide() + 1);
  }, 6000);
  updateDots();
})();
