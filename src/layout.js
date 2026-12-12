/**
 * ZONA COMPARTIDA: el marco de la app con sesión iniciada.
 * Header (logo, buscador de jugador siempre visible y menú de usuario), menú lateral en desktop
 * y barra inferior en mobile (4 ítems + "Más").
 */

import { equipoDelUsuario, nombreRol, puede } from "./core/auth/permisos.js";
import { buscarJugadores } from "./core/data/jugadores.js";
import { enlace } from "./core/router.js";
import { formatearCedula, formatearFechaCorta, hoyIso } from "./core/formato.js";
import { html, pintar } from "./core/html.js";
import { buscador, resultadosBuscador } from "./shared/ui/buscador.js";
import { escudo } from "./shared/ui/escudo.js";
import { estado } from "./shared/ui/estado.js";
import { icono } from "./shared/ui/icono.js";
import { menu } from "./shared/ui/menu.js";
import { regionToasts } from "./shared/ui/toast.js";

/** @typedef {import('./rutas.js').Ruta} Ruta */
/** @typedef {import('./core/domain/modelos.js').Usuario} Usuario */
/** @typedef {import('./core/domain/modelos.js').Equipo} Equipo */

const ITEMS_EN_BARRA = 4;

/** Para soltar los listeners globales del layout anterior al volver a pintarlo. */
let listenersGlobales = new AbortController();
const ESPERA_BUSQUEDA_MS = 120;

/**
 * @param {Ruta} ruta
 * @param {Usuario} usuario
 */
export function tituloDeRuta(ruta, usuario) {
  return equipoDelUsuario(usuario) && ruta.tituloDelegado ? ruta.tituloDelegado : ruta.titulo;
}

/**
 * Título para la barra inferior de mobile.
 * @param {Ruta} ruta
 * @param {Usuario} usuario
 */
function tituloCortoDeRuta(ruta, usuario) {
  return equipoDelUsuario(usuario) && ruta.tituloDelegado ? ruta.tituloDelegado : (ruta.tituloCorto ?? ruta.titulo);
}

/**
 * Pinta el layout y devuelve el contenedor donde van las pantallas.
 * @param {HTMLElement} raiz
 * @param {Object} props
 * @param {Usuario} props.usuario
 * @param {Equipo | null} props.equipo  el del delegado
 * @param {string} props.temporada_id
 * @param {Ruta[]} props.rutas
 * @param {(accion: 'cerrar-sesion' | 'reiniciar-demo') => void} props.alAccion
 * @returns {HTMLElement}
 */
