/* ENQUIRY FORM - checks the form and opens WhatsApp with the message. Nothing is stored. */
(() => {
  "use strict";
  const { $, smooth, t } = window.Page;
  const { whatsappLink, latinDigits } = window.SiteHelpers;
  const form = $("enquiry-form");
  if (!form) return;
  const { brand, whatsapp, branches } = window.SITE.enquiry;
  const fields = { name: $("enq-name"), phone: $("enq-phone"), type: $("enq-type"), branch: $("enq-branch"), message: $("enq-message") };

  // ---------- Validation ----------
  const rules = {
    name: value => (value.length >= 2 ? "" : "form.errName"),
    phone: value => (/^\+?[\d\s()-]{8,20}$/.test(value) && value.replace(/\D/g, "").length >= 8 ? "" : "form.errPhone"),
    message: value => (value.length >= 3 ? "" : "form.errMessage")
  };
  function validate(key) {
    const input = fields[key];
    const errorKey = rules[key](latinDigits(input.value.trim()));
    input.setAttribute("aria-invalid", errorKey ? "true" : "false");
    $(`${input.id}-error`).textContent = errorKey ? t(errorKey) : "";
    return !errorKey;
  }
  Object.keys(rules).forEach(key => {
    fields[key].addEventListener("blur", () => { if (fields[key].value) validate(key); });
    fields[key].addEventListener("input", () => { if (fields[key].getAttribute("aria-invalid") === "true") validate(key); });
  });

  // Buttons elsewhere can preselect a type: data-enquiry-type="catering"
  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-enquiry-type]");
    if (!trigger) return;
    event.preventDefault();
    if ([...fields.type.options].some(o => o.value === trigger.dataset.enquiryType)) fields.type.value = trigger.dataset.enquiryType;
    $("contact").scrollIntoView({ behavior: smooth() });
    setTimeout(() => fields.name.focus({ preventScroll: true }), 600);
  });

  // ---------- Submit ----------
  form.addEventListener("submit", event => {
    event.preventDefault();
    const invalid = Object.keys(rules).filter(key => !validate(key));
    if (invalid.length) { fields[invalid[0]].focus(); return; }

    const branch = fields.branch.value === "" ? null : branches[Number(fields.branch.value)];
    const lines = [
      t("form.msgIntro", { brand }),
      "",
      `${t("form.msgName")}: ${fields.name.value.trim()}`,
      `${t("form.msgPhone")}: ${latinDigits(fields.phone.value.trim())}`,
      `${t("form.msgType")}: ${fields.type.selectedOptions[0].text}`,
      branch ? `${t("form.msgBranch")}: ${branch.name}` : null,
      "",
      fields.message.value.trim()
    ].filter(line => line !== null);
    const href = whatsappLink((branch && branch.whatsapp) || whatsapp, lines.join("\n"));
    // With "noopener" the browser never reports success, so a normal link is used instead
    const link = document.createElement("a");
    Object.assign(link, { href, target: "_blank", rel: "noopener" });
    link.dataset.track = "none";
    document.body.append(link);
    link.click();
    link.remove();
    document.dispatchEvent(new CustomEvent("enquiry:sent", { detail: { type: fields.type.value, branch: branch && branch.id } }));

    $("enq-status").textContent = t("form.status");
    $("enq-status").hidden = false;
    form.reset();
    Object.values(fields).forEach(f => f.removeAttribute("aria-invalid"));
  });
})();
