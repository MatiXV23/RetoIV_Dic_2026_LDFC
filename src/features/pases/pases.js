/**
 * Pases. Pantalla vacía de la iteración 0: se arma en la iteración 3 (ver PLAN.md → Plan de iteraciones).
 */

import { html, pintar } from "../../core/html.js";
import { vacio } from "../../shared/ui/vacio.js";

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export function render(contenedor, _params) {
  const titulo = "Pases";
  pintar(
    contenedor,
    html`<section class="l-pagina f-pases">
      <header class="l-pagina__encabezado">
        <div class="l-pagina__titulos">
          <h1>${titulo}</h1>
          <p class="l-pagina__subtitulo">Cambios de equipo entre temporadas y el día de pases.</p>
        </div>
      </header>
      ${vacio({
        icono: "pase",
        titulo: "Esta pantalla se arma en la iteración 3",
        texto: html`<ul class="f-pases__pendiente">
          <li>El delegado solicita el pase en el período habilitado.</li>
          <li>El pase genera su cargo.</li>
          <li>Marca de descartado por jugar en la liga oficial.</li>
        </ul>`,
      })}
    </section>`,
  );
}