export function pintarLayout(raiz, { usuario, equipo, temporada_id: temporadaId, rutas, alAccion }) {
  const enMenu = rutas.filter((r) => r.menu && puede(usuario, r.permiso) && (!r.permisoMenu || puede(usuario, r.permisoMenu)));
  const enBarra = enMenu.length <= ITEMS_EN_BARRA + 1 ? enMenu : enMenu.slice(0, ITEMS_EN_BARRA);
  const enMas = enMenu.length <= ITEMS_EN_BARRA + 1 ? [] : enMenu.slice(ITEMS_EN_BARRA);
  const detalleUsuario = usuario.cargo ?? equipo?.nombre ?? nombreRol(usuario);

  pintar(
    raiz,
    html`<div class="l-app">
      <header class="l-header">
        <a class="l-header__marca" href="#/inicio" aria-label="Fútbol Comercial: ir al inicio">
          <img class="l-header__logo" src="src/assets/isotipo-circular.svg" alt="">
          <span class="l-header__nombre">Fútbol Comercial</span>
        </a>
        <div class="l-header__buscador">
          ${buscador({ id: "buscador-jugador", etiqueta: "Buscar jugador por nombre, cédula o número", placeholder: "Buscar jugador" })}
        </div>
        <button class="l-header__usuario" type="button" popovertarget="menu-usuario" aria-label="Menú de ${usuario.nombre}">
          ${equipo ? escudo(equipo, { tamano: "md" }) : icono("usuario", { tamano: "lg" })}
          <span class="l-header__usuario-texto">
            <span class="l-header__usuario-nombre">${usuario.nombre}</span>
            <span class="l-header__usuario-rol">${nombreRol(usuario)}</span>
          </span>
        </button>
      </header>

      ${menu({
        id: "menu-usuario",
        posicion: "arriba",
        encabezado: html`<strong>${usuario.nombre}</strong><br><span class="l-pagina__subtitulo">${nombreRol(usuario)} · ${detalleUsuario}</span>`,
        items: [
          { texto: "Cerrar sesión", icono: "salir", accion: "cerrar-sesion" },
          { texto: "Reiniciar demo", icono: "reiniciar", accion: "reiniciar-demo", separado: true },
        ],
      })}

      <nav class="l-nav" aria-label="Secciones">
        <ul class="l-nav__lista" role="list">
          ${enMenu.map(
            (r) => html`<li><a class="l-nav__link" href="#/${r.patron}" data-seccion="${r.patron}">${icono(r.icono ?? "info")}<span>${tituloDeRuta(r, usuario)}</span></a></li>`,
          )}
        </ul>
      </nav>

      <main class="l-main" id="contenido" tabindex="-1"></main>

      <nav class="l-barra" aria-label="Secciones">
        ${enBarra.map(
          (r) => html`<a class="l-barra__item" href="#/${r.patron}" data-seccion="${r.patron}">${icono(r.icono ?? "info", { tamano: "lg" })}<span class="l-barra__texto">${tituloCortoDeRuta(r, usuario)}</span></a>`,
        )}
        ${enMas.length
          ? html`<button class="l-barra__item" type="button" popovertarget="menu-mas" data-seccion-mas>${icono("mas", { tamano: "lg" })}<span class="l-barra__texto">Más</span></button>`
          : ""}
      </nav>
      ${enMas.length
        ? menu({
            id: "menu-mas",
            posicion: "abajo",
            items: enMas.map((r) => ({ texto: tituloDeRuta(r, usuario), icono: r.icono, href: `#/${r.patron}` })),
          })
        : ""}
      ${regionToasts()}
    </div>`,
  );

  // Acciones del menú de usuario; cualquier click en un menú lo cierra.
  raiz.querySelectorAll(".ui-menu").forEach((m) => {
    m.addEventListener("click", (evento) => {
      const item = /** @type {HTMLElement} */ (evento.target).closest(".ui-menu__item");
      if (!item) return;
      /** @type {HTMLElement} */ (m).hidePopover();
      const accion = item.getAttribute("data-accion");
      if (accion === "cerrar-sesion" || accion === "reiniciar-demo") alAccion(accion);
    });
  });

  conectarBuscador(raiz, usuario, temporadaId);
  return /** @type {HTMLElement} */ (raiz.querySelector("#contenido"));
}

/**
 * Marca como activa la sección del menú que corresponde a la ruta.
 * @param {HTMLElement} raiz
 * @param {{ patron: string, seccion?: string }} ruta
 */
export function marcarSeccion(raiz, ruta) {
  const seccion = ruta.seccion ?? ruta.patron;
  let enMas = false;
  raiz.querySelectorAll("[data-seccion]").forEach((el) => {
    const activa = el.getAttribute("data-seccion") === seccion;
    if (activa) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  raiz.querySelectorAll("#menu-mas .ui-menu__item").forEach((el) => {
    const activa = el.getAttribute("href") === `#/${seccion}`;
    if (activa) {
      el.setAttribute("aria-current", "page");
      enMas = true;
    } else el.removeAttribute("aria-current");
  });
  const botonMas = raiz.querySelector("[data-seccion-mas]");
  if (botonMas) {
    if (enMas) botonMas.setAttribute("aria-current", "page");
    else botonMas.removeAttribute("aria-current");
  }
}

/**
 * Buscador de jugador del header: resultados con el estado de habilitación, sin entrar al detalle.
 * @param {HTMLElement} raiz
 * @param {Usuario} usuario
 * @param {string} temporadaId
 */
