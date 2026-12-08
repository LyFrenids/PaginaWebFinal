<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8" indent="yes"/>

  <!-- Parámetros dinámicos controlados desde catalog.html -->
  <xsl:param name="categoria" select="'todas'"/>
  <xsl:param name="orden" select="'defecto'"/>
  <xsl:param name="busqueda" select="''"/>

  <xsl:variable name="mayus" select="'ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÜÑ'"/>
  <xsl:variable name="minus" select="'abcdefghijklmnopqrstuvwxyzáéíóúüñ'"/>
  <xsl:variable name="termino" select="translate(normalize-space($busqueda), $mayus, $minus)"/>

  <xsl:template match="/catalogo">
    <xsl:variable name="moneda" select="metadatos/moneda"/>
    <xsl:variable name="productosFiltrados" select="
      productos/producto[
        ($categoria = 'todas' or @categoria = $categoria)
        and (
          $termino = ''
          or contains(translate(nombre, $mayus, $minus), $termino)
          or contains(translate(descripcion, $mayus, $minus), $termino)
          or contains(translate(sku, $mayus, $minus), $termino)
          or contains(translate(@categoria, $mayus, $minus), $termino)
        )
      ]
    "/>

    <div class="xslt-catalog-wrapper">
      <div class="catalog-meta-bar" aria-live="polite">
        <p class="catalog-count">
          Mostrando <strong><xsl:value-of select="count($productosFiltrados)"/></strong>
          <xsl:text> de </xsl:text>
          <xsl:value-of select="count(productos/producto)"/>
          <xsl:text> equipos del catálogo</xsl:text>
        </p>
        <p class="catalog-source-tag">
          Lista actualizada: <time datetime="{metadatos/actualizacion}"><xsl:value-of select="metadatos/actualizacion"/></time>
        </p>
      </div>

      <xsl:choose>
        <xsl:when test="count($productosFiltrados) = 0">
          <div class="empty-state" role="status">
            <h3>No se encontraron equipos</h3>
            <p>Prueba cambiando el filtro de categoría o limpiando el término de búsqueda.</p>
          </div>
        </xsl:when>

        <xsl:otherwise>
          <!-- Cuadrícula de tarjetas generada por XSLT -->
          <div class="catalog-grid">
            <xsl:choose>
              <xsl:when test="$orden = 'precio-asc'">
                <xsl:for-each select="$productosFiltrados">
                  <xsl:sort select="precio" data-type="number" order="ascending"/>
                  <xsl:call-template name="render-card">
                    <xsl:with-param name="moneda" select="$moneda"/>
                  </xsl:call-template>
                </xsl:for-each>
              </xsl:when>
              <xsl:when test="$orden = 'precio-desc'">
                <xsl:for-each select="$productosFiltrados">
                  <xsl:sort select="precio" data-type="number" order="descending"/>
                  <xsl:call-template name="render-card">
                    <xsl:with-param name="moneda" select="$moneda"/>
                  </xsl:call-template>
                </xsl:for-each>
              </xsl:when>
              <xsl:when test="$orden = 'nombre-asc'">
                <xsl:for-each select="$productosFiltrados">
                  <xsl:sort select="nombre" data-type="text" order="ascending"/>
                  <xsl:call-template name="render-card">
                    <xsl:with-param name="moneda" select="$moneda"/>
                  </xsl:call-template>
                </xsl:for-each>
              </xsl:when>
              <xsl:otherwise>
                <xsl:for-each select="$productosFiltrados">
                  <xsl:call-template name="render-card">
                    <xsl:with-param name="moneda" select="$moneda"/>
                  </xsl:call-template>
                </xsl:for-each>
              </xsl:otherwise>
            </xsl:choose>
          </div>

          <!-- Tabla resumen accesible generada dinámicamente desde el mismo XML -->
          <section class="catalog-table-section" aria-labelledby="xslt-table-heading">
            <div class="section-heading-inline">
              <h3 id="xslt-table-heading">Comparativa rápida de especificaciones</h3>
              <p>Resumen técnico de los <xsl:value-of select="count($productosFiltrados)"/> equipos mostrados arriba.</p>
            </div>
            <div class="table-responsive">
              <table class="data-table" aria-describedby="xslt-table-caption">
                <caption id="xslt-table-caption">
                  Especificaciones técnicas, precio en <xsl:value-of select="$moneda"/> y disponibilidad actual en inventario.
                </caption>
                <thead>
                  <tr>
                    <th scope="col">SKU</th>
                    <th scope="col">Equipo</th>
                    <th scope="col">Categoría</th>
                    <th scope="col">Respuesta</th>
                    <th scope="col">Conectividad</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Precio (<xsl:value-of select="$moneda"/>)</th>
                  </tr>
                </thead>
                <tbody>
                  <xsl:for-each select="$productosFiltrados">
                    <tr>
                      <th scope="row"><code><xsl:value-of select="sku"/></code></th>
                      <td><xsl:value-of select="nombre"/></td>
                      <td>
                        <xsl:choose>
                          <xsl:when test="@categoria = 'Microfonos'">Micrófonos</xsl:when>
                          <xsl:otherwise><xsl:value-of select="@categoria"/></xsl:otherwise>
                        </xsl:choose>
                      </td>
                      <td><xsl:value-of select="especificaciones/respuesta"/></td>
                      <td><xsl:value-of select="especificaciones/conectividad"/></td>
                      <td>
                        <span>
                          <xsl:attribute name="class">
                            <xsl:text>status-pill </xsl:text>
                            <xsl:choose>
                              <xsl:when test="estado = 'Disponible'">status-ok</xsl:when>
                              <xsl:when test="estado = 'Pocas unidades'">status-warn</xsl:when>
                              <xsl:otherwise>status-order</xsl:otherwise>
                            </xsl:choose>
                          </xsl:attribute>
                          <xsl:value-of select="estado"/>
                        </span>
                      </td>
                      <td class="num-cell">$<xsl:value-of select="precio"/></td>
                    </tr>
                  </xsl:for-each>
                </tbody>
              </table>
            </div>
          </section>
        </xsl:otherwise>
      </xsl:choose>
    </div>
  </xsl:template>

  <xsl:template name="render-card">
    <xsl:param name="moneda"/>
    <article class="product-card" data-category="{@categoria}">
      <div class="product-media">
        <img src="{imagen}" alt="{nombre} — equipo de categoría {@categoria}" loading="lazy" width="320" height="200"/>
        <xsl:if test="@destacado = 'si'">
          <span class="badge-featured">Destacado</span>
        </xsl:if>
        <span class="badge-category">
          <xsl:choose>
            <xsl:when test="@categoria = 'Microfonos'">Micrófonos</xsl:when>
            <xsl:otherwise><xsl:value-of select="@categoria"/></xsl:otherwise>
          </xsl:choose>
        </span>
      </div>

      <div class="product-body">
        <div class="product-header-row">
          <span class="product-sku"><xsl:value-of select="sku"/></span>
          <span>
            <xsl:attribute name="class">
              <xsl:text>status-pill </xsl:text>
              <xsl:choose>
                <xsl:when test="estado = 'Disponible'">status-ok</xsl:when>
                <xsl:when test="estado = 'Pocas unidades'">status-warn</xsl:when>
                <xsl:otherwise>status-order</xsl:otherwise>
              </xsl:choose>
            </xsl:attribute>
            <xsl:value-of select="estado"/>
          </span>
        </div>

        <h3 class="product-title"><xsl:value-of select="nombre"/></h3>
        <p class="product-desc"><xsl:value-of select="descripcion"/></p>

        <dl class="specs-list">
          <div class="spec-item">
            <dt>Potencia / Driver</dt>
            <dd><xsl:value-of select="especificaciones/potencia"/></dd>
          </div>
          <div class="spec-item">
            <dt>Respuesta</dt>
            <dd><xsl:value-of select="especificaciones/respuesta"/></dd>
          </div>
          <div class="spec-item">
            <dt>Conectividad</dt>
            <dd><xsl:value-of select="especificaciones/conectividad"/></dd>
          </div>
          <div class="spec-item">
            <dt>Peso / Garantía</dt>
            <dd><xsl:value-of select="especificaciones/peso"/> · <xsl:value-of select="garantia"/></dd>
          </div>
        </dl>

        <div class="product-footer">
          <div class="price-block">
            <span class="price-value">$<xsl:value-of select="precio"/></span>
            <span class="price-currency"><xsl:value-of select="$moneda"/></span>
          </div>
          <a class="btn btn-outline btn-sm" href="contact.html?producto={sku}">
            Consultar equipo
          </a>
        </div>
      </div>
    </article>
  </xsl:template>
</xsl:stylesheet>
