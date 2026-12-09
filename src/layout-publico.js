/** ZONA COMPARTIDA: el marco del sitio público. Se ve sin sesión; no tiene buscador de jugadores ni menú de la app. */

import { html, pintar } from "./core/html.js";
import { HASH_ENTRAR, HASH_PUBLICO } from "./rutas.js";
import { boton } from "./shared/ui/boton.js";

/**
 * Pinta el marco y devuelve el contenedor donde van las pantallas.
 * @param {HTMLElement} raiz
 * @param {{ rutas: import('./rutas.js').RutaPublica[] }} props
 * @returns {HTMLElement}
 */
export function pintarLayoutPublico(raiz, { rutas }) {
  pintar(
    raiz,
    html`<div class="l-publico">
      <header class="l-header">
        <a class="l-header__marca" href="${HASH_PUBLICO}" aria-label="Fútbol Comercial: ir al fixture">
          <img class="l-header__logo" src="src/assets/isotipo-circular.svg" alt="">
          <span class="l-header__nombre">Fútbol Comercial</span>
        </a>
        <nav class="l-publico__nav" aria-label="Secciones">
          ${rutas.filter((r) => r.menu).map((r) => html`<a class="l-publico__link" href="#/${r.patron}" data-seccion="${r.patron}">${r.menu}</a>`)}
        </nav>
        <div class="l-publico__entrar">${boton({ texto: "Entrar", href: HASH_ENTRAR })}</div>
      </header>
      <main class="l-main" id="contenido" tabindex="-1"></main>
    </div>`,
  );
  return /** @type {HTMLElement} */ (raiz.querySelector("#contenido"));
}
