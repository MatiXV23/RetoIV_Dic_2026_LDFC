/**
 * Contabilidad. Pantalla vacía de la iteración 0: se arma en la iteración 3 (ver PLAN.md → Plan de iteraciones).
 */

import { equipoDelUsuario } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { html, pintar } from "../../core/html.js";
import { vacio } from "../../shared/ui/vacio.js";

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export function render(contenedor, _params) {
  const titulo = equipoDelUsuario(usuarioActual()) ? "Deuda" : "Contabilidad";
  pintar(
    contenedor,
    html`<section class="l-pagina f-contabilidad">
      <header class="l-pagina__encabezado">
        <div class="l-pagina__titulos">
          <h1>${titulo}</h1>
          <p class="l-pagina__subtitulo">Cargos, movimientos y deudas.</p>
        </div>
      </header>
      ${vacio({
        icono: "dinero",
        titulo: "Esta pantalla se arma en la iteración 3",
        texto: html`<ul class="f-contabilidad__pendiente">
          <li>El tesorero registra ingresos y egresos con rubro, subrubro y comprobante.</li>
          <li>Estado de deuda por equipo y por jugador.</li>
          <li>El delegado ve solo la deuda de su equipo (C-21).</li>
        </ul>`,
      })}
    </section>`,
  );
}
