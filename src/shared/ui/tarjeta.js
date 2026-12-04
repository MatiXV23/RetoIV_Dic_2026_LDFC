/** Contenedor con elevación 1. Si tiene `href`, toda la tarjeta es un link. */

import { html } from "../../core/html.js";

/**
 * @param {Object} props
 * @param {import('../../core/html.js').HtmlSeguro | string} props.contenido
 * @param {string} [props.href]
 * @param {string} [props.etiqueta]  aria-label si es un link
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function tarjeta({ contenido, href, etiqueta }) {
  if (href) {
    return html`<a class="ui-tarjeta ui-tarjeta--link" href="${href}" ${etiqueta ? html`aria-label="${etiqueta}"` : ""}>${contenido}</a>`;
  }
  return html`<div class="ui-tarjeta">${contenido}</div>`;
}
