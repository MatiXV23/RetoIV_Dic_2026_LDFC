/**
 * Arranque: sesión, layout y router.
 * La vista depende de la sesión. Sin sesión se ve el sitio público, y una ruta de la app lleva al login.
 * Con sesión se ve la app; al cerrarla se vuelve al sitio público.
 */

import { cerrarSesion, restaurarSesion, usuarioActual } from "./core/auth/sesion.js";
import { puede } from "./core/auth/permisos.js";
import { reiniciarDemo } from "./core/data/almacen.js";
import { obtenerEquipo } from "./core/data/equipos.js";
import { temporadaActual, temporadaEnVista, verTemporada } from "./core/data/temporadas.js";
import { hoyIso } from "./core/formato.js";
import { html, pintar } from "./core/html.js";
import { escuchar, resolver } from "./core/router.js";
import { marcarSeccion, pintarLayout, tituloDeRuta } from "./layout.js";
import { pintarLayoutPublico } from "./layout-publico.js";
import { HASH_INICIO, HASH_PUBLICO, rutas, rutasPublicas } from "./rutas.js";
import { alerta } from "./shared/ui/alerta.js";
import { boton } from "./shared/ui/boton.js";
import { confirmar } from "./shared/ui/dialogo.js";
import { skeleton } from "./shared/ui/skeleton.js";
import { mostrarToast } from "./shared/ui/toast.js";
import { vacio } from "./shared/ui/vacio.js";
import { montarBotonMvp } from "./mvp.js";
import { montarBotonTutorial } from "./tutorial.js";

const raiz = /** @type {HTMLElement} */ (document.getElementById("app"));
const NOMBRE_APP = "Fútbol Comercial";

/** @type {'login' | 'app' | 'publico' | null} qué marco está en pantalla */
let marco = null;
/** @type {HTMLElement | null} contenedor de las pantallas, cuando hay layout */
let contenido = null;
/** Cada navegación incrementa el turno; si llega una respuesta vieja, se descarta. */
let turno = 0;

async function mostrarLogin() {
  marco = "login";
  contenido = null;
  turno++;
  document.title = `Entrar · ${NOMBRE_APP}`;
  const { render } = await import("./features/login/login.js");
  if (marco !== "login") return;
  await render(raiz, {
    alEntrar: () => {
      if (location.hash !== HASH_INICIO) history.replaceState(null, "", HASH_INICIO);
      montarApp();
    },
  });
}

async function montarApp() {
  const usuario = usuarioActual();
  if (!usuario) return mostrarLogin();
  marco = "app";
  contenido = null;

  const [temporada, equipo] = await Promise.all([
    temporadaActual(hoyIso()),
    usuario.equipo_id ? obtenerEquipo(usuario.equipo_id) : Promise.resolve(null),
  ]);
  if (marco !== "app") return;

  contenido = pintarLayout(raiz, {
    usuario,
    equipo,
    temporada_id: temporada.id,
    rutas,
    alAccion: async (accion) => {
      if (accion === "cerrar-sesion") {
        cerrarSesion();
        verTemporada(null);
        history.replaceState(null, "", HASH_PUBLICO);
        mostrar();
      }
      if (accion === "reiniciar-demo") {
        const ok = await confirmar({
          titulo: "¿Reiniciar la demo?",
          texto: "Se pierden los cambios que hiciste en este navegador y vuelven los datos ficticios originales.",
          textoConfirmar: "Reiniciar demo",
          peligro: true,
        });
        if (!ok) return;
        await reiniciarDemo();
        verTemporada(null);
        await restaurarSesion();
        await montarApp();
        mostrarToast("Listo: la demo volvió a los datos originales.");
      }
    },
  });
  await navegar();
}

async function navegar() {
  const usuario = usuarioActual();
  if (!usuario || !contenido) return;
  const destino = contenido;

  const encontrada = resolver(location.hash, rutas);
  if (!encontrada) {
    // Reemplaza la dirección en vez de sumarla: si no, "atrás" volvería siempre acá.
    history.replaceState(null, "", HASH_INICIO);
    return navegar();
  }
  const { ruta, params } = encontrada;
  const esta = ++turno;
  marcarSeccion(raiz, ruta);
  document.title = `${tituloDeRuta(ruta, usuario)} · ${NOMBRE_APP}`;
  window.scrollTo({ top: 0 });

  if (!puede(usuario, ruta.permiso)) {
    pintar(
      destino,
      vacio({
        icono: "alerta",
        titulo: "No tenés acceso a esta sección",
        texto: "Esta parte la gestiona el cuerpo neutral.",
        accion: boton({ texto: "Ir al inicio", href: HASH_INICIO }),
      }),
    );
    return;
  }

  await abrirPantalla(destino, ruta, params, esta, ruta.porTemporada ? avisoDeTemporada : undefined);
}

