/**
 * Input de monto en pesos, tolerante: acepta `1500`, `1.500` o `$ 1500`.
 * Leé el valor con `parsearMonto` (core/formato.js).
 */

import { html } from "../../core/html.js";

/**
 * @param {{ id: string, nombre?: string, valor?: number | string, requerido?: boolean }} props
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function inputMonto({ id, nombre = "monto", valor = "", requerido = true }) {
  return html`<span class="ui-input-monto">
    <span class="ui-input-monto__signo" aria-hidden="true">$</span>
    <input class="ui-campo__control ui-input-monto__control" id="${id}" name="${nombre}" value="${valor}"
      inputmode="decimal" autocomplete="off" ${requerido ? "required" : ""}>
  </span>`;
}
