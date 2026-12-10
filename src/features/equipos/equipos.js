/**
 * Equipos y canchas (solo cuerpo neutral).
 * - Equipos de la temporada que se está viendo: alta, edición y baja. Se suma un equipo nuevo o uno que ya jugó otra
 *   temporada. De baja, conserva sus partidos, su lista, sus sanciones y su deuda, y se puede volver a sumar.
 * - Sanciones al equipo: multas del estatuto (art. 72) o a mano, y suspensiones al cuerpo técnico o al
 *   delegado (art. 71). Las de los jugadores se cargan en la ficha de cada jugador.
 * - Canchas donde juega la liga.
 * Nada se borra: solo se agregan, se editan o se anulan.
 */

import { puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { crearCancha, listarCanchas, renombrarCancha } from "../../core/data/canchas.js";
import {
  actualizarEquipoTemporada,
  darDeBajaEquipo,
  equiposDeTemporada,
  guardarEquipo,
  listarEquipos,
  reincorporarEquipo,
  sumarEquipoATemporada,
} from "../../core/data/equipos.js";
import { contextoTemporada } from "../../core/data/habilitaciones.js";
import { anularSancion, crearSancion, sancionesDeTemporada } from "../../core/data/sanciones.js";
import { temporadaEnVista } from "../../core/data/temporadas.js";
import { listarUsuarios } from "../../core/data/usuarios.js";
import { umAPesos, urAPesos } from "../../core/domain/deuda.js";
import { MOTIVOS_FRECUENTES, ROLES_SANCIONABLES, fechasPendientes } from "../../core/domain/sanciones.js";
import { formatearFecha, formatearMonto, formatearNumero, hoyIso, parsearMonto } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo, confirmar } from "../../shared/ui/dialogo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { inputMonto } from "../../shared/ui/input-monto.js";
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
  const { temporada, soloConsulta } = await temporadaEnVista(hoy);
  const puedeGestionar = puede(usuario, "gestionar:equipos");
  // Los equipos de una temporada anterior no se cambian. Las canchas no dependen de la temporada.
  const puedeCambiarEquipos = puedeGestionar && !soloConsulta;

  /** @type {Awaited<ReturnType<typeof cargar>>} */
  let datos = await cargar();

  async function cargar() {
    const [participan, todos, usuarios, canchas, ctx, sanciones] = await Promise.all([
      equiposDeTemporada(temporada.id),
      listarEquipos(),
      listarUsuarios(),
      listarCanchas(),
      contextoTemporada(temporada.id),
      sancionesDeTemporada(temporada.id),
    ]);
    // Los de baja van al final.
    const equipos = [...participan].sort((a, b) => Number(!!a.baja) - Number(!!b.baja));
    const otros = todos.filter((e) => !participan.some((et) => et.equipoId === e.id));
    const activos = new Map();
    for (const i of ctx.inscripciones) {
      if (i.anulacion || (i.baja && i.baja.fecha <= hoy)) continue;
      activos.set(i.equipoTemporadaId, (activos.get(i.equipoTemporadaId) ?? 0) + 1);
    }
    // Sanciones del equipo (no de jugadores): multas y suspensiones al cuerpo técnico o al delegado.
    const delEquipo = sanciones.filter((x) => !x.jugadorId && !x.anulacion);
    return { equipos, otros, usuarios, canchas, activos, delEquipo, ctx };
  }

  function pintarPantalla() {
    const { equipos, usuarios, canchas, activos } = datos;

    pintar(
      contenedor,
      html`<section class="l-pagina f-equipos">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Equipos y canchas</h1>
            <p class="l-pagina__subtitulo">${temporada.nombre} · ${equipos.filter((et) => !et.baja).length} equipos · ${canchas.length} canchas</p>
          </div>
        </header>

        <section class="l-pagina__seccion" aria-labelledby="equipos-titulo">
          <div class="f-equipos__seccion-encabezado">
            <h2 class="l-pagina__seccion-titulo" id="equipos-titulo">Equipos de la ${temporada.nombre}</h2>
            ${puedeCambiarEquipos ? boton({ texto: "Agregar equipo", variante: "primario", accion: "agregar-equipo" }) : ""}
          </div>
          ${listaTabla({
            etiqueta: "Equipos de la temporada",
            columnas: [
              { clave: "equipo", titulo: "Equipo", principal: true },
              { clave: "delegados", titulo: "Delegados" },
              { clave: "inscriptos", titulo: "Inscriptos", numerica: true },
              { clave: "posicion", titulo: "Posición", numerica: true, soloDesktop: true },
              ...(puedeCambiarEquipos ? [{ clave: "acciones", titulo: "Acciones", fin: true }] : []),
            ],
            filas: equipos.map((et) => {
              const delegados = usuarios.filter((u) => u.equipoId === et.equipoId);
              return {
                id: et.id,
                celdas: {
                  // Solo se marca el estado cuando no es el normal (de baja o pendiente de asamblea).
                  equipo: html`<span class="f-equipos__equipo">${escudo(et.equipo, { tamano: "md" })}<span>${et.equipo.nombre}</span>
                    ${et.baja ? estadoUi("anulada", "De baja") : et.estado === "pendiente-asamblea" ? estadoUi("pendiente", ESTADOS_EQUIPO["pendiente-asamblea"]) : ""}</span>`,
                  delegados: delegados.length ? delegados.map((u) => u.nombre).join(", ") : "Sin delegado",
                  inscriptos: activos.get(et.id) ?? 0,
                  posicion: et.posicion ?? "—",
                  acciones: boton({ texto: `Opciones de ${et.equipo.nombre}`, variante: "fantasma", icono: "mas", soloIcono: true, accion: "opciones-equipo", valor: et.id }),
                },
              };
            }),
            vacio: vacio({ icono: "equipos", titulo: "No hay equipos en la temporada", texto: puedeCambiarEquipos ? "Agregá los equipos que van a jugar." : undefined }),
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
              ...(puedeGestionar ? [{ clave: "acciones", titulo: "Acciones", fin: true }] : []),
            ],
            filas: canchas.map((c) => ({
              id: c.id,
              celdas: {
                nombre: c.nombre,
                acciones: boton({ texto: "Renombrar", variante: "fantasma", accion: "renombrar-cancha", valor: c.id }),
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
    if (accion === "opciones-equipo" && puedeCambiarEquipos) opcionesEquipo(valor);
    if (accion === "agregar-equipo" && puedeCambiarEquipos) agregarEquipo();
    if (accion === "agregar-cancha") editarCancha(null);
    if (accion === "renombrar-cancha") editarCancha(valor);
  });

  /**
   * Las acciones de un equipo, detrás de los tres puntos (así las filas no se deforman).
   * @param {string} equipoTemporadaId
   */
  function opcionesEquipo(equipoTemporadaId) {
    const et = datos.equipos.find((e) => e.id === equipoTemporadaId);
    if (!et) return;
    const acciones = { editar: editarEquipo, sancionar: sancionarEquipo, baja: bajaEquipo, reincorporar: volverASumar };
    const { dialogo, cerrar } = abrirDialogo({
      titulo: et.equipo.nombre,
      contenido: html`<div class="f-equipos__opciones-equipo">
        ${et.baja ? html`<p class="l-pagina__subtitulo">De baja desde el ${formatearFecha(et.baja.fecha.slice(0, 10))}. Motivo: ${et.baja.motivo}</p>` : ""}
        ${boton({ texto: "Editar datos del equipo", icono: "ajustes", accion: "editar", bloque: true })}
        ${boton({ texto: "Sancionar al equipo", icono: "tarjeta", accion: "sancionar", bloque: true })}
        <div class="f-equipos__separada">
          ${et.baja
            ? boton({ texto: "Volver a sumar a la temporada", icono: "reiniciar", accion: "reincorporar", bloque: true })
            : boton({ texto: "Dar de baja", variante: "peligro", accion: "baja", bloque: true })}
        </div>
      </div>`,
    });
    dialogo.addEventListener("click", (evento) => {
      const accion = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]")?.getAttribute("data-accion") ?? "";
      if (!Object.hasOwn(acciones, accion)) return;
      cerrar();
      acciones[/** @type {keyof typeof acciones} */ (accion)](et.id);
    });
  }

  /** Nombre e iniciales. @param {{ nombre: string, iniciales: string }} [equipo] */
  const camposEquipo = (equipo) => html`${campo({
      id: "eq-nombre",
      etiqueta: "Nombre",
      control: html`<input class="ui-campo__control" id="eq-nombre" name="nombre" value="${equipo?.nombre ?? ""}" required maxlength="40" autocomplete="off">`,
    })}
    ${campo({
      id: "eq-iniciales",
      etiqueta: "Iniciales",
      control: html`<input class="ui-campo__control" id="eq-iniciales" name="iniciales" value="${equipo?.iniciales ?? ""}" required maxlength="4" autocomplete="off">`,
      // TODO(C-24): faltan los escudos de los equipos; mientras tanto se muestran las iniciales.
      ayuda: "Se muestran en un círculo mientras no tengamos el escudo del equipo.",
    })}`;

  /** @param {import('../../core/domain/modelos.js').EstadoEquipoTemporada} actual */
  const campoEstado = (actual) =>
    campo({
      id: "eq-estado",
      etiqueta: `Estado en la ${temporada.nombre}`,
      control: html`<select class="ui-campo__control" id="eq-estado" name="estado">
        ${Object.entries(ESTADOS_EQUIPO).map(([valor, texto]) => html`<option value="${valor}" ${actual === valor ? "selected" : ""}>${texto}</option>`)}
      </select>`,
      ayuda: "Un equipo nuevo queda pendiente hasta que lo apruebe la asamblea.",
    });

  /**
   * Diálogo con un formulario. `guardar` devuelve el texto del error, o null si guardó.
   * @param {Object} opciones
   * @param {string} opciones.titulo
   * @param {import('../../core/html.js').HtmlSeguro} opciones.campos
   * @param {string} opciones.textoGuardar
   * @param {boolean} [opciones.peligro]
   * @param {(datos: FormData) => Promise<string | null>} opciones.guardar
   */
  function abrirFormulario({ titulo, campos, textoGuardar, peligro = false, guardar }) {
    const { dialogo, cerrar } = abrirDialogo({
      titulo,
      contenido: html`<form class="ui-dialogo__form">
        ${campos}
        <p class="f-equipos__error" data-error role="alert"></p>
        <div class="f-equipos__form-acciones">
          ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
          ${boton({ texto: textoGuardar, variante: peligro ? "peligro" : "primario", tipo: "submit" })}
        </div>
      </form>`,
    });
    dialogo.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const error = await guardar(new FormData(/** @type {HTMLFormElement} */ (evento.target)));
      if (error) {
        /** @type {HTMLElement} */ (dialogo.querySelector("[data-error]")).textContent = error;
        return;
      }
      cerrar();
      await recargar();
    });
    return dialogo;
  }

  const estadoElegido = (/** @type {FormData} */ d) =>
    /** @type {import('../../core/domain/modelos.js').EstadoEquipoTemporada} */ (String(d.get("estado")));

  /** Suma un equipo a la temporada: uno nuevo, o uno de la liga que este año no estaba. */
  function agregarEquipo() {
    const dialogo = abrirFormulario({
      titulo: "Agregar equipo",
      textoGuardar: "Agregar equipo",
      campos: html`${datos.otros.length
          ? campo({
              id: "eq-cual",
              etiqueta: "Equipo",
              control: html`<select class="ui-campo__control" id="eq-cual" name="equipoId">
                <option value="">Equipo nuevo</option>
                ${datos.otros.map((e) => html`<option value="${e.id}">${e.nombre}</option>`)}
              </select>`,
              ayuda: "Si ya jugó otra temporada, elegilo de la lista.",
            })
          : ""}
        <fieldset class="f-equipos__grupo" data-nuevo>
          <legend class="u-oculto-visual">Datos del equipo nuevo</legend>
          ${camposEquipo()}
        </fieldset>
        ${campoEstado("pendiente-asamblea")}`,
      guardar: async (d) => {
        let equipo = datos.otros.find((e) => e.id === d.get("equipoId"));
        if (!equipo) {
          const resultado = await guardarEquipo({ nombre: String(d.get("nombre") ?? ""), iniciales: String(d.get("iniciales") ?? "") });
          if (!resultado.ok) return resultado.errores.map((e) => e.texto).join(" ");
          equipo = resultado.equipo;
        }
        await sumarEquipoATemporada(equipo.id, temporada.id, estadoElegido(d));
        mostrarToast(`Agregaste a ${equipo.nombre} a la ${temporada.nombre}.`);
        return null;
      },
    });
    dialogo.addEventListener("change", (evento) => {
      const control = /** @type {HTMLSelectElement} */ (evento.target);
      if (control.name !== "equipoId") return;
      const nuevo = /** @type {HTMLFieldSetElement} */ (dialogo.querySelector("[data-nuevo]"));
      nuevo.hidden = nuevo.disabled = !!control.value;
      /** @type {HTMLSelectElement} */ (dialogo.querySelector('[name="estado"]')).value = control.value ? "activo" : "pendiente-asamblea";
    });
  }

  /** @param {string} equipoTemporadaId */
  function editarEquipo(equipoTemporadaId) {
    const et = datos.equipos.find((e) => e.id === equipoTemporadaId);
    if (!et) return;
    abrirFormulario({
      titulo: `Editar ${et.equipo.nombre}`,
      textoGuardar: "Guardar equipo",
      campos: html`${camposEquipo(et.equipo)} ${campoEstado(et.estado)}`,
      guardar: async (d) => {
        const resultado = await guardarEquipo({ id: et.equipoId, nombre: String(d.get("nombre") ?? ""), iniciales: String(d.get("iniciales") ?? "") });
        if (!resultado.ok) return resultado.errores.map((e) => e.texto).join(" ");
        await actualizarEquipoTemporada(et.id, { estado: estadoElegido(d) });
        mostrarToast(`Guardaste los datos de ${resultado.equipo.nombre}.`);
        return null;
      },
    });
  }

  /** @param {string} equipoTemporadaId */
  function bajaEquipo(equipoTemporadaId) {
    const et = datos.equipos.find((e) => e.id === equipoTemporadaId);
    if (!et) return;
    const porJugar = (datos.ctx.partidosPorEquipo.get(et.id) ?? []).filter((p) => p.estado !== "jugado").length;
    abrirFormulario({
      titulo: `Dar de baja a ${et.equipo.nombre}`,
      textoGuardar: "Dar de baja",
      peligro: true,
      campos: html`<p>
          Deja de participar en la ${temporada.nombre}: no puede inscribir jugadores ni recibir pases, y no aparece al armar partidos.
          Se conservan sus partidos, su lista, sus sanciones y su deuda.
        </p>
        ${porJugar
          ? // TODO(C-28): falta saber qué pasa con los partidos que le quedan a un equipo que se retira.
            html`<p>Tiene ${porJugar === 1 ? "1 partido sin jugar, que sigue" : `${porJugar} partidos sin jugar, que siguen`} en el fixture. Después quitalos o cambialos en Temporada.</p>`
          : ""}
        ${campo({
          id: "eq-motivo",
          etiqueta: "Motivo",
          control: html`<input class="ui-campo__control" id="eq-motivo" name="motivo" required maxlength="120" autocomplete="off" placeholder="Por ejemplo: se retiró de la liga">`,
        })}`,
      guardar: async (d) => {
        const motivo = String(d.get("motivo") ?? "").trim();
        if (!motivo) return "Escribí el motivo de la baja.";
        await darDeBajaEquipo(et.id, { motivo, responsable: usuario.id });
        mostrarToast(`${et.equipo.nombre} quedó de baja en la ${temporada.nombre}.`);
        return null;
      },
    });
  }

  /** @param {string} equipoTemporadaId */
  async function volverASumar(equipoTemporadaId) {
    const et = datos.equipos.find((e) => e.id === equipoTemporadaId);
    if (!et) return;
    await reincorporarEquipo(et.id);
    mostrarToast(`${et.equipo.nombre} vuelve a participar en la ${temporada.nombre}.`);
    await recargar();
  }

  /**
   * Multa al equipo o suspensión al cuerpo técnico o al delegado, y las que ya tiene (para anularlas).
   * @param {string} equipoTemporadaId
   */
  function sancionarEquipo(equipoTemporadaId) {
    const et = datos.equipos.find((e) => e.id === equipoTemporadaId);
    if (!et) return;
    const p = temporada.parametros;
    const multas = p.multas ?? [];
    const montoMulta = (/** @type {import('../../core/domain/modelos.js').MultaTipificada} */ m) => (m.unidad === "UR" ? urAPesos(m.cantidad, p) : umAPesos(m.cantidad, p));
    const partidosEquipo = datos.ctx.partidosPorEquipo.get(et.id) ?? [];
    // Una suspensión que corre desde hoy todavía no descontó ninguna fecha: también está vigente.
    const vigentes = datos.delEquipo.filter(
      (x) => x.equipoTemporadaId === et.id && (x.tipo === "multa" || x.fecha >= hoy || fechasPendientes(x, partidosEquipo, hoy) > 0),
    );
    const describir = (/** @type {import('../../core/domain/modelos.js').Sancion} */ x) =>
      x.tipo === "multa"
        ? `Multa de ${formatearMonto(x.monto)}${x.motivo ? `: ${x.motivo}` : ""}`
        : `${x.persona?.nombre ?? ""} (${ROLES_SANCIONABLES[x.persona?.rol ?? "tecnico"]}): ${x.fechas} ${x.fechas === 1 ? "fecha" : "fechas"}`;

    const formulario = html`<form class="ui-dialogo__form" data-form="sancion" novalidate>
      <fieldset class="f-equipos__opciones">
        <legend class="f-equipos__leyenda">Qué sanción</legend>
        <label class="f-equipos__opcion"><input type="radio" name="tipo" value="multa" checked> Multa al equipo</label>
        <label class="f-equipos__opcion"><input type="radio" name="tipo" value="persona"> Suspensión al cuerpo técnico o al delegado</label>
      </fieldset>
      <fieldset class="f-equipos__grupo" data-tipo="multa">
        <legend class="u-oculto-visual">Multa</legend>
        ${campo({
          id: "mul-concepto",
          etiqueta: "Motivo",
          control: html`<select class="ui-campo__control" id="mul-concepto" name="concepto">
            ${multas.map((m) => html`<option value="${m.id}">${m.concepto} · ${formatearNumero(m.cantidad)} ${m.unidad} (${formatearMonto(montoMulta(m))})</option>`)}
            <option value="otra">Otra: escribo el monto</option>
          </select>`,
        })}
        <div data-otra hidden>
          ${campo({ id: "mul-motivo", etiqueta: "Motivo de la multa", control: html`<input class="ui-campo__control" id="mul-motivo" name="motivoOtra" autocomplete="off">` })}
          ${campo({ id: "mul-monto", etiqueta: "Monto", control: inputMonto({ id: "mul-monto", requerido: false }) })}
        </div>
      </fieldset>
      <fieldset class="f-equipos__grupo" data-tipo="persona" hidden disabled>
        <legend class="u-oculto-visual">Suspensión</legend>
        ${campo({ id: "sus-nombre", etiqueta: "Nombre y apellido", control: html`<input class="ui-campo__control" id="sus-nombre" name="persona" autocomplete="off">` })}
        ${campo({ id: "sus-rol", etiqueta: "Rol", control: html`<select class="ui-campo__control" id="sus-rol" name="rol">${Object.entries(ROLES_SANCIONABLES).map(([v, t]) => html`<option value="${v}">${t}</option>`)}</select>` })}
        ${campo({ id: "sus-fechas", etiqueta: "Fechas de suspensión", control: html`<input class="ui-campo__control" id="sus-fechas" name="fechas" type="number" min="1" max="99" value="1" inputmode="numeric">` })}
        ${campo({
          id: "sus-motivo",
          etiqueta: "Motivo",
          control: html`<input class="ui-campo__control" id="sus-motivo" name="motivo" list="equipos-motivos" autocomplete="off">
            <datalist id="equipos-motivos">${MOTIVOS_FRECUENTES.map((m) => html`<option value="${m}"></option>`)}</datalist>`,
        })}
      </fieldset>
      <p class="f-equipos__error" data-error role="alert"></p>
      <div class="f-equipos__form-acciones">
        ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
        ${boton({ texto: "Guardar sanción", variante: "primario", tipo: "submit" })}
      </div>
    </form>
    ${vigentes.length
      ? html`<section class="f-equipos__vigentes" aria-label="Sanciones vigentes del equipo">
          <h3 class="f-equipos__leyenda">Vigentes</h3>
          <ul class="f-equipos__lista-vigentes" role="list">
            ${vigentes.map((x) => html`<li class="f-equipos__vigente">
              <span>${describir(x)} <span class="l-pagina__subtitulo">· desde el ${formatearFecha(x.fecha)}</span></span>
              ${boton({ texto: "Anular", variante: "fantasma", accion: "anular-sancion", valor: x.id })}
            </li>`)}
          </ul>
        </section>`
      : ""}`;

    const { dialogo, cerrar } = abrirDialogo({ titulo: `Sancionar a ${et.equipo.nombre}`, contenido: formulario });
    const form = /** @type {HTMLFormElement} */ (dialogo.querySelector('[data-form="sancion"]'));
    const tipo = () => String(new FormData(form).get("tipo"));
    const error = /** @type {HTMLElement} */ (form.querySelector("[data-error]"));

    form.addEventListener("change", () => {
      form.querySelectorAll("[data-tipo]").forEach((g) => {
        const activo = g.getAttribute("data-tipo") === tipo();
        /** @type {HTMLFieldSetElement} */ (g).hidden = !activo;
        /** @type {HTMLFieldSetElement} */ (g).disabled = !activo;
      });
      const concepto = /** @type {HTMLSelectElement | null} */ (form.elements.namedItem("concepto"));
      /** @type {HTMLElement} */ (form.querySelector("[data-otra]")).hidden = concepto?.value !== "otra";
    });

    dialogo.addEventListener("click", async (evento) => {
      const b = /** @type {HTMLElement} */ (evento.target).closest('[data-accion="anular-sancion"]');
      if (!b) return;
      const x = vigentes.find((v) => v.id === b.getAttribute("data-valor"));
      if (!x) return;
      const ok = await confirmar({ titulo: "¿Anular la sanción?", texto: `${describir(x)}. Queda en el historial como anulada${x.tipo === "multa" ? " y se anula lo que debía" : ""}.`, textoConfirmar: "Anular sanción", peligro: true });
      if (!ok) return;
      await anularSancion(x.id, { motivo: "Anulada por el cuerpo neutral desde Equipos", responsable: usuario.id });
      cerrar();
      mostrarToast("La sanción quedó anulada.");
      await recargar();
    });

    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const d = new FormData(form);
      const base = {
        temporadaId: temporada.id, jugadorId: null, inscripcionId: null, equipoTemporadaId: et.id, partidoId: null,
        fecha: hoy, observaciones: "", articulo: null, falloEl: null, anulacion: null,
      };
      if (tipo() === "multa") {
        const tipificada = multas.find((m) => m.id === d.get("concepto"));
        const motivo = tipificada?.concepto ?? String(d.get("motivoOtra") ?? "").trim();
        const monto = tipificada ? montoMulta(tipificada) : (parsearMonto(String(d.get("monto") ?? "")) ?? 0);
        if (!motivo) return void (error.textContent = "Escribí el motivo de la multa.");
        if (!monto || monto <= 0) return void (error.textContent = "Escribí el monto, por ejemplo 3.600.");
        await crearSancion({ ...base, tipo: "multa", origen: tipificada ? "multa-estatuto" : "manual", persona: null, fechas: 0, monto, motivo, articulo: tipificada?.articulo.replace(/^art\.\s*/i, "") ?? null });
        cerrar();
        mostrarToast(`Multa guardada: ${et.equipo.nombre} debe ${formatearMonto(monto)}. Se cobra en Pagos.`);
      } else {
        const nombre = String(d.get("persona") ?? "").trim();
        const fechas = Number(d.get("fechas"));
        if (!nombre) return void (error.textContent = "Escribí el nombre y el apellido.");
        if (!Number.isInteger(fechas) || fechas < 1) return void (error.textContent = "Escribí cuántas fechas, por ejemplo 2.");
        const rol = /** @type {'tecnico' | 'ayudante' | 'delegado'} */ (String(d.get("rol") ?? "tecnico"));
        await crearSancion({ ...base, tipo: "suspension", origen: "manual", persona: { nombre, rol }, fechas, monto: 0, motivo: String(d.get("motivo") ?? "").trim() || null });
        cerrar();
        mostrarToast(`Suspensión guardada: ${nombre}, ${fechas} ${fechas === 1 ? "fecha" : "fechas"}.`);
      }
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