function conectarBuscador(raiz, usuario, temporadaId) {
  const input = /** @type {HTMLInputElement} */ (raiz.querySelector("#buscador-jugador"));
  const panel = /** @type {HTMLElement} */ (raiz.querySelector("#buscador-jugador-resultados"));
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let espera;
  let consulta = 0;
  let seleccionado = -1;

  const opciones = () => [...panel.querySelectorAll('[role="option"]')];

  const abrir = (/** @type {boolean} */ abierto) => {
    panel.hidden = !abierto;
    input.setAttribute("aria-expanded", String(abierto));
    if (!abierto) {
      seleccionado = -1;
      input.removeAttribute("aria-activedescendant");
    }
  };

  const seleccionar = (/** @type {number} */ indice) => {
    const lista = opciones();
    if (!lista.length) return;
    seleccionado = (indice + lista.length) % lista.length;
    lista.forEach((op, i) => op.setAttribute("aria-selected", String(i === seleccionado)));
    input.setAttribute("aria-activedescendant", lista[seleccionado].id);
    lista[seleccionado].scrollIntoView({ block: "nearest" });
  };

  const buscar = async () => {
    const texto = input.value.trim();
    const esta = ++consulta;
    if (!texto) return abrir(false);

    const { resultados, total } = await buscarJugadores(texto, { usuario, temporada_id: temporadaId, hoy: hoyIso() });
    if (esta !== consulta) return; // llegó una búsqueda más nueva

    pintar(
      panel,
      resultadosBuscador({
        idBuscador: "buscador-jugador",
        mensaje: total === 0 ? `No encontramos jugadores con "${texto}". Probá con el apellido o el número.` : undefined,
        pie: total > resultados.length ? `Mostrando ${resultados.length} de ${total}. Escribí más para afinar.` : undefined,
        resultados: resultados.map((r) => {
          const { habilitado, motivos } = r.habilitacion;
          const cuando = r.esProximoPartido ? `para el ${formatearFechaCorta(r.fecha)}` : "hoy";
          return {
            id: r.inscripcion.id,
            href: enlace("jugadores", r.jugador.id),
            titulo: `${r.jugador.nombre} ${r.jugador.apellido}`,
            detalle: `N° ${r.inscripcion.numero_lbf} · ${r.equipo.nombre}${r.verDatosPersonales ? ` · CI ${formatearCedula(r.jugador.cedula)}` : ""}`,
            inicio: escudo(r.equipo, { tamano: "md" }),
            fin: estado(habilitado ? "habilitado" : "no-habilitado"),
            nota: habilitado
              ? `Habilitado ${cuando}`
              : `${motivos[0].texto}${motivos.length > 1 ? ` (y ${motivos.length - 1} más)` : ""}`,
          };
        }),
      }),
    );
    abrir(true);
  };

  input.addEventListener("input", () => {
    clearTimeout(espera);
    espera = setTimeout(buscar, ESPERA_BUSQUEDA_MS);
  });

  input.addEventListener("focus", () => {
    if (input.value.trim() && panel.childElementCount) abrir(true);
  });

  input.addEventListener("keydown", (evento) => {
    if (evento.key === "ArrowDown") {
      evento.preventDefault();
      if (panel.hidden) buscar();
      else seleccionar(seleccionado + 1);
    } else if (evento.key === "ArrowUp") {
      evento.preventDefault();
      seleccionar(seleccionado - 1);
    } else if (evento.key === "Enter") {
      const lista = opciones();
      const elegido = lista[seleccionado] ?? (lista.length === 1 ? lista[0] : null);
      if (elegido) {
        evento.preventDefault();
        /** @type {HTMLAnchorElement} */ (elegido).click();
      }
    } else if (evento.key === "Escape") {
      abrir(false);
    }
  });

  panel.addEventListener("click", (evento) => {
    if (/** @type {HTMLElement} */ (evento.target).closest('[role="option"]')) {
      abrir(false);
      input.blur();
    }
  });

  listenersGlobales.abort();
  listenersGlobales = new AbortController();
  document.addEventListener(
    "click",
    (evento) => {
      if (!(/** @type {HTMLElement} */ (evento.target).closest(".l-header__buscador"))) abrir(false);
    },
    { signal: listenersGlobales.signal },
  );
  window.addEventListener("hashchange", () => abrir(false), { signal: listenersGlobales.signal });
}
