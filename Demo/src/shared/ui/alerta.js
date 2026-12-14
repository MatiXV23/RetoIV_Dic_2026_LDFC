/** Panel de alerta, por ejemplo los no habilitados de un partido. */

import { html } from "../../core/html.js";
import { icono } from "./icono.js";

const ICONOS = { peligro: "x-circulo", aviso: "alerta", info: "info", exito: "check-circulo" };

/**
 * @param {Object} props
 * @param {'peligro' | 'aviso' | 'info' | 'exito'} [props.tono]
 * @param {string} props.titulo
 * @param {import('../../core/html.js').HtmlSeguro | string} [props.contenido]
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function alerta({ tono = "info", titulo, contenido }) {
  return html`<section class="ui-alerta ui-alerta--${tono}">
    ${icono(/** @type {any} */ (ICONOS[tono]), { tamano: "lg" })}
    <div class="ui-alerta__cuerpo">
      <h2 class="ui-alerta__titulo">${titulo}</h2>
      ${contenido ? html`<div class="ui-alerta__contenido">${contenido}</div>` : ""}
    </div>
  </section>`;
}
