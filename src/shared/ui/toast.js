/**
 * Toasts de confirmación. Se anuncian con aria-live (la región la pone el layout con `regionToasts`).
 */

import { html, pintar } from "../../core/html.js";
import { icono } from "./icono.js";

const DURACION_VISIBLE_MS = 4000;

/** @returns {import('../../core/html.js').HtmlSeguro} */
export function regionToasts() {
  return html`<div class="ui-toast-region" role="status" aria-live="polite"></div>`;
}

/**
 * @param {string} texto
 * @param {{ tono?: 'exito' | 'peligro' | 'info' }} [opciones]
 */
export function mostrarToast(texto, { tono = "exito" } = {}) {
  const region = document.querySelector(".ui-toast-region");
  if (!region) return;
  const el = document.createElement("div");
  el.className = `ui-toast ui-toast--${tono}`;
  const nombre = tono === "exito" ? "check-circulo" : tono === "peligro" ? "x-circulo" : "info";
  pintar(el, html`<span class="ui-toast__icono">${icono(nombre)}</span><span>${texto}</span>`);
  region.append(el);
  setTimeout(() => {
    el.classList.add("ui-toast--saliendo");
    el.addEventListener("animationend", () => el.remove(), { once: true });
  }, DURACION_VISIBLE_MS);
}
