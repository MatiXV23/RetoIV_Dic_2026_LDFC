/**
 * Inicio: el fixture de la temporada.
 * - Próxima fecha arriba. La habilitación de cada equipo se ve al entrar al legajo del partido.
 *   El delegado ve primero el partido de su equipo.
 * - Fixture de la primera y la segunda rueda: abre la fecha próxima y pliega el resto.
 * - El cuerpo neutral programa cada partido (cancha, día y hora), lo puede suspender y hace el sorteo.
 */

import { equipoDelUsuario, puede } from "../../core/auth/permisos.js";
import { usuarioActual } from "../../core/auth/sesion.js";
import { listarCanchas } from "../../core/data/canchas.js";
import { equiposDeTemporada } from "../../core/data/equipos.js";
import { guardarSorteo, programarPartido, suspenderPartido } from "../../core/data/fixture.js";
import { listarFechas, partidosDeFechas } from "../../core/data/partidos.js";
import { listarTorneos, temporadaActual } from "../../core/data/temporadas.js";
import { HORARIO_DESDE, HORARIO_HASTA } from "../../core/domain/programacion.js";
import { formatearFechaCorta, hoyIso } from "../../core/formato.js";
import { html, pintar } from "../../core/html.js";
import { enlace } from "../../core/router.js";
import { alerta } from "../../shared/ui/alerta.js";
import { boton } from "../../shared/ui/boton.js";
import { campo } from "../../shared/ui/campo.js";
import { abrirDialogo, confirmar } from "../../shared/ui/dialogo.js";
import { escudo } from "../../shared/ui/escudo.js";
import { estado } from "../../shared/ui/estado.js";
import { skeleton } from "../../shared/ui/skeleton.js";
import { mostrarToast } from "../../shared/ui/toast.js";
import { vacio } from "../../shared/ui/vacio.js";

/** @typedef {import('../../core/domain/modelos.js').Partido} Partido */
/** @typedef {import('../../core/domain/modelos.js').Fecha} Fecha */
/** @typedef {import('../../core/domain/modelos.js').Torneo} Torneo */
/** @typedef {import('../../core/domain/modelos.js').Motivo} Motivo */
/** @typedef {import('../../core/data/equipos.js').EquipoEnTemporada} EquipoEnTemporada */

/** Nombres cortos de los torneos, para que el selector entre en 375 px. */
const NOMBRE_CORTO = { rueda1: "1.ª rueda", rueda2: "2.ª rueda", liguilla: "Liguilla" };

/** Duración por defecto de un partido al programarlo. TODO(C-02): confirmar con la liga. */
const HORA_FIN_POR_DEFECTO = "15:45";

/**
 * @param {HTMLElement} contenedor
 * @param {Record<string, string>} _params
 */
