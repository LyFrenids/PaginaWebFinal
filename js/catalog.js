/**
 * FrandyAudios — Carga dinámica del catálogo desde datos.xml
 * Usa XSLTProcessor cuando el navegador lo soporta y un renderizador DOM
 * equivalente en navegadores modernos que han retirado XSLTProcessor.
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
    alertDiv.innerHTML = `<strong>No se pudo cargar el catálogo:</strong> ${escapeHtml(message)}`;
    statusBox.appendChild(alertDiv);
    container.innerHTML = "";
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeText(value) {
    return String(value || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLocaleLowerCase("es");
  }

  function formatCategoryLabel(cat) {
    return cat === "Microfonos" ? "Micrófonos" : cat;
  }

  function getStatusClass(estado) {
    if (estado === "Disponible") return "status-ok";
    if (estado === "Pocas unidades") return "status-warn";
    return "status-order";
  }

  function getText(parent, selector) {
    const el = parent.querySelector(selector);
    return el ? el.textContent.trim() : "";
  }

  /**
   * Renderizado directo desde el DOM de datos.xml cuando XSLTProcessor no está disponible.
   */
  const renderFromXmlDom = (doc, { categoria, orden, busqueda }) => {
    const moneda = getText(doc, "metadatos > moneda") || "RD";
    const actualizacion = getText(doc, "metadatos > actualizacion");
    const allProducts = Array.from(doc.querySelectorAll("productos > producto")).map((node) => ({
      id: node.getAttribute("id") || "",
      categoria: node.getAttribute("categoria") || "",
      destacado: node.getAttribute("destacado") || "no",
      nombre: getText(node, "nombre"),
      sku: getText(node, "sku"),
      precio: getText(node, "precio"),
      precioNum: parseFloat(getText(node, "precio")) || 0,
      estado: getText(node, "estado"),
      imagen: getText(node, "imagen"),
      descripcion: getText(node, "descripcion"),
      potencia: getText(node, "especificaciones > potencia"),
      respuesta: getText(node, "especificaciones > respuesta"),
      conectividad: getText(node, "especificaciones > conectividad"),
      peso: getText(node, "especificaciones > peso"),
      garantia: getText(node, "garantia")
    }));

    const term = normalizeText(busqueda);
    const filtered = allProducts.filter((item) => {
      const catMatch = categoria === "todas" || item.categoria === categoria;
      if (!catMatch) return false;
      if (!term) return true;
      return (
        normalizeText(item.nombre).includes(term) ||
        normalizeText(item.descripcion).includes(term) ||
        normalizeText(item.sku).includes(term) ||
        normalizeText(item.categoria).includes(term)
      );
    });

    const sorted = [...filtered];
    if (orden === "precio-asc") {
      sorted.sort((a, b) => a.precioNum - b.precioNum);
    } else if (orden === "precio-desc") {
      sorted.sort((a, b) => b.precioNum - a.precioNum);
    } else if (orden === "nombre-asc") {
      sorted.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    }

    const wrapper = document.createElement("div");
    wrapper.className = "xslt-catalog-wrapper";

    const metaBar = document.createElement("div");
    metaBar.className = "catalog-meta-bar";
    metaBar.setAttribute("aria-live", "polite");
    metaBar.innerHTML = `
      <p class="catalog-count">
        Mostrando <strong>${filtered.length}</strong> de ${allProducts.length} equipos del catálogo
      </p>
      <p class="catalog-source-tag">
        Lista actualizada: <time datetime="${escapeHtml(actualizacion)}">${escapeHtml(actualizacion)}</time>
      </p>
    `;
    wrapper.appendChild(metaBar);

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.setAttribute("role", "status");
      empty.innerHTML = `
        <h3>No se encontraron equipos</h3>
        <p>Prueba cambiando el filtro de categoría o limpiando el término de búsqueda.</p>
      `;
      wrapper.appendChild(empty);
      container.innerHTML = "";
      container.appendChild(wrapper);
      return;
    }

    const grid = document.createElement("div");
    grid.className = "catalog-grid";

    sorted.forEach((item) => {
      const card = document.createElement("article");
      card.className = "product-card";
      card.setAttribute("data-category", item.categoria);
      const catLabel = formatCategoryLabel(item.categoria);
      const statusCls = getStatusClass(item.estado);

      card.innerHTML = `
        <div class="product-media">
          <img src="${escapeHtml(item.imagen)}" alt="${escapeHtml(item.nombre)} — equipo de categoría ${escapeHtml(item.categoria)}" loading="lazy" width="320" height="200">
          ${item.destacado === "si" ? '<span class="badge-featured">Destacado</span>' : ""}
          <span class="badge-category">${escapeHtml(catLabel)}</span>
        </div>
        <div class="product-body">
          <div class="product-header-row">
            <span class="product-sku">${escapeHtml(item.sku)}</span>
            <span class="status-pill ${statusCls}">${escapeHtml(item.estado)}</span>
          </div>
          <h3 class="product-title">${escapeHtml(item.nombre)}</h3>
          <p class="product-desc">${escapeHtml(item.descripcion)}</p>
          <dl class="specs-list">
            <div class="spec-item">
              <dt>Potencia / Driver</dt>
              <dd>${escapeHtml(item.potencia)}</dd>
            </div>
            <div class="spec-item">
              <dt>Respuesta</dt>
              <dd>${escapeHtml(item.respuesta)}</dd>
            </div>
            <div class="spec-item">
              <dt>Conectividad</dt>
              <dd>${escapeHtml(item.conectividad)}</dd>
            </div>
            <div class="spec-item">
              <dt>Peso / Garantía</dt>
              <dd>${escapeHtml(item.peso)} · ${escapeHtml(item.garantia)}</dd>
            </div>
          </dl>
          <div class="product-footer">
            <div class="price-block">
              <span class="price-value">$${escapeHtml(item.precio)}</span>
              <span class="price-currency">${escapeHtml(moneda)}</span>
            </div>
            <a class="btn btn-outline btn-sm" href="contact.html?producto=${encodeURIComponent(item.sku)}">
              Consultar equipo
            </a>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });

    wrapper.appendChild(grid);

    const tableSection = document.createElement("section");
    tableSection.className = "catalog-table-section";
    tableSection.setAttribute("aria-labelledby", "xslt-table-heading");

    const rowsHtml = sorted
      .map((item) => {
        const catLabel = formatCategoryLabel(item.categoria);
        const statusCls = getStatusClass(item.estado);
        return `
          <tr>
            <th scope="row"><code>${escapeHtml(item.sku)}</code></th>
            <td>${escapeHtml(item.nombre)}</td>
            <td>${escapeHtml(catLabel)}</td>
            <td>${escapeHtml(item.respuesta)}</td>
            <td>${escapeHtml(item.conectividad)}</td>
            <td><span class="status-pill ${statusCls}">${escapeHtml(item.estado)}</span></td>
            <td class="num-cell">$${escapeHtml(item.precio)}</td>
          </tr>
        `;
      })
      .join("");

    tableSection.innerHTML = `
      <div class="section-heading-inline">
        <h3 id="xslt-table-heading">Comparativa rápida de especificaciones</h3>
        <p>Resumen técnico de los ${filtered.length} equipos mostrados arriba.</p>
      </div>
      <div class="table-responsive">
        <table class="data-table" aria-describedby="xslt-table-caption">
          <caption id="xslt-table-caption">
            Especificaciones técnicas, precio en ${escapeHtml(moneda)} y disponibilidad actual en inventario.
          </caption>
          <thead>
            <tr>
              <th scope="col">SKU</th>
              <th scope="col">Equipo</th>
              <th scope="col">Categoría</th>
              <th scope="col">Respuesta</th>
              <th scope="col">Conectividad</th>
              <th scope="col">Estado</th>
              <th scope="col">Precio (${escapeHtml(moneda)})</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;

    wrapper.appendChild(tableSection);
    container.innerHTML = "";
    container.appendChild(wrapper);
  };

  const applyTransformation = () => {
    if (!xmlDoc) return;

    const categoria = categorySelect ? categorySelect.value : "todas";
    const orden = sortSelect ? sortSelect.value : "defecto";
    const busqueda = searchInput ? searchInput.value.trim() : "";

    if (xsltProcessor) {
      try {
        xsltProcessor.clearParameters();
        xsltProcessor.setParameter(null, "categoria", categoria);
        xsltProcessor.setParameter(null, "orden", orden);
        xsltProcessor.setParameter(null, "busqueda", busqueda);

        const fragment = xsltProcessor.transformToFragment(xmlDoc, document);
        if (fragment && fragment.childNodes.length > 0) {
          container.innerHTML = "";
          container.appendChild(fragment);
          return;
        }
      } catch (err) {
        // Si XSLTProcessor falla en tiempo de ejecución, continuamos con el renderizador DOM.
        xsltProcessor = null;
      }
    }

    renderFromXmlDom(xmlDoc, { categoria, orden, busqueda });
  };

  const initCatalog = async () => {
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
      const hasNativeXslt = typeof window.XSLTProcessor !== "undefined";
      const xmlResp = await fetch("datos.xml");
      if (!xmlResp.ok) {
        throw new Error(`HTTP ${xmlResp.status} al cargar datos.xml.`);
      }

      const xmlText = await xmlResp.text();
      const parser = new DOMParser();
      xmlDoc = parser.parseFromString(xmlText, "application/xml");

      if (xmlDoc.querySelector("parsererror")) {
        throw new Error("Error de sintaxis al analizar el documento datos.xml.");
      }

      if (hasNativeXslt) {
        try {
          const xslResp = await fetch("catalogo.xsl");
          if (xslResp.ok) {
            const xslText = await xslResp.text();
            const xslDoc = parser.parseFromString(xslText, "application/xml");
            if (!xslDoc.querySelector("parsererror")) {
              const proc = new XSLTProcessor();
              proc.importStylesheet(xslDoc);
              xsltProcessor = proc;
            }
          }
        } catch (_err) {
          xsltProcessor = null;
        }
      }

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
