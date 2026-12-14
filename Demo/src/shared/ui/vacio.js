/** Estado vacío: ícono, título, texto y, opcionalmente, una acción. */

import { html } from "../../core/html.js";
import { icono } from "./icono.js";

/**
 * @param {Object} props
 * @param {import('./icono.js').NombreIcono} [props.icono]
 * @param {string} props.titulo
 * @param {import('../../core/html.js').HtmlSeguro | string} [props.texto]
 * @param {import('../../core/html.js').HtmlSeguro} [props.accion]
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function vacio({ icono: nombreIcono = "info", titulo, texto, accion }) {
  return html`<div class="ui-vacio">
    <span class="ui-vacio__icono">${icono(nombreIcono, { tamano: "xl" })}</span>
    <h2 class="ui-vacio__titulo">${titulo}</h2>
    ${texto ? html`<div class="ui-vacio__texto">${texto}</div>` : ""}
    ${accion ?? ""}
  </div>`;
}
