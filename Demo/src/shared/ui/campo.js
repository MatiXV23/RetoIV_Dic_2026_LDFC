/**
 * Campo de formulario: label, control, ayuda y error. Todo input va dentro de uno.
 * El control lleva la clase `ui-campo__control` y el mismo id que `props.id`.
 */

import { html } from "../../core/html.js";

/**
 * @param {Object} props
 * @param {string} props.id  id del control
 * @param {string} props.etiqueta
 * @param {import('../../core/html.js').HtmlSeguro} props.control
 * @param {string} [props.ayuda]
 * @param {string} [props.error]  "La cédula no es válida. Revisá el dígito verificador."
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function campo({ id, etiqueta, control, ayuda, error }) {
  return html`<div class="ui-campo${error ? " ui-campo--error m-shake" : ""}">
    <label class="ui-campo__etiqueta" for="${id}">${etiqueta}</label>
    ${control}
    ${ayuda ? html`<p class="ui-campo__ayuda" id="${id}-ayuda">${ayuda}</p>` : ""}
    ${error ? html`<p class="ui-campo__error" id="${id}-error">${error}</p>` : ""}
  </div>`;
}
