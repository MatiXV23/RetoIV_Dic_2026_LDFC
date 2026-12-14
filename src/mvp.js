/**
 * ZONA COMPARTIDA: el botón "MVP", al lado del tutorial. Abre un panel que explica qué de la pantalla actual entra en
 * el MVP, qué queda fuera y qué se recomienda sumar después, y numera esos puntos sobre la pantalla real.
 * El panel es un <dialog> no modal: la pantalla sigue a la vista (y se puede usar) mientras se lee.
 * Las señales son una clase y un atributo en el elemento señalado: nada de estilos inline.
 */

import { usuarioActual } from "./core/auth/sesion.js";
import { html, pintar } from "./core/html.js";
import { icono } from "./shared/ui/icono.js";
import { lugarDeBotonesFlotantes } from "./tutorial.js";
import { PANTALLAS, URL_HISTORIAS, clavePantalla } from "./mvp-datos.js";

/** @typedef {import('./mvp-datos.js').PuntoMvp} PuntoMvp */
/** @typedef {import('./mvp-datos.js').EstadoMvp} EstadoMvp */

/** @type {Record<EstadoMvp, { titulo: string, corto: string, icono: import('./shared/ui/icono.js').NombreIcono }>} */
const ESTADOS = {
  mvp: { titulo: "Entra en el MVP", corto: "MVP", icono: "check-circulo" },
  expansion: { titulo: "Expansión recomendada", corto: "Expansión", icono: "mas" },
  fuera: { titulo: "Fuera del MVP", corto: "Fuera", icono: "x-circulo" },
};
const ORDEN = /** @type {EstadoMvp[]} */ (["mvp", "expansion", "fuera"]);

const CLASE_MARCA = "l-mvp-marca";

/** @type {HTMLDialogElement | null} */ let panel = null;
/** @type {HTMLButtonElement | null} */ let botonMvp = null;
let senalar = true;
/** @type {MutationObserver | null} */ let observador = null;
/** @type {number | undefined} */ let espera;
/** Los elementos señalados, para limpiarlos. @type {HTMLElement[]} */ let marcados = [];
/** Los puntos de la pantalla con su elemento, si está a la vista. @type {{ punto: PuntoMvp, elemento: HTMLElement | null, numero: number | null }[]} */
let puntos = [];

/** Qué pantalla se ve: el login y el sitio público no dependen del hash. */
function pantallaActual() {
  if (document.querySelector(".f-login")) return "entrar";
  if (document.querySelector(".l-publico")) return "publico";
  return clavePantalla(location.hash);
}

/** El rol de quien mira, para mostrar solo los puntos que le tocan. */
function publicoActual() {
  if (document.querySelector(".f-login, .l-publico")) return "publico";
  return usuarioActual()?.rol ?? "publico";
}

/** @param {Element | null} el */
const estaVisible = (el) => !!el && el.getClientRects().length > 0;

/**
 * El elemento que lleva la señal. Siempre es el mismo elemento: si se subiera a un contenedor que no recorta, la
 * señal podría terminar rodeando la página entera.
 * @param {HTMLElement} el
 */
function portadorDeMarca(el) {
  return el;
}

/**
 * Si el elemento recorta lo que sobresale (controles segmentados, plegables), deja de hacerlo mientras está numerado,
 * así el número no queda cortado.
 * @param {HTMLElement} el
 */
function recorta(el) {
  const estilo = getComputedStyle(el);
  return estilo.overflowX !== "visible" || estilo.overflowY !== "visible";
}

function limpiarMarcas() {
  for (const el of marcados) {
    el.classList.remove(CLASE_MARCA, `${CLASE_MARCA}--mvp`, `${CLASE_MARCA}--fuera`, `${CLASE_MARCA}--expansion`, `${CLASE_MARCA}--relativa`, `${CLASE_MARCA}--sin-recorte`, `${CLASE_MARCA}--foco`);
    delete el.dataset.mvpNumero;
  }
  marcados = [];
}

function marcar() {
  limpiarMarcas();
  if (!senalar) return;
  for (const { punto, elemento, numero } of puntos) {
    if (!elemento || numero === null) continue;
    const portador = portadorDeMarca(elemento);
    const yaMarcado = marcados.includes(portador);
    portador.classList.add(CLASE_MARCA, `${CLASE_MARCA}--${punto.estado}`);
    if (getComputedStyle(portador).position === "static") portador.classList.add(`${CLASE_MARCA}--relativa`);
    if (recorta(portador)) portador.classList.add(`${CLASE_MARCA}--sin-recorte`);
    // Si dos puntos caen en el mismo lugar, el número muestra los dos.
    portador.dataset.mvpNumero = yaMarcado ? `${portador.dataset.mvpNumero} · ${numero}` : String(numero);
    if (!yaMarcado) marcados.push(portador);
  }
}

