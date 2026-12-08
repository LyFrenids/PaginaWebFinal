/**
 * Lumen Audio — Transformación dinámica XML + XSLT en catalog.html
 */
document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("catalog-container");
  const statusBox = document.getElementById("catalog-status");
  const searchInput = document.getElementById("catalog-search");
  const categorySelect = document.getElementById("catalog-category");
  const sortSelect = document.getElementById("catalog-sort");
  const resetBtn = document.getElementById("catalog-reset");
  const controlsForm = document.getElementById("catalog-controls");

  if (!container) return;

  let xmlDoc = null;
  let xsltProcessor = null;

  const showError = (message) => {
    statusBox.innerHTML = "";
    const alertDiv = document.createElement("div");
    alertDiv.className = "alert-box alert-error";
    alertDiv.setAttribute("role", "alert");
    alertDiv.innerHTML = `<strong>No se pudo procesar el catálogo XML/XSLT:</strong> ${message}`;
    statusBox.appendChild(alertDiv);
    container.innerHTML = "";
  };

  const applyTransformation = () => {
    if (!xmlDoc || !xsltProcessor) return;

    const categoria = categorySelect ? categorySelect.value : "todas";
    const orden = sortSelect ? sortSelect.value : "defecto";
    const busqueda = searchInput ? searchInput.value.trim() : "";

    xsltProcessor.clearParameters();
    xsltProcessor.setParameter(null, "categoria", categoria);
    xsltProcessor.setParameter(null, "orden", orden);
    xsltProcessor.setParameter(null, "busqueda", busqueda);

    const fragment = xsltProcessor.transformToFragment(xmlDoc, document);
    container.innerHTML = "";

    if (!fragment) {
      showError("El procesador XSLT no devolvió nodos HTML válidos.");
      return;
    }

    container.appendChild(fragment);
  };

  const initCatalog = async () => {
    if (typeof window.XSLTProcessor === "undefined") {
      showError("Este navegador no soporta la API estándar XSLTProcessor.");
      return;
    }

    // Leer parámetro inicial ?categoria= desde enlaces de portada
    const params = new URLSearchParams(window.location.search);
    const initialCategory = params.get("categoria");
    if (initialCategory && categorySelect) {
      const optionExists = Array.from(categorySelect.options).some(
        (opt) => opt.value === initialCategory
      );
      if (optionExists) {
        categorySelect.value = initialCategory;
      }
    }

    try {
      const [xmlResp, xslResp] = await Promise.all([
        fetch("datos.xml"),
        fetch("catalogo.xsl")
      ]);

      if (!xmlResp.ok || !xslResp.ok) {
        throw new Error(`HTTP ${xmlResp.status} / ${xslResp.status} al cargar datos.xml y catalogo.xsl.`);
      }

      const [xmlText, xslText] = await Promise.all([
        xmlResp.text(),
        xslResp.text()
      ]);

      const parser = new DOMParser();
      xmlDoc = parser.parseFromString(xmlText, "application/xml");
      const xslDoc = parser.parseFromString(xslText, "application/xml");

      if (xmlDoc.querySelector("parsererror") || xslDoc.querySelector("parsererror")) {
        throw new Error("Error de sintaxis al analizar el documento XML o la hoja XSLT.");
      }

      xsltProcessor = new XSLTProcessor();
      xsltProcessor.importStylesheet(xslDoc);
      applyTransformation();
    } catch (err) {
      const protocolHint =
        window.location.protocol === "file:"
          ? " Estás abriendo el archivo directamente con file://; los navegadores bloquean fetch() local por seguridad. Ábrelo desde GitHub Pages o un servidor HTTP local."
          : "";
      showError(`${err.message}${protocolHint}`);
    }
  };

  if (controlsForm) {
    controlsForm.addEventListener("submit", (event) => event.preventDefault());
  }

  if (searchInput) {
    searchInput.addEventListener("input", applyTransformation);
  }

  if (categorySelect) {
    categorySelect.addEventListener("change", applyTransformation);
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", applyTransformation);
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (searchInput) searchInput.value = "";
      if (categorySelect) categorySelect.value = "todas";
      if (sortSelect) sortSelect.value = "defecto";
      applyTransformation();
    });
  }

  initCatalog();
});
