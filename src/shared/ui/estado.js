/**
 * Badge de estado. Siempre ícono + texto: el estado nunca se comunica solo con color.
 */

import { html } from "../../core/html.js";
import { icono } from "./icono.js";

/**
 * @typedef {'habilitado' | 'no-habilitado' | 'pendiente' | 'vigente' | 'cumplida' | 'anulada' | 'deuda' | 'aviso'} TipoEstado
 */

/** @type {Record<TipoEstado, { tono: string, icono: import('./icono.js').NombreIcono, texto: string }>} */
const ESTADOS = {
  habilitado: { tono: "exito", icono: "check-circulo", texto: "Habilitado" },
  "no-habilitado": { tono: "peligro", icono: "x-circulo", texto: "No habilitado" },
  pendiente: { tono: "aviso", icono: "reloj", texto: "Pendiente" },
  vigente: { tono: "peligro", icono: "tarjeta", texto: "Vigente" },
  cumplida: { tono: "neutro", icono: "check", texto: "Cumplida" },
  anulada: { tono: "neutro", icono: "anulada", texto: "Anulada" },
  deuda: { tono: "aviso", icono: "dinero", texto: "Con deuda" },
  aviso: { tono: "aviso", icono: "alerta", texto: "Atención" },
};

/**
 * @param {TipoEstado} tipo
 * @param {string} [texto]  reemplaza el texto por defecto
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function estado(tipo, texto) {
  const e = ESTADOS[tipo];
  return html`<span class="ui-estado ui-estado--${e.tono}">${icono(e.icono, { tamano: "sm" })}<span>${texto ?? e.texto}</span></span>`;
}
