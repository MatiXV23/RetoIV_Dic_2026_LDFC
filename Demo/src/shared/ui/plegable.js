/**
 * Tarjeta plegable sobre `<details>` nativo: un resumen que se toca para ver el contenido.
 * La flecha de la derecha dice que se abre; gira cuando está abierta.
 *
 * No guarda estado. Si la pantalla quiere recordar qué quedó abierto al volver a pintar, pasa `clave`
 * (queda en `data-plegable`) y escucha el evento `toggle` en captura.
 */

import { html } from "../../core/html.js";
import { icono } from "./icono.js";

/**
 * @param {Object} props
 * @param {import('../../core/html.js').HtmlSeguro | string} props.titulo
 * @param {import('../../core/html.js').HtmlSeguro | string} [props.detalle]  dato corto al lado del título
 * @param {import('../../core/html.js').HtmlSeguro | string} [props.fin]  a la derecha, antes de la flecha (un estado, un resumen)
 * @param {import('../../core/html.js').HtmlSeguro | string} props.contenido
 * @param {boolean} [props.abierto]
 * @param {boolean} [props.destacado]  se despega un poco del resto (por ejemplo, la próxima fecha)
 * @param {boolean} [props.conAire]  el contenido lleva padding; sin esto llega a los bordes (para listas de filas)
 * @param {string} [props.clave]  valor de data-plegable
 * @returns {import('../../core/html.js').HtmlSeguro}
 */
export function plegable({ titulo, detalle, fin, contenido, abierto = false, destacado = false, conAire = false, clave }) {
  return html`<details class="ui-plegable${destacado ? " ui-plegable--destacado" : ""}" ${clave ? html`data-plegable="${clave}"` : ""} ${abierto ? "open" : ""}>
    <summary class="ui-plegable__resumen">
      <span class="ui-plegable__titulo">${titulo}</span>
      ${detalle ? html`<span class="ui-plegable__detalle">${detalle}</span>` : ""}
      <span class="ui-plegable__fin">${fin ?? ""}<span class="ui-plegable__flecha">${icono("derecha")}</span></span>
    </summary>
    <div class="ui-plegable__contenido${conAire ? " ui-plegable__contenido--aire" : ""}">${contenido}</div>
  </details>`;
}
