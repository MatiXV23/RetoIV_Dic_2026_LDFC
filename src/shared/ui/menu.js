/**
 * Menú desplegable sobre `popover` nativo. Lo abre un botón con `popovertarget="<id>"`.
 */

import { html } from "../../core/html.js";
import { icono } from "./icono.js";

/**
 * @typedef {Object} ItemMenu
 * @property {string} texto
 * @property {import('./icono.js').NombreIcono} [icono]
 * @property {string} [href]
 * @property {string} [accion]  data-accion, si no es un link
 * @property {boolean} [actual]  marca la página actual
 * @property {boolean} [separado]  va separado de los anteriores (por ejemplo, las destructivas)
 */

/**
 * @param {Object} props
 * @param {string} props.id
 * @param {'arriba' | 'abajo'} props.posicion  arriba: bajo el header; abajo: sobre la barra inferior
 * @param {import('../../core/html.js').HtmlSeguro} [props.encabezado]
 * @param {ItemMenu[]} props.items
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function menu({ id, posicion, encabezado, items }) {
  return html`<div class="ui-menu ui-menu--${posicion}" id="${id}" popover>
    ${encabezado ? html`<div class="ui-menu__encabezado">${encabezado}</div>` : ""}
    <ul class="ui-menu__lista" role="list">
      ${items.map((item) => {
        const contenido = html`${item.icono ? icono(item.icono) : ""}<span>${item.texto}</span>`;
        const clase = `ui-menu__item${item.separado ? " ui-menu__item--separado" : ""}`;
        return html`<li>${
          item.href
            ? html`<a class="${clase}" href="${item.href}" ${item.actual ? html`aria-current="page"` : ""}>${contenido}</a>`
            : html`<button class="${clase}" type="button" data-accion="${item.accion ?? ""}">${contenido}</button>`
        }</li>`;
      })}
    </ul>
  </div>`;
}
