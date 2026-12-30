/* BRANCHES - "Open now" badge, map switch and nearest branch */
(() => {
  "use strict";
  const { $, reduceMotion, smooth, isRtl, t } = window.Page;
  const listNode = $("branch-list");
  if (!listNode) return;
  const { isOpenNow } = window.SiteHelpers;
  const cards = [...listNode.querySelectorAll(".branch-card")];
  const make = (className, text) => { const n = document.createElement("span"); n.className = className; n.textContent = text; return n; };

  // Open / closed badge, in the restaurant's time zone
  cards.forEach(card => {
    const { weekly, special } = JSON.parse(card.dataset.hours);
    const open = isOpenNow(weekly, window.SITE.timeZone, undefined, special);
    if (open !== null) card.querySelector(".branch-head").append(make(`open-badge ${open ? "is-open" : "is-closed"}`, t(open ? "locations.openNow" : "locations.closedNow")));
  });

  function showMap(card) {
    const frame = $("map-frame").querySelector("iframe");
    if (!frame || !card.dataset.map) return;
    cards.forEach(c => c.classList.toggle("is-active", cards.length > 1 && c === card));
    frame.title = card.dataset.mapTitle;
    if (frame.getAttribute("src") !== card.dataset.map) frame.src = card.dataset.map;
  }
  const firstWithMap = cards.find(c => c.dataset.map);
  if (firstWithMap) showMap(firstWithMap);
  listNode.addEventListener("click", event => {
    if (!event.target.closest("[data-show-map]")) return;
    showMap(event.target.closest(".branch-card"));
    const map = $("map-frame").getBoundingClientRect();
    if (map.top < 60 || map.top > window.innerHeight * 0.6) $("map-frame").scrollIntoView({ behavior: smooth(), block: "center" });
  });

  // "Use my location" only makes sense with 2+ branches that have coordinates
  const placed = cards.filter(c => c.dataset.lat && c.dataset.lng);
  if (placed.length < 2 || !("geolocation" in navigator)) return;
  $("locate-btn").hidden = false;
  $("locate-btn").addEventListener("click", () => {
    const status = $("locate-status");
    status.textContent = t("locations.locating");
    navigator.geolocation.getCurrentPosition(({ coords: { latitude, longitude } }) => {
      const rad = d => (d * Math.PI) / 180;
      const km = card => {
        const lat = Number(card.dataset.lat), lng = Number(card.dataset.lng);
        const a = Math.sin(rad(lat - latitude) / 2) ** 2 + Math.cos(rad(latitude)) * Math.cos(rad(lat)) * Math.sin(rad(lng - longitude) / 2) ** 2;
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      };
      status.textContent = "";
      placed.sort((a, b) => km(a) - km(b));
      listNode.querySelectorAll(".branch-distance").forEach(n => n.remove());
      placed.forEach((card, i) => card.querySelector(".branch-head").after(make("branch-distance", `${i ? "" : `${t("locations.nearest")} · `}${t("locations.away", { km: km(card).toFixed(1) })}`)));
      listNode.prepend(...placed);
      showMap(placed[0]);
    }, () => { status.textContent = t("locations.locError"); }, { timeout: 10000, maximumAge: 300000 });
  });
})();
