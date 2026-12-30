/* =========================================================
   UI - small DOM helpers: elements, dialogs, toasts
   ========================================================= */
export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(props || {}).forEach(([k, v]) => {
    if (v === undefined || v === null || v === false) return;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "dataset") Object.assign(node.dataset, v);
    else if (k === "value") node.value = v;
    else if (k in node && typeof v !== "string") node[k] = v;
    else node.setAttribute(k, v === true ? "" : v);
  });
  children.flat(Infinity).forEach(c => { if (c !== null && c !== undefined && c !== false) node.append(c.nodeType ? c : String(c)); });
  return node;
}

let toastBox;
export function toast(message, kind = "info", ms = 4500) {
  if (!toastBox) { toastBox = h("div", { class: "toasts", role: "status", "aria-live": "polite" }); document.body.append(toastBox); }
  const t = h("div", { class: `toast toast-${kind}` }, message);
  toastBox.append(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, ms);
}

// A modal dialog. buttons: [{ label, value, primary, danger }]. Resolves with the value (null = closed).
export function dialog({ title, body, buttons = [], wide = false, t }) {
  return new Promise(resolve => {
    const d = h("dialog", { class: `modal${wide ? " modal-wide" : ""}`, "aria-labelledby": "modal-title" });
    const close = value => { d.close(); d.remove(); resolve(value); };
    d.append(
      h("div", { class: "modal-head" }, h("h2", { id: "modal-title", text: title }), h("button", { type: "button", class: "icon-btn", "aria-label": t ? t("close") : "Close", onclick: () => close(null), text: "×" })),
      h("div", { class: "modal-body" }, body),
      buttons.length ? h("div", { class: "modal-foot" }, buttons.map(b => h("button", { type: "button", class: `btn${b.primary ? " btn-primary" : ""}${b.danger ? " btn-danger" : ""}`, disabled: b.disabled, onclick: () => close(typeof b.value === "function" ? b.value() : b.value), text: b.label }))) : null
    );
    d.addEventListener("cancel", e => { e.preventDefault(); close(null); });
    document.body.append(d);
    d.showModal();
    const first = d.querySelector(".modal-body input, .modal-body select, .modal-body textarea, .modal-foot .btn-primary");
    if (first) first.focus();
  });
}

export const confirmBox = (t, title, text, okLabel, danger = false) => dialog({ t, title, body: h("p", { text }), buttons: [{ label: t("cancel"), value: false }, { label: okLabel || t("ok"), value: true, primary: !danger, danger }] });

export function humanize(key) {
  return String(key).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").replace(/^./, c => c.toUpperCase());
}

export const timeAgo = (date, lang) => {
  const s = (Date.now() - new Date(date).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  if (s < 60) return rtf.format(-Math.round(s), "second");
  if (s < 3600) return rtf.format(-Math.round(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
  return rtf.format(-Math.round(s / 86400), "day");
};
