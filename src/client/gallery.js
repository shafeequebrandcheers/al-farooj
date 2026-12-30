/* GALLERY - full-screen photo viewer */
(() => {
  "use strict";
  const { $, reduceMotion, smooth, isRtl, t } = window.Page;
  const box = $("lightbox");
  if (!$("gallery-grid") || !box) return;
  const photos = [...document.querySelectorAll("#gallery-grid [data-full]")];
  let lightboxIndex = 0;
  function showPhoto(i) {
    lightboxIndex = (i + photos.length) % photos.length;
    const { full, caption } = photos[lightboxIndex].dataset;
    $("lightbox-img").src = full;
    $("lightbox-img").alt = photos[lightboxIndex].querySelector("img").alt || caption || t("gallery.viewer");
    $("lightbox-caption").textContent = caption || "";
  }
  $("gallery-grid").addEventListener("click", event => {
    const btn = event.target.closest("[data-full]");
    if (!btn) return;
    showPhoto(photos.indexOf(btn));
    if (typeof box.showModal === "function") box.showModal();
  });
  $("lightbox-prev").addEventListener("click", () => showPhoto(lightboxIndex - 1));
  $("lightbox-next").addEventListener("click", () => showPhoto(lightboxIndex + 1));
  $("lightbox-close").addEventListener("click", () => box.close());
  box.addEventListener("click", event => { if (event.target === box) box.close(); });
  box.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") showPhoto(lightboxIndex + (isRtl() ? -1 : 1));
    if (event.key === "ArrowLeft") showPhoto(lightboxIndex + (isRtl() ? 1 : -1));
  });
})();
