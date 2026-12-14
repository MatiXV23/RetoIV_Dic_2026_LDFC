/**
 * Documentos de la liga: el estatuto y el reglamento, en PDF. Los ven todos los usuarios.
 * Cada uno se abre en otra pestaña, con el lector del navegador o del teléfono, o se descarga.
 */

import { listarDocumentos } from "../../core/data/documentos.js";
import { html, pintar } from "../../core/html.js";
import { boton } from "../../shared/ui/boton.js";
import { estado } from "../../shared/ui/estado.js";

/** @param {import('../../core/data/documentos.js').Documento} d */
const ficha = (d) => html`<li class="f-documentos__ficha">
  <div class="f-documentos__datos">
    <h2 class="f-documentos__titulo">${d.titulo}</h2>
    <p>${d.descripcion}</p>
    ${d.vigencia ? html`<p class="l-pagina__subtitulo">${d.vigencia}</p>` : ""}
  </div>
  ${d.archivo
    ? html`<div class="f-documentos__acciones">
        ${boton({ texto: "Abrir PDF", icono: "documento", href: d.archivo, nuevaPestana: true })}
        ${boton({ texto: "Descargar", icono: "flecha-abajo", variante: "fantasma", href: d.archivo, descargar: true })}
      </div>`
    : estado("pendiente", "Todavía no está disponible")}
</li>`;

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export async function render(contenedor, _params) {
  const documentos = await listarDocumentos();
  pintar(
    contenedor,
    html`<section class="l-pagina f-documentos">
      <header class="l-pagina__encabezado">
        <div class="l-pagina__titulos">
          <h1>Documentos</h1>
          <p class="l-pagina__subtitulo">El estatuto y el reglamento de la liga.</p>
        </div>
      </header>
      <ul class="f-documentos__lista" role="list">${documentos.map(ficha)}</ul>
    </section>`,
  );
}