export async function render(contenedor, _params) {
  pintar(contenedor, skeleton());
  const usuario = usuarioActual();
  if (!usuario) return;
  const puedeGestionar = puede(usuario, "gestionar:fixture");
  const miEquipoId = equipoDelUsuario(usuario);

  /** Estado de la pantalla */
  let torneoId = "";
  let soloMiEquipo = false;
  /** Fechas que el usuario abrió o cerró a mano (para no perderlas al volver a pintar). */
  const plegado = new Map();

  /** Datos cargados */
  /** @type {Torneo[]} */ let torneos = [];
  /** @type {Fecha[]} */ let fechas = [];
  /** @type {Partido[]} */ let partidos = [];
  /** @type {Map<string, EquipoEnTemporada>} */ let equipos = new Map();
  /** @type {import('../../core/domain/modelos.js').Cancha[]} */ let canchas = [];
  let temporadaId = "";
  let temporadaNombre = "";
  let miEquipoTemporadaId = "";
  const hoy = hoyIso();

  async function cargar() {
    const temporada = await temporadaActual(hoy);
    temporadaId = temporada.id;
    temporadaNombre = temporada.nombre;
    torneos = await listarTorneos(temporada.id);
    fechas = (await listarFechas(torneos.map((t) => t.id))).sort((a, b) => a.numero - b.numero);
    const [listaPartidos, listaEquipos, listaCanchas] = await Promise.all([
      partidosDeFechas(fechas.map((f) => f.id)),
      equiposDeTemporada(temporada.id),
      listarCanchas(),
    ]);
    partidos = listaPartidos.sort((a, b) => a.id.localeCompare(b.id));
    equipos = new Map(listaEquipos.map((et) => [et.id, et]));
    canchas = listaCanchas;
    miEquipoTemporadaId = listaEquipos.find((et) => et.equipoId === miEquipoId)?.id ?? "";
  }

  /** La primera fecha (en orden de torneo y número) con partidos por jugar. */
  function fechaProxima() {
    const orden = new Map(torneos.map((t) => [t.id, t.orden]));
    return (
      [...fechas]
        .sort((a, b) => (orden.get(a.torneoId) ?? 0) - (orden.get(b.torneoId) ?? 0) || a.numero - b.numero)
        .find((f) => partidos.some((p) => p.fechaId === f.id && (p.estado === "programado" || p.estado === "sin-programar"))) ?? null
    );
  }

  const nombreCancha = (/** @type {string | null} */ id) => canchas.find((c) => c.id === id)?.nombre ?? "";
  const esPropio = (/** @type {Partido} */ p) => !!miEquipoTemporadaId && (p.localId === miEquipoTemporadaId || p.visitanteId === miEquipoTemporadaId);

  // ---------- Fixture ----------

  /** @param {Partido} p */
  function detallePartido(p) {
    if (p.estado === "jugado") {
      return html`<span>Jugado · ${formatearFechaCorta(p.dia)}${p.canchaId ? ` · ${nombreCancha(p.canchaId)}` : ""}</span>`;
    }
    if (p.estado === "suspendido") return estado("anulada", "Suspendido");
    if (p.estado === "sin-programar") return estado("pendiente", "Sin programar");
    return html`<span>${formatearFechaCorta(p.dia)} · ${p.horaInicio} a ${p.horaFin} · ${nombreCancha(p.canchaId)}</span>`;
  }

  /** @param {Partido} p */
  function filaPartido(p) {
    const local = equipos.get(p.localId)?.equipo;
    const visitante = equipos.get(p.visitanteId)?.equipo;
    if (!local || !visitante) return "";
    const propio = esPropio(p);
    const centro = p.estado === "jugado" ? `${p.golesLocal} – ${p.golesVisitante}` : p.estado === "programado" ? p.horaInicio : "vs";

    return html`<li class="f-inicio__partido${propio ? " f-inicio__partido--propio" : ""}">
      <a class="f-inicio__link" href="${enlace("partidos", p.id)}" aria-label="${local.nombre} contra ${visitante.nombre}: ver legajo del partido">
        <span class="f-inicio__equipo f-inicio__equipo--local">
          ${escudo(local)}<span class="f-inicio__nombre">${local.nombre}</span>
        </span>
        <span class="f-inicio__centro${p.estado === "jugado" ? " f-inicio__centro--resultado" : ""}">${centro}</span>
        <span class="f-inicio__equipo f-inicio__equipo--visitante">
          <span class="f-inicio__nombre">${visitante.nombre}</span>${escudo(visitante)}
        </span>
        <span class="f-inicio__detalle">
          ${detallePartido(p)}
          ${propio ? html`<span class="f-inicio__propio">Tu equipo</span>` : ""}
        </span>
      </a>
      ${puedeGestionar && p.estado !== "jugado"
        ? html`<div class="f-inicio__acciones">
            ${boton({ texto: `Programar ${local.nombre} vs ${visitante.nombre}`, variante: "fantasma", icono: "mas", soloIcono: true, accion: "programar", valor: p.id })}
          </div>`
        : ""}
    </li>`;
  }

  /**
   * @param {Fecha} f
   * @param {string | null} proximaId
   */
  function bloqueFecha(f, proximaId) {
    const esProxima = f.id === proximaId;
    const delaFecha = partidos
      .filter((p) => p.fechaId === f.id && (!soloMiEquipo || esPropio(p)))
      // En la fecha próxima, el delegado ve primero el partido de su equipo.
      .sort((a, b) => (esProxima ? Number(esPropio(b)) - Number(esPropio(a)) : 0));
    if (!delaFecha.length) return "";
    const abierta = plegado.has(f.id) ? plegado.get(f.id) : esProxima;
    const jugados = delaFecha.filter((p) => p.estado === "jugado").length;
    const resumenFecha = jugados === delaFecha.length ? "Jugada" : jugados ? `${jugados} de ${delaFecha.length} jugados` : "";

    return html`<details class="f-inicio__fecha${esProxima ? " f-inicio__fecha--proxima" : ""}" data-fecha="${f.id}" ${abierta ? "open" : ""}>
      <summary class="f-inicio__fecha-resumen">
        <span class="f-inicio__fecha-titulo">Fecha ${f.numero}</span>
        <span class="f-inicio__fecha-dia">${f.dia ? formatearFechaCorta(f.dia) : "Día a definir"}</span>
        ${esProxima ? estado("pendiente", "Próxima") : resumenFecha ? html`<span class="f-inicio__fecha-estado">${resumenFecha}</span>` : ""}
      </summary>
      <ul class="f-inicio__partidos" role="list">${delaFecha.map((p) => filaPartido(p))}</ul>
    </details>`;
  }

  function seccionSorteo() {
    const lista = [...equipos.values()].sort((a, b) => (a.posicion ?? 99) - (b.posicion ?? 99));
    const cerrado = partidos.some((p) => p.estado === "jugado");
    const editable = puedeGestionar && !cerrado;

    return html`<details class="f-inicio__sorteo">
      <summary class="f-inicio__sorteo-resumen">Sorteo de posiciones</summary>
      <div class="f-inicio__sorteo-cuerpo">
        <p class="l-pagina__subtitulo">
          En el lanzamiento se sortea la posición de cada equipo (1 a ${lista.length}) y los cruces salen de una plantilla por posición.
          La plantilla que usa la app es provisoria hasta tener la de la liga.
        </p>
        ${cerrado
          ? alerta({ tono: "info", titulo: "El sorteo quedó cerrado", contenido: "Ya se jugaron partidos de la temporada, así que las posiciones y los cruces no se pueden cambiar." })
          : ""}
        ${editable
          ? html`<form class="f-inicio__sorteo-form" data-formulario="sorteo">
              <div class="f-inicio__errores-sorteo" aria-live="assertive"></div>
              <ol class="f-inicio__posiciones" role="list">
                ${lista.map(
                  (et) => html`<li class="f-inicio__posicion">
                    ${escudo(et.equipo)}
                    <label class="f-inicio__posicion-nombre" for="pos-${et.id}">${et.equipo.nombre}</label>
                    <select class="ui-campo__control f-inicio__posicion-select" id="pos-${et.id}" name="${et.id}" required>
                      ${lista.map((_, i) => html`<option value="${i + 1}" ${et.posicion === i + 1 ? "selected" : ""}>${i + 1}</option>`)}
                    </select>
                  </li>`,
                )}
              </ol>
              ${boton({ texto: "Guardar sorteo y armar cruces", variante: "secundario", tipo: "submit" })}
            </form>`
          : html`<ol class="f-inicio__posiciones" role="list">
              ${lista.map(
                (et) => html`<li class="f-inicio__posicion">
                  <span class="f-inicio__posicion-numero">${et.posicion ?? "—"}</span>
                  ${escudo(et.equipo)}
                  <span class="f-inicio__posicion-nombre">${et.equipo.nombre}</span>
                </li>`,
              )}
            </ol>`}
      </div>
    </details>`;
  }

  function pintarTodo() {
    const proxima = fechaProxima();
    if (!torneoId) torneoId = proxima?.torneoId ?? torneos.find((t) => t.tipo !== "liguilla")?.id ?? torneos[0]?.id ?? "";
    const torneo = torneos.find((t) => t.id === torneoId);
    const fechasTorneo = fechas.filter((f) => f.torneoId === torneoId);

    let contenido;
    if (torneo?.tipo === "liguilla" || !fechasTorneo.length) {
      // TODO(C-01): la Liguilla no tiene formato definido.
      contenido = vacio({
        icono: "calendario",
        titulo: "Formato a definir",
        texto: "Todavía no sabemos cómo se juega la Liguilla. Cuando la liga lo confirme, sus partidos aparecen acá.",
      });
    } else {
      // La fecha próxima va primero, abierta; después el resto en orden, plegadas.
      const proximaAca = fechasTorneo.find((f) => f.id === proxima?.id);
      const resto = fechasTorneo.filter((f) => f !== proximaAca);
      contenido = html`<div class="f-inicio__fechas">
        ${proximaAca ? bloqueFecha(proximaAca, proximaAca.id) : ""}
        ${resto.length && proximaAca ? html`<h3 class="f-inicio__fechas-titulo">Todas las fechas</h3>` : ""}
        ${resto.map((f) => bloqueFecha(f, proxima?.id ?? null))}
      </div>`;
    }

    pintar(
      contenedor,
      html`<section class="l-pagina f-inicio">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Fixture</h1>
            <p class="l-pagina__subtitulo">
              ${temporadaNombre}${proxima?.dia ? ` · Próxima fecha: ${formatearFechaCorta(proxima.dia)}` : ""}. Tocá un partido para ver su legajo.
            </p>
          </div>
        </header>

        <section class="f-inicio__fixture" aria-label="Fixture">

          <div class="f-inicio__controles">
            <div class="f-inicio__torneos" role="group" aria-label="Torneo">
              ${torneos.map(
                (t) => html`<button class="f-inicio__torneo" type="button" data-accion="torneo" data-valor="${t.id}" aria-pressed="${String(t.id === torneoId)}">${NOMBRE_CORTO[t.tipo] ?? t.nombre}</button>`,
              )}
            </div>
            ${miEquipoTemporadaId
              ? html`<label class="f-inicio__filtro">
                  <input class="f-inicio__filtro-check" type="checkbox" data-filtro="mi-equipo" ${soloMiEquipo ? "checked" : ""}>
                  <span>Solo partidos de mi equipo</span>
                </label>`
              : ""}
          </div>

          ${contenido}
          ${seccionSorteo()}
        </section>
      </section>`,
    );
  }

  /** @param {HTMLElement} zona @param {Motivo[]} errores */
  function mostrarErrores(zona, errores) {
    pintar(
      zona,
      alerta({
        tono: "peligro",
        titulo: errores.length === 1 ? "Revisá este dato" : "Revisá estos datos",
        contenido: html`<ul class="f-inicio__lista-errores">${errores.map((e) => html`<li>${e.texto}</li>`)}</ul>`,
      }),
    );
    zona.classList.remove("m-shake");
    void zona.offsetWidth;
    zona.classList.add("m-shake");
  }

  /** @param {string} partidoId */
  function abrirProgramacion(partidoId) {
    const p = partidos.find((x) => x.id === partidoId);
    if (!p) return;
    const fecha = fechas.find((f) => f.id === p.fechaId);
    const local = equipos.get(p.localId)?.equipo.nombre ?? "";
    const visitante = equipos.get(p.visitanteId)?.equipo.nombre ?? "";
    const dia = p.dia ?? fecha?.dia ?? "";
    const inicio = p.horaInicio ?? HORARIO_DESDE;
    const fin = p.horaFin ?? HORA_FIN_POR_DEFECTO;

    const { dialogo, cerrar } = abrirDialogo({
      titulo: `Programar ${local} vs ${visitante}`,
      contenido: html`<form class="ui-dialogo__form" novalidate>
        <div class="f-inicio__errores" aria-live="assertive"></div>
        ${campo({
          id: "prog-cancha",
          etiqueta: "Cancha",
          control: html`<select class="ui-campo__control" id="prog-cancha" name="canchaId" required>
            <option value="">Elegí una cancha</option>
            ${canchas.map((c) => html`<option value="${c.id}" ${c.id === p.canchaId ? "selected" : ""}>${c.nombre}</option>`)}
          </select>`,
        })}
        ${campo({
          id: "prog-dia",
          etiqueta: "Día",
          control: html`<input class="ui-campo__control" id="prog-dia" name="dia" type="date" value="${dia}" required>`,
        })}
        <div class="f-inicio__horas">
          ${campo({
            id: "prog-inicio",
            etiqueta: "Empieza",
            control: html`<input class="ui-campo__control" id="prog-inicio" name="horaInicio" type="time" min="${HORARIO_DESDE}" max="${HORARIO_HASTA}" step="900" value="${inicio}" required>`,
          })}
          ${campo({
            id: "prog-fin",
            etiqueta: "Termina",
            control: html`<input class="ui-campo__control" id="prog-fin" name="horaFin" type="time" min="${HORARIO_DESDE}" max="${HORARIO_HASTA}" step="900" value="${fin}" required>`,
          })}
        </div>
        <p class="l-pagina__subtitulo">Los partidos se juegan entre las ${HORARIO_DESDE} y las ${HORARIO_HASTA}.</p>
        <div class="ui-dialogo__acciones">
          ${boton({ texto: "Cancelar", variante: "secundario", accion: "cerrar-dialogo" })}
          ${boton({ texto: "Guardar programación", variante: "primario", tipo: "submit" })}
        </div>
        ${p.estado !== "suspendido"
          ? html`<div class="f-inicio__suspender">${boton({ texto: "Suspender partido", variante: "peligro", accion: "suspender", valor: p.id })}</div>`
          : ""}
      </form>`,
    });

    const form = /** @type {HTMLFormElement} */ (dialogo.querySelector("form"));
    const zona = /** @type {HTMLElement} */ (dialogo.querySelector(".f-inicio__errores"));
    dialogo.addEventListener("click", (evento) => {
      if (!(/** @type {HTMLElement} */ (evento.target).closest('[data-accion="suspender"]'))) return;
      cerrar();
      suspender(partidoId);
    });
    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      const datos = new FormData(form);
      const resultado = await programarPartido(partidoId, {
        canchaId: String(datos.get("canchaId") ?? ""),
        dia: String(datos.get("dia") ?? ""),
        horaInicio: String(datos.get("horaInicio") ?? ""),
        horaFin: String(datos.get("horaFin") ?? ""),
      });
      if (!resultado.ok) {
        mostrarErrores(zona, resultado.errores);
        return;
      }
      cerrar();
      await cargar();
      pintarTodo();
      mostrarToast(`Programaste ${local} vs ${visitante}.`);
    });
  }

  contenedor.addEventListener("click", async (evento) => {
    const objetivo = /** @type {HTMLElement} */ (evento.target).closest("[data-accion]");
    if (!objetivo) return;
    const accion = objetivo.getAttribute("data-accion");
    const valor = objetivo.getAttribute("data-valor") ?? "";

    if (accion === "torneo") {
      torneoId = valor;
      pintarTodo();
    }

    if (accion === "programar" && puedeGestionar) abrirProgramacion(valor);
  });

  /** @param {string} valor  id del partido */
  async function suspender(valor) {
    const p = partidos.find((x) => x.id === valor);
    if (!p) return;
    const local = equipos.get(p.localId)?.equipo.nombre ?? "";
    const visitante = equipos.get(p.visitanteId)?.equipo.nombre ?? "";
    const ok = await confirmar({
      titulo: "¿Suspender el partido?",
      texto: `${local} vs ${visitante} queda como suspendido. No cuenta como fecha cumplida de sanciones y lo podés reprogramar después.`,
      textoConfirmar: "Suspender partido",
      peligro: true,
    });
    if (!ok) return;
    const resultado = await suspenderPartido(valor);
    if (!resultado.ok) {
      mostrarToast(resultado.error, { tono: "peligro" });
      return;
    }
    await cargar();
    pintarTodo();
    mostrarToast(`Suspendiste ${local} vs ${visitante}.`);
  }


  contenedor.addEventListener("change", (evento) => {
    const objetivo = /** @type {HTMLInputElement} */ (evento.target);
    if (objetivo.matches('[data-filtro="mi-equipo"]')) {
      soloMiEquipo = objetivo.checked;
      pintarTodo();
    }
  });

  // Recordar qué fechas abrió o cerró el usuario.
  contenedor.addEventListener(
    "toggle",
    (evento) => {
      const detalles = /** @type {HTMLDetailsElement} */ (evento.target);
      const id = detalles.getAttribute?.("data-fecha");
      if (id) plegado.set(id, detalles.open);
    },
    true,
  );

  contenedor.addEventListener("submit", async (evento) => {
    const form = /** @type {HTMLFormElement} */ (evento.target);
    if (form.getAttribute("data-formulario") !== "sorteo" || !puedeGestionar) return;
    evento.preventDefault();

    /** @type {Record<string, number>} */
    const posiciones = {};
    for (const [et, pos] of new FormData(form)) posiciones[et] = Number(pos);

    const ok = await confirmar({
      titulo: "¿Guardar el sorteo?",
      texto: "Se arman de nuevo los cruces de las dos ruedas según las posiciones. Las programaciones que ya cargaste quedan en los partidos, con los equipos nuevos.",
      textoConfirmar: "Guardar sorteo",
    });
    if (!ok) return;

    const resultado = await guardarSorteo(temporadaId, posiciones);
    if (!resultado.ok) {
      const zona = /** @type {HTMLElement} */ (form.querySelector(".f-inicio__errores-sorteo"));
      mostrarErrores(zona, resultado.errores);
      return;
    }
    await cargar();
    pintarTodo();
    mostrarToast("Guardaste el sorteo y se armaron los cruces.");
  });

  await cargar();
  pintarTodo();
}
