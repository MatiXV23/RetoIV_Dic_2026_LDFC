/**
 * Input de cédula tolerante: acepta `12345678`, `1.234.567-8` o `1234567-8`.
 * Al salir del campo la muestra como `1.234.567-8`. La validación la hace la pantalla con
 * `esCedulaValida` (core/domain/cedula.js).
 */

import { formatearCedula } from "../../core/formato.js";
import { html } from "../../core/html.js";

/**
 * @param {{ id: string, nombre?: string, valor?: string, requerido?: boolean }} props
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function inputCedula({ id, nombre = "cedula", valor = "", requerido = true }) {
  return html`<input class="ui-campo__control ui-input-cedula" id="${id}" name="${nombre}" value="${valor}"
    inputmode="numeric" autocomplete="off" placeholder="1.234.567-8" ${requerido ? "required" : ""}>`;
}

/**
 * Formatea la cédula al salir del campo. Llamar una vez por input.
 * @param {HTMLInputElement} input
 */
export function conectarInputCedula(input) {
  input.addEventListener("blur", () => {
    if (input.value.replace(/\D/g, "").length >= 7) input.value = formatearCedula(input.value);
  });
}
