/**
 * Arranque: sesión, layout y router.
 * Sin sesión se muestra el login. Con sesión, el layout y la pantalla de la ruta actual.
 */

import { cerrarSesion, restaurarSesion, usuarioActual } from "./core/auth/sesion.js";
import { puede } from "./core/auth/permisos.js";
import { reiniciarDemo } from "./core/data/almacen.js";
import { obtenerEquipo } from "./core/data/equipos.js";
import { temporadaActual } from "./core/data/temporadas.js";
import { hoyIso } from "./core/formato.js";
import { html, pintar } from "./core/html.js";
import { escuchar, ir, resolver } from "./core/router.js";
import { marcarSeccion, pintarLayout, tituloDeRuta } from "./layout.js";
import { HASH_INICIO, rutas } from "./rutas.js";
import { boton } from "./shared/ui/boton.js";
import { confirmar } from "./shared/ui/dialogo.js";
import { skeleton } from "./shared/ui/skeleton.js";
import { mostrarToast } from "./shared/ui/toast.js";
import { vacio } from "./shared/ui/vacio.js";

const raiz = /** @type {HTMLElement} */ (document.getElementById("app"));
const NOMBRE_APP = "Fútbol Comercial";

/** @type {HTMLElement | null} contenedor de las pantallas, cuando hay layout */
let contenido = null;
/** Cada navegación incrementa el turno; si llega una respuesta vieja, se descarta. */
let turno = 0;

async function mostrarLogin() {
  contenido = null;
  document.title = `Entrar · ${NOMBRE_APP}`;
  const { render } = await import("./features/login/login.js");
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

  const [temporada, equipo] = await Promise.all([
    temporadaActual(hoyIso()),
    usuario.equipoId ? obtenerEquipo(usuario.equipoId) : Promise.resolve(null),
  ]);

  contenido = pintarLayout(raiz, {
    usuario,
    equipo,
    temporadaId: temporada.id,
    rutas,
    alAccion: async (accion) => {
      if (accion === "cambiar-usuario") {
        cerrarSesion();
        mostrarLogin();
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
    ir(HASH_INICIO);
    return;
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

  pintar(destino, skeleton());
  try {
    const pantalla = await ruta.cargar();
    if (esta !== turno) return;
    // Cada pantalla recibe un contenedor nuevo: así no le quedan listeners de la anterior.
    const nuevo = document.createElement("div");
    destino.replaceChildren(nuevo);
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

async function arrancar() {
  pintar(raiz, html`<div class="l-main">${skeleton()}</div>`);
  const usuario = await restaurarSesion();
  escuchar(() => {
    if (contenido) navegar();
  });
  if (usuario) await montarApp();
  else await mostrarLogin();
}

arrancar();
