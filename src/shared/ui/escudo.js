/** Escudo del equipo (24 o 32 px) o, si falta, sus iniciales en un círculo neutro. */

import { html } from "../../core/html.js";

/**
 * @param {Pick<import('../../core/domain/modelos.js').Equipo, 'nombre' | 'iniciales' | 'escudo'>} equipo
 * @param {{ tamano?: 'sm' | 'md' }} [opciones]
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function escudo(equipo, { tamano = "sm" } = {}) {
  if (equipo.escudo) {
    return html`<img class="ui-escudo ui-escudo--${tamano}" src="${equipo.escudo}" alt="" loading="lazy">`;
  }
  return html`<span class="ui-escudo ui-escudo--${tamano} ui-escudo--iniciales" aria-hidden="true">${equipo.iniciales}</span>`;
}
