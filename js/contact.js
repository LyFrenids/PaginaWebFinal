/**
 * FrandyAudios — Validación accesible del formulario de contacto
 */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("contact-form");
  const feedback = document.getElementById("form-feedback");
  const messageField = document.getElementById("message");
  const charCount = document.getElementById("char-count");
  const productRefField = document.getElementById("product-ref");
  const topicField = document.getElementById("topic");

  if (!form) return;

  // Autocompletar equipo si viene desde ?producto=SKU en catalog.html
  const params = new URLSearchParams(window.location.search);
  const skuParam = params.get("producto");
  if (skuParam && productRefField) {
    productRefField.value = skuParam;
    if (topicField && !topicField.value) {
      topicField.value = "Cotización de equipo";
    }
  }

  const updateCharCount = () => {
    if (messageField && charCount) {
      charCount.textContent = String(messageField.value.length);
    }
  };

  if (messageField) {
    messageField.addEventListener("input", updateCharCount);
    updateCharCount();
  }

  const getCustomMessage = (field) => {
    const v = field.validity;
    if (v.valueMissing) {
      if (field.type === "checkbox") {
        return "Debes aceptar la confirmación antes de enviar el formulario.";
      }
      return "Este campo es obligatorio.";
    }
    if (v.typeMismatch && field.type === "email") {
      return "Ingresa un correo electrónico válido (ej. nombre@dominio.com).";
    }
    if (v.patternMismatch && field.id === "phone") {
      return "Usa entre 8 y 18 dígitos (puedes incluir +, espacios o guiones).";
    }
    if (v.tooShort) {
      return `Debe contener al menos ${field.minLength} caracteres.`;
    }
    return field.validationMessage || "Valor no válido.";
  };

  const validateField = (field) => {
    const errorEl = document.getElementById(`${field.id}-error`);
    const valid = field.checkValidity();

    if (field.type !== "checkbox") {
      field.classList.toggle("is-invalid", !valid);
      field.classList.toggle("is-valid", valid && field.value.trim().length > 0);
    }
    field.setAttribute("aria-invalid", String(!valid));

    if (errorEl) {
      errorEl.textContent = valid ? "" : getCustomMessage(field);
    }
    return valid;
  };

  const validatedFields = Array.from(
    form.querySelectorAll("input[required], select[required], textarea[required]")
  );

  validatedFields.forEach((field) => {
    const eventName = field.tagName === "SELECT" || field.type === "checkbox" ? "change" : "blur";
    field.addEventListener(eventName, () => validateField(field));
    if (field.type !== "checkbox" && field.tagName !== "SELECT") {
      field.addEventListener("input", () => {
        if (field.classList.contains("is-invalid")) {
          validateField(field);
        }
      });
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    feedback.innerHTML = "";

    let firstInvalid = null;
    let allValid = true;

    validatedFields.forEach((field) => {
      const ok = validateField(field);
      if (!ok) {
        allValid = false;
        if (!firstInvalid) firstInvalid = field;
      }
    });

    if (!allValid) {
      const errorBanner = document.createElement("div");
      errorBanner.className = "alert-box alert-error";
      errorBanner.textContent = "Revisa los campos marcados en rojo antes de enviar tu solicitud.";
      feedback.appendChild(errorBanner);
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const formData = new FormData(form);
    const fullName = String(formData.get("fullName") || "").trim();
    const topic = String(formData.get("topic") || "").trim();
    const productRef = String(formData.get("productRef") || "").trim();

    const successBanner = document.createElement("div");
    successBanner.className = "alert-box alert-success";
    successBanner.innerHTML = `
      <strong>Solicitud registrada correctamente.</strong><br>
      Gracias, ${escapeHtml(fullName)}. Recibimos tu consulta sobre <em>${escapeHtml(topic)}</em>${
        productRef ? ` (SKU: <code>${escapeHtml(productRef)}</code>)` : ""
      }. Nuestro equipo responderá dentro del horario hábil indicado.
    `;
    feedback.appendChild(successBanner);

    form.reset();
    updateCharCount();
    validatedFields.forEach((field) => {
      field.classList.remove("is-valid", "is-invalid");
      field.removeAttribute("aria-invalid");
      const errorEl = document.getElementById(`${field.id}-error`);
      if (errorEl) errorEl.textContent = "";
    });
  });

  form.addEventListener("reset", () => {
    feedback.innerHTML = "";
    setTimeout(() => {
      updateCharCount();
      validatedFields.forEach((field) => {
        field.classList.remove("is-valid", "is-invalid");
        field.removeAttribute("aria-invalid");
        const errorEl = document.getElementById(`${field.id}-error`);
        if (errorEl) errorEl.textContent = "";
      });
    }, 0);
  });

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
});
