/**
 * Equipos y canchas (solo cuerpo neutral).
 * - Equipos de la temporada: escudo, delegados, inscriptos activos, posición sorteada y estado.
 * - Canchas donde juega la liga.
 * Nada se borra: solo se agregan y se editan.
 */

import { puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { crearCancha, listarCanchas, renombrarCancha } from "../../core/data/canchas.js";
import { actualizarEquipo, actualizarEquipoTemporada, equiposDeTemporada } from "../../core/data/equipos.js";
import { contextoTemporada } from "../../core/data/habilitaciones.js";
import { temporadaActual } from "../../core/data/temporadas.js";
import { listarUsuarios } from "../../core/data/usuarios.js";
import { hoyIso } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo } from "../../shared/ui/dialogo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { estado as estadoUi } from "../../shared/ui/estado.js";
import { listaTabla } from "../../shared/ui/lista-tabla.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** TODO(C-23): el flujo completo de equipos nuevos (asamblea) queda fuera del MVP. */
const ESTADOS_EQUIPO = { activo: "Activo", "pendiente-asamblea": "Pendiente de asamblea" };

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export async function render(contenedor, _params) {
  const usuario = usuarioActual();
  if (!usuario) return;
  const hoy = hoyIso();
  const temporada = await temporadaActual(hoy);
  const puedeGestionar = puede(usuario, "gestionar:equipos");

  /** @type {Awaited<ReturnType<typeof cargar>>} */
  let datos = await cargar();

  async function cargar() {
    const [equipos, usuarios, canchas, ctx] = await Promise.all([
      equiposDeTemporada(temporada.id),
      listarUsuarios(),
      listarCanchas(),
      contextoTemporada(temporada.id),
    ]);
    const activos = new Map();
    for (const i of ctx.inscripciones) {
      if (i.anulacion || (i.baja && i.baja.fecha <= hoy)) continue;
      activos.set(i.equipoTemporadaId, (activos.get(i.equipoTemporadaId) ?? 0) + 1);
    }
    return { equipos, usuarios, canchas, activos };
  }

  function pintarPantalla() {
    const { equipos, usuarios, canchas, activos } = datos;

    pintar(
      contenedor,
      html`<section class="l-pagina f-equipos">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Equipos y canchas</h1>
            <p class="l-pagina__subtitulo">${temporada.nombre} · ${equipos.length} equipos · ${canchas.length} canchas</p>
          </div>
        </header>

        <section class="l-pagina__seccion" aria-labelledby="equipos-titulo">
          <h2 class="l-pagina__seccion-titulo" id="equipos-titulo">Equipos de la ${temporada.nombre}</h2>
          ${listaTabla({
            etiqueta: "Equipos de la temporada",
            columnas: [
              { clave: "equipo", titulo: "Equipo", principal: true },
              { clave: "delegados", titulo: "Delegados" },
              { clave: "inscriptos", titulo: "Inscriptos", numerica: true },
              { clave: "posicion", titulo: "Posición sorteada", numerica: true, soloDesktop: true },
              { clave: "estado", titulo: "Estado" },
              ...(puedeGestionar ? [{ clave: "acciones", titulo: "Acciones" }] : []),
            ],
            filas: equipos.map((et) => {
              const delegados = usuarios.filter((u) => u.equipoId === et.equipoId);
              return {
                id: et.id,
                celdas: {
                  equipo: html`<span class="f-equipos__equipo">${escudo(et.equipo, { tamano: "md" })}<span>${et.equipo.nombre}</span></span>`,
                  delegados: delegados.length ? delegados.map((u) => u.nombre).join(", ") : "Sin delegado",
                  inscriptos: activos.get(et.id) ?? 0,
                  posicion: et.posicion ?? "—",
                  estado:
                    et.estado === "pendiente-asamblea"
                      ? estadoUi("pendiente", ESTADOS_EQUIPO["pendiente-asamblea"])
                      : estadoUi("cumplida", ESTADOS_EQUIPO.activo),
                  acciones: boton({ texto: "Editar", variante: "secundario", accion: "editar-equipo", valor: et.id }),
                },
              };
            }),
            vacio: vacio({ icono: "equipos", titulo: "No hay equipos en la temporada" }),
          })}
        </section>

        <section class="l-pagina__seccion" aria-labelledby="canchas-titulo">
          <div class="f-equipos__seccion-encabezado">
            <h2 class="l-pagina__seccion-titulo" id="canchas-titulo">Canchas</h2>
            ${puedeGestionar ? boton({ texto: "Agregar cancha", variante: "secundario", accion: "agregar-cancha" }) : ""}
          </div>
          ${listaTabla({
            etiqueta: "Canchas",
            columnas: [
              { clave: "nombre", titulo: "Cancha", principal: true },
              ...(puedeGestionar ? [{ clave: "acciones", titulo: "Acciones" }] : []),
            ],
            filas: canchas.map((c) => ({
              id: c.id,
              celdas: {
                nombre: c.nombre,
                acciones: boton({ texto: "Renombrar", variante: "secundario", accion: "renombrar-cancha", valor: c.id }),
              },
            })),
            vacio: vacio({ icono: "calendario", titulo: "Todavía no hay canchas", texto: "Agregá las canchas donde juega la liga." }),
          })}
        </section>
      </section>`,
    );
  }

  async function recargar() {
    datos = await cargar();
    pintarPantalla();
  }

  contenedor.addEventListener("click", (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    if (!objetivo || !puedeGestionar) return;
    const accion = objetivo.getAttribute("data-accion");
    const valor = objetivo.getAttribute("data-valor") ?? "";
    if (accion === "editar-equipo") editarEquipo(valor);
    if (accion === "agregar-cancha") editarCancha(null);
    if (accion === "renombrar-cancha") editarCancha(valor);
  });

  /** @param {string} equipoTemporadaId */
  function editarEquipo(equipoTemporadaId) {
    const et = datos.equipos.find((e) => e.id === equipoTemporadaId);
    if (!et) return;

    const formulario = html`<form class="ui-dialogo__form">
      ${campo({
        id: "eq-nombre",
        etiqueta: "Nombre",
        control: html`<input class="ui-campo__control" id="eq-nombre" name="nombre" value="${et.equipo.nombre}" required autocomplete="off">`,
      })}
      ${campo({
        id: "eq-iniciales",
        etiqueta: "Iniciales",
        control: html`<input class="ui-campo__control" id="eq-iniciales" name="iniciales" value="${et.equipo.iniciales}" required maxlength="4" autocomplete="off">`,
        // TODO(C-24): faltan los escudos de los equipos; mientras tanto se muestran las iniciales.
        ayuda: "Se muestran en un círculo mientras no tengamos el escudo del equipo.",
      })}
      ${campo({
        id: "eq-estado",
        etiqueta: `Estado en la ${temporada.nombre}`,
        control: html`<select class="ui-campo__control" id="eq-estado" name="estado">
          ${Object.entries(ESTADOS_EQUIPO).map(([valor, texto]) => html`<option value="${valor}" ${et.estado === valor ? "selected" : ""}>${texto}</option>`)}
        </select>`,
        ayuda: "Un equipo nuevo queda pendiente hasta que lo apruebe la asamblea.",
      })}
      <div class="f-equipos__form-acciones">
        ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
        ${boton({ texto: "Guardar equipo", variante: "primario", tipo: "submit" })}
      </div>
    </form>`;

    const { dialogo, cerrar } = abrirDialogo({ titulo: `Editar ${et.equipo.nombre}`, contenido: formulario });
    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const fd = new FormData(/** @type {HTMLFormElement} */ (evento.target));
      const nombre = String(fd.get("nombre") ?? "").trim();
      const iniciales = String(fd.get("iniciales") ?? "").trim().toUpperCase();
      await actualizarEquipo(et.equipoId, { nombre, iniciales });
      await actualizarEquipoTemporada(et.id, {
        estado: /** @type {import('../../core/domain/modelos.js').EstadoEquipoTemporada} */ (String(fd.get("estado"))),
      });
      cerrar();
      mostrarToast(`Guardaste los datos de ${nombre}.`);
      await recargar();
    });
  }

  /** @param {string | null} canchaId  null para agregar una nueva */
  function editarCancha(canchaId) {
    const cancha = canchaId ? datos.canchas.find((c) => c.id === canchaId) : null;

    /** @param {string} valor @param {string} [error] */
    const campoNombre = (valor, error) =>
      campo({
        id: "can-nombre",
        etiqueta: "Nombre de la cancha",
        control: html`<input class="ui-campo__control" id="can-nombre" name="nombre" value="${valor}" required autocomplete="off" placeholder="Por ejemplo: Arsenal 3">`,
        error,
      });

    const formulario = html`<form class="ui-dialogo__form">
      <div data-region="nombre">${campoNombre(cancha?.nombre ?? "")}</div>
      <div class="f-equipos__form-acciones">
        ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
        ${boton({ texto: cancha ? "Guardar nombre" : "Agregar cancha", variante: "primario", tipo: "submit" })}
      </div>
    </form>`;

    const { dialogo, cerrar } = abrirDialogo({ titulo: cancha ? `Renombrar ${cancha.nombre}` : "Agregar cancha", contenido: formulario });
    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const nombre = String(new FormData(/** @type {HTMLFormElement} */ (evento.target)).get("nombre") ?? "").trim();
      const repetida = datos.canchas.some((c) => c.id !== canchaId && c.nombre.toLowerCase() === nombre.toLowerCase());
      if (repetida) {
        const region = /** @type {HTMLElement} */ (dialogo.querySelector('[data-region="nombre"]'));
        pintar(region, campoNombre(nombre, `Ya hay una cancha que se llama "${nombre}". Usá otro nombre.`));
        /** @type {HTMLInputElement | null} */ (region.querySelector("input"))?.focus();
        return;
      }
      if (cancha) await renombrarCancha(cancha.id, nombre);
      else await crearCancha(nombre);
      cerrar();
      mostrarToast(cancha ? `La cancha ahora se llama ${nombre}.` : `Agregaste la cancha ${nombre}.`);
      await recargar();
    });
  }

  pintarPantalla();
}