/** Busca los elementos de los puntos de la pantalla y los numera en el orden de la lista. */
function ubicarPuntos() {
  const pantalla = PANTALLAS[pantallaActual()];
  const quien = publicoActual();
  const delPublico = (pantalla?.puntos ?? []).filter((p) => !p.para || p.para.includes(/** @type {any} */ (quien)));
  const ordenados = ORDEN.flatMap((estado) => delPublico.filter((p) => p.estado === estado));
  let numero = 0;
  puntos = ordenados.map((punto) => {
    const candidato = punto.selector ? /** @type {HTMLElement | null} */ ([...document.querySelectorAll(punto.selector)].find(estaVisible) ?? null) : null;
    return { punto, elemento: candidato, numero: candidato ? ++numero : null };
  });
}

/** @param {{ punto: PuntoMvp, elemento: HTMLElement | null, numero: number | null }} x @param {number} i */
function filaPunto(x, i) {
  const { punto, elemento, numero } = x;
  const estado = ESTADOS[punto.estado];
  const contenido = html`<span class="l-mvp-punto__indicador" aria-hidden="true">${numero ?? icono(estado.icono)}</span>
    <span class="l-mvp-punto__cuerpo">
      <span class="l-mvp-punto__titulo">${punto.titulo}</span>
      <span class="l-mvp-punto__texto">${punto.texto}</span>
      <span class="l-mvp-punto__pie">
        <span class="l-mvp-punto__historias">${punto.historias.join(" · ")}</span>
        ${!elemento && punto.selector && punto.pista ? html`<span class="l-mvp-punto__pista">${punto.pista}</span>` : ""}
      </span>
    </span>`;
  return html`<li class="l-mvp-punto l-mvp-punto--${punto.estado}">
    ${elemento
      ? html`<button class="l-mvp-punto__boton" type="button" data-accion="ir-a-punto" data-valor="${String(i)}" aria-label="${`${numero}. ${punto.titulo}: mostrar en la pantalla`}">${contenido}</button>`
      : html`<div class="l-mvp-punto__boton l-mvp-punto__boton--quieto">${contenido}</div>`}
  </li>`;
}

function pintarPanel() {
  if (!panel) return;
  const clave = pantallaActual();
  const pantalla = PANTALLAS[clave];
  const cuenta = (/** @type {EstadoMvp} */ e) => puntos.filter((x) => x.punto.estado === e).length;

  pintar(
    panel,
    html`<header class="l-mvp-panel__encabezado">
        <div class="l-mvp-panel__titulos">
          <p class="l-mvp-panel__sobre">Qué entra en el MVP</p>
          <h2 class="l-mvp-panel__titulo" id="l-mvp-titulo">${pantalla?.titulo ?? "Esta pantalla"}</h2>
        </div>
        <button class="l-mvp-panel__cerrar" type="button" data-accion="cerrar-mvp" aria-label="Cerrar">${icono("cerrar")}</button>
      </header>
      <div class="l-mvp-panel__cuerpo">
        ${pantalla?.resumen ? html`<p class="l-mvp-panel__resumen">${pantalla.resumen}</p>` : ""}
        <ul class="l-mvp-panel__conteo" role="list" aria-label="Resumen de la pantalla">
          ${ORDEN.map((e) => html`<li class="l-mvp-panel__cuenta l-mvp-panel__cuenta--${e}">${icono(ESTADOS[e].icono)}<span><strong>${cuenta(e)}</strong> ${ESTADOS[e].corto}</span></li>`)}
        </ul>
        <label class="l-mvp-panel__senalar">
          <input type="checkbox" data-accion="senalar" ${senalar ? "checked" : ""}>
          <span>Numerar en la pantalla</span>
        </label>
        ${puntos.length
          ? ORDEN.map((estado) => {
              const delEstado = puntos.map((x, i) => ({ x, i })).filter(({ x }) => x.punto.estado === estado);
              if (!delEstado.length) return "";
              return html`<section class="l-mvp-panel__grupo" aria-labelledby="l-mvp-grupo-${estado}">
                <h3 class="l-mvp-panel__grupo-titulo l-mvp-panel__grupo-titulo--${estado}" id="l-mvp-grupo-${estado}">${icono(ESTADOS[estado].icono)} ${ESTADOS[estado].titulo}</h3>
                <ol class="l-mvp-panel__puntos" role="list">${delEstado.map(({ x, i }) => filaPunto(x, i))}</ol>
              </section>`;
            })
          : html`<p class="l-mvp-panel__resumen">Esta pantalla no tiene puntos propios del MVP.</p>`}
      </div>
      <footer class="l-mvp-panel__pie">
        <a class="l-mvp-panel__link" href="${URL_HISTORIAS}" target="_blank" rel="noopener">Ver todas las historias de usuario ${icono("derecha")}</a>
      </footer>`,
  );
}

