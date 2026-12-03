/**
 * Inicio. Pantalla vacía de la iteración 0: se arma en la iteración 4 (ver PLAN.md → Plan de iteraciones).
 */

import { html, pintar } from "../../core/html.js";
import { vacio } from "../../shared/ui/vacio.js";

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export function render(contenedor, _params) {
  const titulo = "Inicio";
  pintar(
    contenedor,
    html`<section class="l-pagina f-inicio">
      <header class="l-pagina__encabezado">
        <div class="l-pagina__titulos">
          <h1>${titulo}</h1>
          <p class="l-pagina__subtitulo">Lo primero que ves al entrar, distinto según el rol.</p>
        </div>
      </header>
      ${vacio({
        icono: "inicio",
        titulo: "Esta pantalla se arma en la iteración 4",
        texto: html`<ul class="f-inicio__pendiente">
          <li>Próximos partidos con un indicador del tipo “3 no habilitados”.</li>
          <li>El delegado ve primero los de su equipo.</li>
          <li>Accesos directos a lo que más se usa.</li>
        </ul>`,
      })}
    </section>`,
  );
}
