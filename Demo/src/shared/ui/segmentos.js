/**
 * Control segmentado: elegir una entre pocas vistas de la misma pantalla (la rueda, la vista de una lista).
 *
 * No guarda estado: la pantalla tiene el valor elegido y vuelve a pintar.
 * Emite, por delegación, `data-accion` con `data-valor` = el valor de la opción.
 * La elegida se marca con `aria-pressed`; el cambio no se anima.
 */

import { html } from "../../core/html.js";

/**
 * @param {Object} props
 * @param {string} props.etiqueta  aria-label del grupo: "Rueda", "Qué partidos contar"
 * @param {string} props.accion  valor de data-accion de cada opción
 * @param {{ valor: string, texto: string }[]} props.opciones
 * @param {string} props.elegido  valor de la opción elegida
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function segmentos({ etiqueta, accion, opciones, elegido }) {
  if (!opciones.length) return html``;
  return html`<div class="ui-segmentos" role="group" aria-label="${etiqueta}">
    ${opciones.map(
      (o) => html`<button class="ui-segmentos__opcion" type="button" data-accion="${accion}" data-valor="${o.valor}" aria-pressed="${String(o.valor === elegido)}">${o.texto}</button>`,
    )}
  </div>`;
}