/** @param {{ ruta: import('./rutas.js').RutaPublica, params: Record<string, string> }} resuelta */
async function mostrarPublico({ ruta, params }) {
  if (marco !== "publico" || !contenido) {
    marco = "publico";
    contenido = pintarLayoutPublico(raiz, { rutas: rutasPublicas });
  }
  const esta = ++turno;
  marcarSeccion(raiz, ruta);
  document.title = `${ruta.titulo} · ${NOMBRE_APP}`;
  window.scrollTo({ top: 0 });
  await abrirPantalla(contenido, ruta, params, esta);
}

/** Decide qué se ve según la dirección y la sesión. */
async function mostrar() {
  // Un diálogo abierto es de la pantalla que se deja (por ejemplo, al volver atrás): no queda encima de la siguiente.
  // El panel del MVP no es de una pantalla: sigue abierto y se actualiza con la nueva.
  document.querySelectorAll("dialog:not(.l-mvp-panel)").forEach((d) => d.remove());
  const usuario = usuarioActual();
  const sinDireccion = !location.hash.replace(/^#\/?/, "");
  if (usuario) return marco === "app" ? navegar() : montarApp();
  const publica = resolver(sinDireccion ? HASH_PUBLICO : location.hash, rutasPublicas);
  if (publica) return mostrarPublico(publica);
  if (marco !== "login") return mostrarLogin();
}

/**
 * Carga y pinta una pantalla. Si mientras tanto se navegó a otra, no hace nada.
 * @param {HTMLElement} destino
 * @param {Pick<import('./rutas.js').Ruta, 'cargar'>} ruta
 * @param {Record<string, string>} params
 * @param {number} esta  turno de esta navegación
 * @param {() => Promise<HTMLElement[]>} [avisos]  lo que va arriba de la pantalla
 */
async function abrirPantalla(destino, ruta, params, esta, avisos) {
  pintar(destino, skeleton());
  try {
    const pantalla = await ruta.cargar();
    if (esta !== turno) return;
    // Cada pantalla recibe un contenedor nuevo: así no le quedan listeners de la anterior.
    const nuevo = document.createElement("div");
    destino.replaceChildren(...(avisos ? await avisos() : []), nuevo);
    await pantalla.render(nuevo, params);
    destino.focus({ preventScroll: true });
  } catch (error) {
    console.error(error);
    if (esta !== turno) return;
    pintar(
      destino,
      vacio({
        icono: "alerta",
        titulo: "No pudimos abrir esta pantalla",
        texto: html`Probá recargar la página. Si sigue pasando, reiniciá la demo desde el menú de usuario.`,
      }),
    );
  }
}

/**
 * Si se está viendo otra temporada, lo dice arriba de la pantalla y deja volver a la actual.
 * @returns {Promise<HTMLElement[]>}
 */
async function avisoDeTemporada() {
  const { temporada, esActual, soloConsulta } = await temporadaEnVista(hoyIso());
  if (esActual) return [];
  const aviso = document.createElement("div");
  aviso.className = "l-aviso";
  pintar(
    aviso,
    alerta({
      tono: "info",
      titulo: `Estás viendo la ${temporada.nombre}`,
      contenido: html`${soloConsulta ? html`<p>Es una temporada anterior: solo se puede consultar.</p>` : ""}<div class="l-aviso__accion">${boton({ texto: "Volver a la actual", accion: "temporada-actual" })}</div>`,
    }),
  );
  aviso.querySelector('[data-accion="temporada-actual"]')?.addEventListener("click", () => {
    verTemporada(null);
    navegar();
  });
  return [aviso];
}

async function arrancar() {
  pintar(raiz, html`<div class="l-main">${skeleton()}</div>`);
  await restaurarSesion();
  montarBotonTutorial();
  montarBotonMvp();
  escuchar(mostrar);
}

arrancar();
