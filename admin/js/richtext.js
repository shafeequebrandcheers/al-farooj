/* =========================================================
   RICH TEXT - formatting editor for text blocks and FAQ answers
   Saves the same short format the build reads (content.js rich()):
     **bold**  *italic*  __underline__  [text](page:menu nofollow)
     an empty line between paragraphs
   ========================================================= */
const esc = v => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Short format -> HTML for the editor (links keep their target in data-href)
export function toHtml(markup) {
  const inline = text => esc(text)
    .replace(/\[([^\]]+)\]\(([^\s)]+)((?:\s+(?:nofollow|sponsored|ugc))*)\)/g, (_, label, target, rel) =>
      `<a href="#" data-href="${target}"${rel.trim() ? ` data-rel="${rel.trim()}"` : ""}>${label}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(>])__([^_]+)__(?=$|[\s).,:;!?،؛؟<])/g, "$1<u>$2</u>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/\n/g, "<br>");
  const paras = String(markup || "").split(/\n{2,}/);
  return paras.map(p => `<p>${inline(p) || "<br>"}</p>`).join("");
}

// Editor HTML -> short format
export function toMarkup(root) {
  const paragraphs = [];
  let current = "";
  const flush = () => { paragraphs.push(current); current = ""; };
  const wrap = (mark, inner) => {
    // Keep spaces outside the marks: "**word** " not "**word **"
    const m = inner.match(/^(\s*)([\s\S]*?)(\s*)$/);
    return m[2] ? `${m[1]}${mark}${m[2]}${mark}${m[3]}` : inner;
  };
  function inline(node) {
    if (node.nodeType === 3) return node.nodeValue.replace(/\u00a0/g, " ");
    if (node.nodeType !== 1) return "";
    const tag = node.nodeName.toLowerCase();
    if (tag === "br") return "\n";
    const inner = [...node.childNodes].map(inline).join("");
    const style = node.getAttribute("style") || "";
    if (tag === "strong" || tag === "b" || /font-weight:\s*(bold|[6-9]00)/.test(style)) return wrap("**", inner);
    if (tag === "em" || tag === "i" || /font-style:\s*italic/.test(style)) return wrap("*", inner);
    if (tag === "u" || /text-decoration[^;]*underline/.test(style)) return wrap("__", inner);
    if (tag === "a") {
      const target = node.getAttribute("data-href") || node.getAttribute("href") || "";
      const rel = (node.getAttribute("data-rel") || "").trim();
      return inner.trim() && target && target !== "#" ? `[${inner.replace(/[[\]]/g, "")}](${target}${rel ? ` ${rel}` : ""})` : inner;
    }
    return inner;
  }
  function block(node) {
    [...node.childNodes].forEach(child => {
      const tag = child.nodeType === 1 ? child.nodeName.toLowerCase() : "";
      if (["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "li", "blockquote"].includes(tag)) {
        if (current.trim()) flush();
        if ([...child.childNodes].some(c => c.nodeType === 1 && ["p", "div", "ul", "ol"].includes(c.nodeName.toLowerCase()))) block(child);
        else { current = inline(child); flush(); }
      } else if (tag === "ul" || tag === "ol") block(child);
      else current += inline(child);
    });
  }
  block(root);
  if (current.trim()) flush();
  return paragraphs.map(p => p.replace(/[ \t]+\n/g, "\n").replace(/\n+$/, "").trim()).filter(Boolean).join("\n\n");
}

// An editable box with a small toolbar. onChange(markup) after each edit.
// pickLink() resolves to { target, rel } or null (asks the user).
export function richEditor({ value, dir, label, onChange, pickLink, t }) {
  const wrapEl = document.createElement("div");
  wrapEl.className = "rich";
  const bar = document.createElement("div");
  bar.className = "rich-bar";
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", t("rich.toolbar"));
  const area = document.createElement("div");
  area.className = "rich-area";
  area.contentEditable = "true";
  area.dir = dir;
  area.setAttribute("role", "textbox");
  area.setAttribute("aria-multiline", "true");
  area.setAttribute("aria-label", label);
  area.innerHTML = toHtml(value);

  let last = value || "";
  const emit = () => { const v = toMarkup(area); if (v !== last) { last = v; onChange(v); } };
  const button = (text, title, run) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "rich-btn";
    b.innerHTML = text;
    b.title = title;
    b.setAttribute("aria-label", title);
    b.addEventListener("mousedown", e => e.preventDefault());
    b.addEventListener("click", () => { area.focus(); run(); emit(); });
    bar.append(b);
  };
  const exec = (cmd, arg) => document.execCommand(cmd, false, arg);
  button("<b>B</b>", t("rich.bold"), () => exec("bold"));
  button("<i>I</i>", t("rich.italic"), () => exec("italic"));
  button("<u>U</u>", t("rich.underline"), () => exec("underline"));
  button("🔗", t("rich.link"), async () => {
    const sel = window.getSelection();
    const range = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    const existing = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement).closest("a");
    const choice = await pickLink(existing ? { target: existing.dataset.href, rel: existing.dataset.rel || "" } : null);
    if (!choice) return;
    area.focus();
    if (range) { sel.removeAllRanges(); sel.addRange(range); }
    if (existing) { existing.dataset.href = choice.target; if (choice.rel) existing.dataset.rel = choice.rel; else delete existing.dataset.rel; }
    else {
      const text = sel.toString() || choice.label || choice.target;
      const a = document.createElement("a");
      a.href = "#";
      a.dataset.href = choice.target;
      if (choice.rel) a.dataset.rel = choice.rel;
      a.textContent = text;
      if (range) { range.deleteContents(); range.insertNode(a); } else area.append(a);
    }
    emit();
  });
  button("⛓̸", t("rich.unlink"), () => {
    const sel = window.getSelection();
    const a = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement).closest("a");
    if (a) a.replaceWith(...a.childNodes);
  });
  button("⌫", t("rich.clear"), () => exec("removeFormat"));

  area.addEventListener("input", emit);
  area.addEventListener("blur", emit);
  area.addEventListener("click", e => { if (e.target.closest("a")) e.preventDefault(); });
  // Paste as plain text, so styles from Word or websites do not come along
  area.addEventListener("paste", e => {
    e.preventDefault();
    exec("insertText", (e.clipboardData || window.clipboardData).getData("text/plain"));
  });
  area.addEventListener("keydown", e => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && /^[biu]$/i.test(e.key)) { e.preventDefault(); exec({ b: "bold", i: "italic", u: "underline" }[e.key.toLowerCase()]); emit(); }
  });
  wrapEl.append(bar, area);
  wrapEl.setValue = v => { last = v || ""; area.innerHTML = toHtml(v); };
  return wrapEl;
}
