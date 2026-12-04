/** Esqueleto de carga: nunca pantalla en blanco. */

import { html } from "../../core/html.js";

/**
 * @param {{ filas?: number }} [opciones]
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function skeleton({ filas = 4 } = {}) {
  return html`<div class="ui-skeleton" aria-busy="true" aria-label="Cargando">
    <span class="ui-skeleton__titulo"></span>
    ${Array.from({ length: filas }, () => html`<span class="ui-skeleton__fila"></span>`)}
  </div>`;
}
