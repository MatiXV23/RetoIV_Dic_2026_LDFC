/**
 * Buscador con lista de resultados (combobox). No conoce el dominio: recibe los resultados ya armados.
 * El que lo usa escucha el input y pinta los resultados con `resultadosBuscador`.
 */

import { html } from "../../core/html.js";
import { icono } from "./icono.js";

/**
 * @param {Object} props
 * @param {string} props.id
 * @param {string} props.etiqueta  label accesible
 * @param {string} props.placeholder
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function buscador({ id, etiqueta, placeholder }) {
  return html`<div class="ui-buscador">
    <label class="u-oculto-visual" for="${id}">${etiqueta}</label>
    <span class="ui-buscador__lupa">${icono("buscar")}</span>
    <input class="ui-buscador__input" id="${id}" type="search" placeholder="${placeholder}" autocomplete="off"
      spellcheck="false" role="combobox" aria-expanded="false" aria-controls="${id}-resultados" aria-autocomplete="list">
    <div class="ui-buscador__panel" id="${id}-resultados" role="listbox" aria-label="${etiqueta}" hidden></div>
  </div>`;
}

/**
 * @typedef {Object} ResultadoUi
 * @property {string} id
 * @property {string} href
 * @property {string} titulo
 * @property {string} detalle
 * @property {import('../../core/html.js').HtmlSeguro} [inicio]  por ejemplo un escudo
 * @property {import('../../core/html.js').HtmlSeguro} [fin]  por ejemplo un estado
 * @property {string} [nota]  línea extra chica, por ejemplo el primer motivo
 */

/**
 * @param {Object} props
 * @param {string} props.idBuscador
 * @param {ResultadoUi[]} props.resultados
 * @param {string} [props.mensaje]  si no hay resultados o para avisar algo
 * @param {string} [props.pie]  por ejemplo "Mostrando 8 de 23"
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function resultadosBuscador({ idBuscador, resultados, mensaje, pie }) {
  return html`${mensaje ? html`<p class="ui-buscador__mensaje">${mensaje}</p>` : ""}
    ${resultados.map(
      (r, i) => html`<a class="ui-buscador__resultado" href="${r.href}" role="option" id="${idBuscador}-op-${i}" aria-selected="false">
        ${r.inicio ?? ""}
        <span class="ui-buscador__textos">
          <span class="ui-buscador__titulo">${r.titulo}</span>
          <span class="ui-buscador__detalle">${r.detalle}</span>
          ${r.nota ? html`<span class="ui-buscador__nota">${r.nota}</span>` : ""}
        </span>
        <span class="ui-buscador__fin">${r.fin ?? ""}</span>
      </a>`,
    )}
    ${pie ? html`<p class="ui-buscador__pie">${pie}</p>` : ""}`;
}
