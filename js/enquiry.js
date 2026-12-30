/* =========================================================
   CUSTOMER ENQUIRY FORM (English / Arabic)
   Validates the form and opens WhatsApp with a pre-filled
   message in the visitor's language. Nothing is stored.
   ========================================================= */
document.addEventListener("DOMContentLoaded", () => {
  if (typeof restaurantConfig === "undefined" || !window.I18n) return;

  const config = restaurantConfig;
  const { t, L } = window.I18n;
  const { whatsappLink } = window.SiteHelpers;
  const contact = config.contact || {};
  const enquiry = config.enquiry || {};
  const cateringOn = !!(config.catering && config.catering.enabled);
  const branches = (Array.isArray(config.branches) ? config.branches : []).filter(b => b && L(b.name));

  const form = document.getElementById("enquiry-form");
  if (!form) return;

  const fields = {
    name: document.getElementById("enq-name"),
    phone: document.getElementById("enq-phone"),
    type: document.getElementById("enq-type"),
    branch: document.getElementById("enq-branch"),
    message: document.getElementById("enq-message")
  };
  const status = document.getElementById("enq-status");
  const types = (Array.isArray(enquiry.types) ? enquiry.types : []).filter(type => type && (cateringOn || type.id !== "catering"));

  // ---------- Options (rebuilt on language change, selection kept) ----------
  function buildOptions() {
    const typeValue = fields.type.value;
    const branchValue = fields.branch.value;
    fields.type.replaceChildren(...types.map((type, i) => new Option(L(type), type.id || String(i))));
    if (typeValue) fields.type.value = typeValue;

    if (branches.length > 1) {
      fields.branch.replaceChildren(new Option(t("form.branchAny"), ""), ...branches.map((b, i) => new Option(L(b.name), String(i))));
      fields.branch.value = branchValue;
    } else {
      document.getElementById("enq-branch-group").hidden = true;
    }

    // Re-translate any visible validation errors
    Object.keys(rules).forEach(key => { if (fields[key].getAttribute("aria-invalid") === "true") validate(key); });
    if (!status.hidden && status.dataset.key) status.textContent = t(status.dataset.key);
  }

  // ---------- Validation ----------
  const rules = {
    name: value => (value.length >= 2 ? "" : "form.errName"),
    phone: value => (/^\+?[\d\s()-]{8,20}$/.test(value) && value.replace(/\D/g, "").length >= 8 ? "" : "form.errPhone"),
    message: value => (value.length >= 3 ? "" : "form.errMessage")
  };

  function validate(key) {
    const input = fields[key];
    const errorKey = rules[key](input.value.trim());
    input.setAttribute("aria-invalid", errorKey ? "true" : "false");
    document.getElementById(`${input.id}-error`).textContent = errorKey ? t(errorKey) : "";
    return !errorKey;
  }

  Object.keys(rules).forEach(key => {
    fields[key].addEventListener("blur", () => { if (fields[key].value) validate(key); });
    fields[key].addEventListener("input", () => { if (fields[key].getAttribute("aria-invalid") === "true") validate(key); });
  });

  function showStatus(key, isError) {
    status.dataset.key = key;
    status.textContent = key ? t(key) : "";
    status.classList.toggle("is-error", !!isError);
    status.hidden = !key;
  }

  if (!whatsappLink(contact.whatsapp)) {
    form.querySelector('[type="submit"]').disabled = true;
    showStatus("form.noNumber", true);
  }

  // Buttons elsewhere can preselect a type: data-enquiry-type="catering"
  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-enquiry-type]");
    if (!trigger) return;
    const match = [...fields.type.options].find(o => o.value === trigger.dataset.enquiryType);
    if (match) fields.type.value = match.value;
    document.getElementById("contact").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => fields.name.focus({ preventScroll: true }), 600);
  });

  // ---------- Submit ----------
  form.addEventListener("submit", event => {
    event.preventDefault();
    const keys = Object.keys(rules);
    const results = keys.map(validate);
    const firstInvalid = keys.find((key, i) => !results[i]);
    if (firstInvalid) { fields[firstInvalid].focus(); return; }

    const branch = branches[Number(fields.branch.value)];
    const number = (branch && L(branch.whatsapp)) || contact.whatsapp;
    const typeLabel = fields.type.selectedOptions[0] ? fields.type.selectedOptions[0].text : "";

    const lines = [
      t("form.msgIntro", { brand: L(config.brandName) }),
      "",
      `${t("form.msgName")}: ${fields.name.value.trim()}`,
      `${t("form.msgPhone")}: ${fields.phone.value.trim()}`,
      `${t("form.msgType")}: ${typeLabel}`,
      branch && fields.branch.value !== "" ? `${t("form.msgBranch")}: ${L(branch.name)}` : null,
      "",
      fields.message.value.trim()
    ].filter(line => line !== null);

    const href = whatsappLink(number, lines.join("\n"));
    const opened = window.open(href, "_blank", "noopener");
    if (!opened) window.location.href = href;
    if (typeof window.trackLead === "function") window.trackLead(fields.type.value, branch && window.SiteHelpers.pick(branch.name, "en"));

    showStatus("form.status");
    form.reset();
    Object.values(fields).forEach(f => f.removeAttribute("aria-invalid"));
  });

  buildOptions();
  window.I18n.onChange(buildOptions);
});
