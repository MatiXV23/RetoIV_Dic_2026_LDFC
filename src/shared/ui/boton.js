/**
 * Botón o link con aspecto de botón. Un solo `primario` por pantalla.
 * Los eventos se manejan por delegación: el botón lleva `data-accion` y la pantalla lo escucha.
 */

import { html } from "../../core/html.js";
import { icono } from "./icono.js";

/**
 * @param {Object} props
 * @param {string} props.texto  dice qué hace: "Inscribir jugador", nunca "Aceptar"
 * @param {'primario' | 'secundario' | 'fantasma' | 'peligro'} [props.variante]
 * @param {'button' | 'submit'} [props.tipo]
 * @param {import('./icono.js').NombreIcono} [props.icono]
 * @param {string} [props.accion]  valor de data-accion
 * @param {string} [props.valor]  valor de data-valor (por ejemplo un id)
 * @param {string} [props.href]  si viene, es un link
 * @param {boolean} [props.nuevaPestana]  el link se abre en otra pestaña (por ejemplo, un PDF)
 * @param {boolean} [props.descargar]  el link descarga el archivo
 * @param {boolean} [props.bloque]  ocupa todo el ancho
 * @param {boolean} [props.grande]  más alto (por ejemplo en el login)
 * @param {boolean} [props.soloIcono]  muestra solo el ícono; el texto queda como aria-label
 * @param {boolean} [props.deshabilitado]
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function boton({
  texto,
  variante = "secundario",
  tipo = "button",
  icono: nombreIcono,
  accion,
  valor,
  href,
  nuevaPestana = false,
  descargar = false,
  bloque = false,
  grande = false,
  soloIcono = false,
  deshabilitado = false,
}) {
  const clases = [
    "ui-boton",
    `ui-boton--${variante}`,
    bloque && "ui-boton--bloque",
    grande && "ui-boton--grande",
    soloIcono && "ui-boton--icono",
  ]
    .filter(Boolean)
    .join(" ");
  const contenido = html`${nombreIcono ? icono(nombreIcono) : ""}${soloIcono ? "" : html`<span>${texto}</span>`}`;

  if (href) {
    return html`<a class="${clases}" href="${href}" ${nuevaPestana ? html`target="_blank" rel="noopener"` : ""} ${descargar ? "download" : ""} ${soloIcono ? html`aria-label="${texto}"` : ""}>${contenido}</a>`;
  }
  return html`<button class="${clases}" type="${tipo}" data-accion="${accion ?? ""}" data-valor="${valor ?? ""}"
    ${soloIcono ? html`aria-label="${texto}"` : ""} ${deshabilitado ? "disabled" : ""}>${contenido}</button>`;
}
