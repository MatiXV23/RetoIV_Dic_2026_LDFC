/**
 * Fichas de filtro: acotar una lista por estado o tipo ("Todos", "Habilitados", "No habilitados").
 *
 * No guarda estado: la pantalla tiene el filtro elegido.
 * Emite, por delegación, `data-accion` con `data-valor` = el valor de la ficha.
 * Para marcar otra sin volver a pintar toda la pantalla, usá `marcarChip`.
 */

import { html } from "../../core/html.js";

/**
 * @param {Object} props
 * @param {string} props.etiqueta  aria-label del grupo: "Filtrar por estado"
 * @param {string} props.accion  valor de data-accion de cada ficha
 * @param {{ valor: string, texto: string }[]} props.opciones
 * @param {string} props.elegido  valor de la ficha elegida
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function chips({ etiqueta, accion, opciones, elegido }) {
  return html`<div class="ui-chips" role="group" aria-label="${etiqueta}">
    ${opciones.map(
      (o) => html`<button class="ui-chips__chip" type="button" data-accion="${accion}" data-valor="${o.valor}" aria-pressed="${String(o.valor === elegido)}">${o.texto}</button>`,
    )}
  </div>`;
}

/**
 * Marca como elegida la ficha con ese valor, dentro de un contenedor.
 * @param {ParentNode} contenedor
 * @param {string} valor
 */
export function marcarChip(contenedor, valor) {
  contenedor.querySelectorAll(".ui-chips__chip").forEach((chip) => {
    chip.setAttribute("aria-pressed", String(chip.getAttribute("data-valor") === valor));
  });
}
