/**
 * Tabla en desktop y lista de filas en mobile (el mismo HTML; cambia el CSS).
 * En mobile cada fila muestra lo principal arriba, con un dato destacado a la derecha, y el resto debajo.
 * Con búsqueda arriba, orden por encabezado y "Mostrar más" para listas largas.
 *
 * No guarda estado: la pantalla tiene el texto buscado, el orden y cuántos mostrar, y vuelve a pintar.
 * Eventos que emite (por delegación, con data-accion):
 * - `ordenar` con data-valor = clave de la columna
 * - `mostrar-mas`
 * Y el input de búsqueda tiene la clase `ui-lista-tabla__input` (escuchá `input`).
 */

import { html } from "../../core/html.js";
import { icono } from "./icono.js";

/**
 * @typedef {Object} Columna
 * @property {string} clave
 * @property {string} titulo
 * @property {boolean} [ordenable]
 * @property {boolean} [numerica]  alinea a la derecha con números tabulares
 * @property {boolean} [principal]  en mobile es el título de la fila
 * @property {boolean} [fin]  en mobile va a la derecha del título, sin rótulo (un estado, un monto o un botón)
 * @property {boolean} [soloDesktop]  se oculta en mobile
 * @property {boolean} [sinEtiqueta]  en mobile no muestra el rótulo (por ejemplo, un botón de tres puntos)
 */

/**
 * @typedef {Object} Fila
 * @property {string} id
 * @property {string} [href]  si viene, toda la fila es un link (va en la celda principal)
 * @property {string} [accion]  si viene (y no hay href), toda la fila es un botón que emite esa acción con data-valor = `valor`
 * @property {string} [valor]  valor de la acción de la fila; si falta, se usa el id
 * @property {Record<string, import('../../core/html.js').HtmlSeguro | string | number>} celdas
 * @property {boolean} [atenuada]  por ejemplo, un registro anulado o dado de baja
 */

/**
 * Campo de búsqueda para poner arriba de la lista.
 * @param {{ id: string, etiqueta: string, placeholder: string, valor?: string }} props
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function busquedaLista({ id, etiqueta, placeholder, valor = "" }) {
  return html`<div class="ui-lista-tabla__busqueda">
    <label class="u-oculto-visual" for="${id}">${etiqueta}</label>
    <span class="ui-lista-tabla__lupa">${icono("buscar")}</span>
    <input class="ui-lista-tabla__input" id="${id}" type="search" placeholder="${placeholder}" value="${valor}" autocomplete="off">
  </div>`;
}

/**
 * @param {Object} props
 * @param {string} props.etiqueta  caption accesible de la tabla
 * @param {Columna[]} props.columnas
 * @param {Fila[]} props.filas  ya filtradas y ordenadas
 * @param {{ clave: string, desc: boolean } | null} [props.orden]
 * @param {number} [props.total]  si hay más filas que las mostradas, aparece "Mostrar más"
 * @param {import('../../core/html.js').HtmlSeguro} [props.vacio]  qué mostrar si no hay filas
 * @param {boolean} [props.compacta]  en mobile sigue siendo una tabla, más densa (pocas columnas cortas, como las posiciones)
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function listaTabla({ etiqueta, columnas, filas, orden = null, total, vacio, compacta = false }) {
  if (!filas.length && vacio) return vacio;
  const quedan = (total ?? filas.length) - filas.length;

  return html`<div class="ui-lista-tabla${compacta ? " ui-lista-tabla--compacta" : ""}">
    <table class="ui-lista-tabla__tabla">
      <caption class="u-oculto-visual">${etiqueta}</caption>
      <thead>
        <tr>
          ${columnas.map((c) => {
            const activo = orden?.clave === c.clave;
            const aria = activo ? (orden?.desc ? "descending" : "ascending") : null;
            const clases = `ui-lista-tabla__th${c.numerica ? " ui-lista-tabla__th--numerica" : ""}${c.soloDesktop ? " ui-lista-tabla__celda--desktop" : ""}`;
            return html`<th class="${clases}" scope="col" ${aria ? html`aria-sort="${aria}"` : ""}>
              ${c.ordenable
                ? html`<button class="ui-lista-tabla__ordenar" type="button" data-accion="ordenar" data-valor="${c.clave}">
                    ${c.titulo}<span class="ui-lista-tabla__flecha" aria-hidden="true">${activo ? (orden?.desc ? "↓" : "↑") : "↕"}</span>
                  </button>`
                : c.titulo}
            </th>`;
          })}
        </tr>
      </thead>
      <tbody>
        ${filas.map(
          (f) => html`<tr class="ui-lista-tabla__fila${f.href || f.accion ? " ui-lista-tabla__fila--link" : ""}${f.atenuada ? " ui-lista-tabla__fila--atenuada" : ""}">
            ${columnas.map((c) => {
              const clases = [
                "ui-lista-tabla__celda",
                c.numerica && "ui-lista-tabla__celda--numerica",
                c.principal && "ui-lista-tabla__celda--principal",
                c.fin && "ui-lista-tabla__celda--fin",
                c.soloDesktop && "ui-lista-tabla__celda--desktop",
              ]
                .filter(Boolean)
                .join(" ");
              const valor = f.celdas[c.clave] ?? "";
              const contenido = !c.principal
                ? valor
                : f.href
                  ? html`<a class="ui-lista-tabla__link" href="${f.href}">${valor}</a>`
                  : f.accion
                    ? html`<button class="ui-lista-tabla__link" type="button" data-accion="${f.accion}" data-valor="${f.valor ?? f.id}">${valor}</button>`
                    : valor;
              return html`<td class="${clases}" data-etiqueta="${c.principal || c.fin || c.sinEtiqueta ? "" : c.titulo}">${contenido}</td>`;
            })}
          </tr>`,
        )}
      </tbody>
    </table>
    ${quedan > 0
      ? html`<div class="ui-lista-tabla__mas">
          <button class="ui-lista-tabla__boton-mas" type="button" data-accion="mostrar-mas">Mostrar más (quedan ${quedan})</button>
        </div>`
      : ""}
  </div>`;
}

/**
 * Ordena filas de datos por una clave. Utilidad para las pantallas.
 * @template T
 * @param {T[]} items
 * @param {(item: T) => string | number} valor
 * @param {boolean} desc
 * @returns {T[]}
 */
export function ordenarPor(items, valor, desc) {
  const copia = [...items].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    const r = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "es");
    return desc ? -r : r;
  });
  return copia;
}

/**
 * Normaliza un texto para buscar sin importar tildes ni mayúsculas.
 * @param {string} texto
 */
export function normalizarBusqueda(texto) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}
