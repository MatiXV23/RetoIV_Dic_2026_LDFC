/**
 * ZONA COMPARTIDA: el botón flotante que abre el tutorial en un diálogo.
 * Va fuera de `#app`, así está en el sitio público, en el login y en la app, y no se pierde al cambiar de pantalla.
 * El tutorial es una página aparte (`src/assets/tutorial/`), que también se puede abrir sola.
 */

import { html, pintar } from "./core/html.js";
import { abrirDialogo } from "./shared/ui/dialogo.js";
import { icono } from "./shared/ui/icono.js";

const PAGINA = "src/assets/tutorial/index.html";

function abrirTutorial() {
  const { dialogo, cerrar } = abrirDialogo({
    titulo: "Tutorial",
    completo: true,
    // Con este nombre la página sabe que está dentro de la app y usa el tema claro.
    contenido: html`<iframe class="l-tutorial__pagina" name="tutorial-en-la-app" src="${PAGINA}" title="Tutorial de la app"></iframe>`,
  });
  const pagina = /** @type {HTMLIFrameElement} */ (dialogo.querySelector("iframe"));
  // Con el foco dentro de la página, Esc no le llega al diálogo. Si hay una captura ampliada, Esc cierra solo la captura.
  pagina.addEventListener("load", () => {
    pagina.contentWindow?.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape" && !pagina.contentDocument?.querySelector("dialog[open]")) cerrar();
    });
  });
}

/** Agrega el botón a la página. Se llama una sola vez, al arrancar. */
export function montarBotonTutorial() {
  const lugar = document.createElement("div");
  lugar.className = "l-tutorial";
  pintar(
    lugar,
    html`<button class="l-tutorial__boton" type="button" aria-label="Ver tutorial" aria-haspopup="dialog">
      ${icono("ayuda", { tamano: "lg" })}<span class="l-tutorial__texto">Ver tutorial</span>
    </button>`,
  );
  lugar.querySelector("button")?.addEventListener("click", abrirTutorial);
  document.body.append(lugar);
}
