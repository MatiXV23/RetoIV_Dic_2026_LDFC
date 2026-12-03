/**
 * Habilitaciones. Pantalla vacía de la iteración 0: se arma en la iteración 3 (ver PLAN.md → Plan de iteraciones).
 */

import { html, pintar } from "../../core/html.js";
import { vacio } from "../../shared/ui/vacio.js";

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export function render(contenedor, _params) {
  const titulo = "Habilitaciones";
  pintar(
    contenedor,
    html`<section class="l-pagina f-habilitaciones">
      <header class="l-pagina__encabezado">
        <div class="l-pagina__titulos">
          <h1>${titulo}</h1>
          <p class="l-pagina__subtitulo">Quién puede jugar el próximo partido o en una fecha elegida.</p>
        </div>
      </header>
      ${vacio({
        icono: "check-circulo",
        titulo: "Esta pantalla se arma en la iteración 3",
        texto: html`<ul class="f-habilitaciones__pendiente">
          <li>Lista por equipo con el estado y los motivos.</li>
          <li>Cálculo para cualquier fecha, para responder protestas.</li>
        </ul>`,
      })}
    </section>`,
  );
}
