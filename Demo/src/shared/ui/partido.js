/**
 * Fila de un partido: local, centro (la hora o el resultado) y visitante, con un detalle debajo.
 * Los nombres van pegados al centro, cada uno con su escudo, para leer el cruce de un vistazo.
 *
 * No conoce el dominio: recibe los equipos, los textos ya formateados y, si corresponde, el link y la acción.
 */

import { html } from "../../core/html.js";
import { escudo } from "./escudo.js";

/** @typedef {Pick<import('../../core/domain/modelos.js').Equipo, 'nombre' | 'iniciales' | 'escudo'>} EquipoDeFila */

/**
 * @param {Object} props
 * @param {EquipoDeFila} props.local
 * @param {EquipoDeFila} props.visitante
 * @param {string} props.centro  la hora ("14:00"), el resultado ("2 – 1") o "vs"
 * @param {boolean} [props.esResultado]  el centro es un resultado: va en negrita
 * @param {import('../../core/html.js').HtmlSeguro | string} [props.detalle]  cancha, horario o estado
 * @param {string} [props.href]  si viene, toda la fila es un link
 * @param {string} [props.etiqueta]  aria-label del link
 * @param {string} [props.marca]  texto corto que destaca la fila, por ejemplo "Tu equipo"
 * @param {import('../../core/html.js').HtmlSeguro} [props.accion]  un botón de ícono, a la derecha
 * @returns {import('../../core/html.js').HtmlSeguro}  un `<li>`: va dentro de `listaPartidos`
 */
export function filaPartido({ local, visitante, centro, esResultado = false, detalle, href, etiqueta, marca, accion }) {
  const cuerpo = html`<span class="ui-partido__equipo ui-partido__equipo--local">
      <span class="ui-partido__nombre">${local.nombre}</span>${escudo(local)}
    </span>
    <span class="ui-partido__centro${esResultado ? " ui-partido__centro--resultado" : ""}">${centro}</span>
    <span class="ui-partido__equipo ui-partido__equipo--visitante">
      ${escudo(visitante)}<span class="ui-partido__nombre">${visitante.nombre}</span>
    </span>
    ${detalle || marca
      ? html`<span class="ui-partido__detalle">${marca ? html`<span class="ui-partido__marca">${marca}</span>` : ""}${detalle ?? ""}</span>`
      : ""}`;

  const clases = ["ui-partido", marca && "ui-partido--destacado", accion && "ui-partido--con-accion"].filter(Boolean).join(" ");
  return html`<li class="${clases}">
    ${href
      ? html`<a class="ui-partido__cuerpo ui-partido__cuerpo--link" href="${href}" ${etiqueta ? html`aria-label="${etiqueta}"` : ""}>${cuerpo}</a>`
      : html`<div class="ui-partido__cuerpo">${cuerpo}</div>`}
    ${accion ? html`<div class="ui-partido__accion">${accion}</div>` : ""}
  </li>`;
}

/**
 * @param {(import('../../core/html.js').HtmlSeguro | string)[]} filas  resultados de `filaPartido`
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function listaPartidos(filas) {
  return html`<ul class="ui-partidos" role="list">${filas}</ul>`;
}