function actualizar() {
  // Si algo sacó el panel de la página, se limpian también las señales.
  if (panel && !panel.isConnected) return cerrarPanel();
  if (!panel?.open) return;
  ubicarPuntos();
  // Si el foco estaba en el panel, se conserva al repintar.
  const enfocado = document.activeElement && panel.contains(document.activeElement) ? document.activeElement.getAttribute("data-valor") ?? document.activeElement.getAttribute("data-accion") : null;
  pintarPanel();
  marcar();
  if (enfocado) /** @type {HTMLElement | null} */ (panel.querySelector(`[data-valor="${enfocado}"], [data-accion="${enfocado}"]`))?.focus();
}

/** Repinta cuando la pantalla termina de cargar o cambia (las pantallas pintan en dos tiempos: skeleton y datos). */
function actualizarEnUnRato() {
  clearTimeout(espera);
  espera = window.setTimeout(actualizar, 150);
}

/** @param {number} indice */
function irAPunto(indice) {
  const x = puntos[indice];
  if (!x?.elemento) return;
  const portador = portadorDeMarca(x.elemento);
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  portador.scrollIntoView({ block: "start", behavior: reducido ? "auto" : "smooth" });
  if (!senalar) {
    senalar = true;
    marcar();
    pintarPanel();
  }
  marcados.forEach((el) => el.classList.remove(`${CLASE_MARCA}--foco`));
  portador.classList.add(`${CLASE_MARCA}--foco`);
}

function cerrarPanel() {
  if (!panel) return;
  const saliente = panel;
  panel = null;
  observador?.disconnect();
  observador = null;
  window.removeEventListener("hashchange", actualizarEnUnRato);
  limpiarMarcas();
  document.body.classList.remove("l-con-panel-mvp");
  botonMvp?.setAttribute("aria-expanded", "false");
  saliente.classList.add("l-mvp-panel--saliendo");
  const animaciones = saliente.getAnimations();
  Promise.all(animaciones.map((a) => a.finished.catch(() => {}))).then(() => saliente.remove());
  botonMvp?.focus();
}

function abrirPanel() {
  if (panel) return cerrarPanel();
  panel = document.createElement("dialog");
  panel.className = "l-mvp-panel";
  panel.setAttribute("aria-labelledby", "l-mvp-titulo");
  document.body.append(panel);
  document.body.classList.add("l-con-panel-mvp");
  botonMvp?.setAttribute("aria-expanded", "true");
  panel.show(); // no modal: la pantalla sigue a la vista
  ubicarPuntos();
  pintarPanel();
  marcar();
  /** @type {HTMLElement | null} */ (panel.querySelector(".l-mvp-panel__cerrar"))?.focus();

  panel.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    const accion = objetivo?.getAttribute("data-accion");
    if (accion === "cerrar-mvp") cerrarPanel();
    if (accion === "ir-a-punto") irAPunto(Number(objetivo?.getAttribute("data-valor")));
  });
  panel.addEventListener("change", (evento) => {
    const control = /** @type {HTMLInputElement} */ (evento.target);
    if (control.getAttribute("data-accion") !== "senalar") return;
    senalar = control.checked;
    marcar();
  });
  panel.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      evento.preventDefault();
      cerrarPanel();
    }
  });

  window.addEventListener("hashchange", actualizarEnUnRato);
  observador = new MutationObserver((cambios) => {
    // Solo los cambios de la pantalla, no los del propio panel.
    if (cambios.some((c) => panel && !panel.contains(c.target))) actualizarEnUnRato();
  });
  observador.observe(document.body, { childList: true, subtree: true });
}

/** Agrega el botón "MVP" junto al del tutorial. Se llama una sola vez, al arrancar. */
export function montarBotonMvp() {
  const lugar = lugarDeBotonesFlotantes();
  const envoltorio = document.createElement("div");
  pintar(
    envoltorio,
    html`<button class="l-flotantes__boton l-flotantes__boton--mvp" type="button" aria-expanded="false" aria-label="Qué entra en el MVP en esta pantalla">
      ${icono("check-circulo", { tamano: "lg" })}<span class="l-flotantes__texto-siempre">MVP</span>
    </button>`,
  );
  botonMvp = /** @type {HTMLButtonElement} */ (envoltorio.firstElementChild);
  botonMvp.addEventListener("click", abrirPanel);
  lugar.prepend(botonMvp);
}
