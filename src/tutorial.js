/**
 * ZONA COMPARTIDA: el botón flotante que abre el tutorial en un diálogo.
 * Va fuera de `#app`, así está en el sitio público, en el login y en la app, y no se pierde al cambiar de pantalla.
 * Al lado va el botón "MVP" (`mvp.js`).
 * El tutorial es una página aparte (`src/assets/tutorial/`), que también se puede abrir sola. Se abre en la guía de
 * la pantalla que se está viendo; desde ahí se llega a las demás.
 */

import { html, pintar } from "./core/html.js";
import { abrirDialogo } from "./shared/ui/dialogo.js";
import { icono } from "./shared/ui/icono.js";

const PAGINA = "src/assets/tutorial/index.html";

/** La guía del tutorial que corresponde a cada pantalla (primer tramo de la ruta). Las demás abren el inicio. */
const GUIA_DE_PANTALLA = {
  "lista-buena-fe": "habilitacion",
  jugadores: "habilitacion",
  habilitaciones: "habilitacion",
  rivales: "habilitacion",
  partidos: "partido",
  contabilidad: "caja",
  cuentas: "cuentas",
  tabla: "tabla",
  sanciones: "sanciones",
  temporada: "temporada",
  equipos: "equipos",
  usuarios: "usuarios",
  noticias: "noticias",
  entrar: "entrar",
};

/** @returns {string} La guía para la pantalla que se está viendo, o "inicio". */
function guiaActual() {
  const [primero, segundo] = location.hash.replace(/^#\/?/, "").split("/");
  if (primero === "publico") return segundo === "tabla" ? "tabla" : segundo === "noticias" ? "noticias" : "entrar";
  return GUIA_DE_PANTALLA[/** @type {keyof typeof GUIA_DE_PANTALLA} */ (primero)] ?? "inicio";
}

function abrirTutorial() {
  const { dialogo, cerrar } = abrirDialogo({
    titulo: "Tutorial",
    completo: true,
    // Con este nombre la página sabe que está dentro de la app y usa el tema claro.
    contenido: html`<iframe class="l-flotantes__pagina" name="tutorial-en-la-app" src="${`${PAGINA}#${guiaActual()}`}" title="Tutorial de la app"></iframe>`,
  });
  const pagina = /** @type {HTMLIFrameElement} */ (dialogo.querySelector("iframe"));
  // Con el foco dentro de la página, Esc no le llega al diálogo. Si hay una captura ampliada, Esc cierra solo la captura.
  pagina.addEventListener("load", () => {
    pagina.contentWindow?.addEventListener("keydown", (evento) => {
      if (evento.key === "Escape" && !pagina.contentDocument?.querySelector("dialog[open]")) cerrar();
    });
  });
}

/**
 * El lugar fijo, abajo a la derecha, donde van los botones de ayuda (MVP y tutorial). Fuera de `#app`, así no se
 * pierden al cambiar de pantalla.
 * @returns {HTMLElement}
 */
export function lugarDeBotonesFlotantes() {
  const existente = /** @type {HTMLElement | null} */ (document.querySelector(".l-flotantes"));
  if (existente) return existente;
  const lugar = document.createElement("div");
  lugar.className = "l-flotantes";
  document.body.append(lugar);
  return lugar;
}

/** Agrega el botón a la página. Se llama una sola vez, al arrancar. */
export function montarBotonTutorial() {
  const envoltorio = document.createElement("div");
  pintar(
    envoltorio,
    html`<button class="l-flotantes__boton" type="button" aria-label="Ver tutorial" aria-haspopup="dialog">
      ${icono("ayuda", { tamano: "lg" })}<span class="l-flotantes__texto">Ver tutorial</span>
    </button>`,
  );
  const boton = /** @type {HTMLButtonElement} */ (envoltorio.firstElementChild);
  boton.addEventListener("click", abrirTutorial);
  lugarDeBotonesFlotantes().append(boton);
}
