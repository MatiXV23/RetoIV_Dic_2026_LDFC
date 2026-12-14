/**
 * Servicio de habilitaciones: junta los datos que necesita la regla de dominio y la llama.
 * La regla en sí está SOLO en `core/domain/habilitacion.js`; acá no se decide nada.
 * Los índices se arman una vez y se rehacen cuando cambian los datos.
 */

import { puede } from "../auth/permisos.js";
import { calcularHabilitacion, habilitacionEquipo } from "../domain/habilitacion.js";
import { listar, versionDatos } from "./almacen.js";

/** @typedef {import('../domain/modelos.js').Inscripcion} Inscripcion */
/** @typedef {import('../domain/modelos.js').Partido} Partido */
/** @typedef {import('../domain/modelos.js').Habilitacion} Habilitacion */

/** @template T @param {Map<string, T[]>} mapa @param {string} clave @param {T} valor */
function agregar(mapa, clave, valor) {
  const lista = mapa.get(clave);
  if (lista) lista.push(valor);
  else mapa.set(clave, [valor]);
}

/** @type {Awaited<ReturnType<typeof armarContexto>> | null} */
let cache = null;

/** @param {string} temporadaId */
async function armarContexto(temporadaId) {
  const [temporadas, torneos, fechas, partidos, inscripciones, jugadores, sanciones, cargos, movimientos, formularios, equiposTemporada, equipos, cotizaciones] =
    await Promise.all(
      /** @type {const} */ ([
        "temporadas", "torneos", "fechas", "partidos", "inscripciones", "jugadores",
        "sanciones", "cargos", "movimientos", "formularios", "equiposTemporada", "equipos", "cotizaciones",
      ]).map((c) => listar(c)),
    );

  const temporada = temporadas.find((t) => t.id === temporadaId);
  const torneosIds = new Set(torneos.filter((t) => t.temporada_id === temporadaId).map((t) => t.id));
  const fechasIds = new Set(fechas.filter((f) => torneosIds.has(f.torneo_id)).map((f) => f.id));
  const partidosTemporada = partidos.filter((p) => fechasIds.has(p.fecha_id) && !p.anulacion);
  const equiposTemporadaIds = new Set(equiposTemporada.filter((et) => et.temporada_id === temporadaId).map((et) => et.id));

  /** @type {Map<string, Partido[]>} */
  const partidosPorEquipo = new Map();
  for (const p of partidosTemporada) {
    agregar(partidosPorEquipo, p.local_id, p);
    agregar(partidosPorEquipo, p.visitante_id, p);
  }

  const sancionesPorJugador = new Map();
  for (const s of sanciones) if (s.jugador_id && s.temporada_id === temporadaId) agregar(sancionesPorJugador, s.jugador_id, s);
  /** Suspensiones al cuerpo técnico y a delegados, por equipo: no inhabilitan jugadores, pero se avisan. */
  const sancionesCuerpoTecnico = new Map();
  for (const s of sanciones) if (s.persona && s.temporada_id === temporadaId) agregar(sancionesCuerpoTecnico, s.equipo_temporada_id, s);

  const cargosPorInscripcion = new Map();
  const cargosPorEquipo = new Map();
  for (const c of cargos) {
    if (c.inscripcion_id) agregar(cargosPorInscripcion, c.inscripcion_id, c);
    else agregar(cargosPorEquipo, c.equipo_temporada_id, c);
  }
  const movimientosPorCargo = new Map();
  for (const m of movimientos) if (m.cargo_id) agregar(movimientosPorCargo, m.cargo_id, m);

  /**
   * Eventos con el día del partido, en orden cronológico, para los avisos y el control de amarillas.
   * `liguilla` marca los de la Liguilla, que cuenta aparte (estatuto, art. 70 c y e).
   */
  const diaDePartido = new Map(partidosTemporada.map((p) => [p.id, p.dia]));
  const torneoDeFecha = new Map(fechas.filter((f) => fechasIds.has(f.id)).map((f) => [f.id, f.torneo_id]));
  const tipoDeTorneo = new Map(torneos.map((t) => [t.id, t.tipo]));
  const esDeLiguilla = new Map(partidosTemporada.map((p) => [p.id, tipoDeTorneo.get(torneoDeFecha.get(p.fecha_id)) === "liguilla"]));
  const eventosPorJugador = new Map();
  /** @type {(import('../domain/modelos.js').EventoPartido & { partido_id: string, dia: string, liguilla: boolean })[]} */
  const eventosTemporada = [];
  const ordenados = formularios
    .filter((f) => diaDePartido.get(f.partido_id))
    .sort((a, b) => (diaDePartido.get(a.partido_id) ?? "").localeCompare(diaDePartido.get(b.partido_id) ?? "") || a.cargado_el.localeCompare(b.cargado_el));
  for (const f of ordenados) {
    const dia = /** @type {string} */ (diaDePartido.get(f.partido_id));
    for (const e of f.eventos) {
      const conDia = { ...e, partido_id: f.partido_id, dia, liguilla: !!esDeLiguilla.get(f.partido_id) };
      agregar(eventosPorJugador, e.jugador_id, conDia);
      eventosTemporada.push(conDia);
    }
  }

  return {
    version: versionDatos(),
    temporada_id: temporadaId,
    temporada,
    partidosPorEquipo,
    sancionesPorJugador,
    sancionesCuerpoTecnico,
    cargosPorInscripcion,
    cargosPorEquipo,
    movimientosPorCargo,
    /** @type {import('../domain/modelos.js').Cotizacion[]} */
    cotizaciones,
    eventosPorJugador,
    eventosTemporada,
    inscripciones: inscripciones.filter((i) => equiposTemporadaIds.has(i.equipo_temporada_id)),
    jugadores: new Map(jugadores.map((j) => [j.id, j])),
    equiposTemporada: new Map(equiposTemporada.map((et) => [et.id, et])),
    equipos: new Map(equipos.map((e) => [e.id, e])),
  };
}

/**
 * Datos indexados de una temporada (cacheados hasta que cambien los datos).
 * @param {string} temporadaId
 */
export async function contextoTemporada(temporadaId) {
  if (cache && cache.version === versionDatos() && cache.temporada_id === temporadaId) return cache;
  cache = await armarContexto(temporadaId);
  return cache;
}

/**
 * Habilitación de una inscripción para una fecha.
 * @param {Awaited<ReturnType<typeof contextoTemporada>>} ctx
 * @param {Inscripcion} inscripcion
 * @param {string} fecha  `aaaa-mm-dd`
 * @returns {Habilitacion}
 */
export function habilitacionEnContexto(ctx, inscripcion, fecha) {
  const cargosJugador = ctx.cargosPorInscripcion.get(inscripcion.id) ?? [];
  const cargosEquipo = ctx.cargosPorEquipo.get(inscripcion.equipo_temporada_id) ?? [];
  // TODO(C-01): los avisos de amarillas usan el acumulado; la Liguilla cuenta aparte.
  const eventos = (ctx.eventosPorJugador.get(inscripcion.jugador_id) ?? []).filter((e) => e.dia < fecha && !e.liguilla);
  return calcularHabilitacion(
    {
      inscripcion,
      sanciones: ctx.sancionesPorJugador.get(inscripcion.jugador_id) ?? [],
      partidosEquipo: ctx.partidosPorEquipo.get(inscripcion.equipo_temporada_id) ?? [],
      cargosJugador,
      cargosEquipo,
      movimientos: [...cargosJugador, ...cargosEquipo].flatMap((c) => ctx.movimientosPorCargo.get(c.id) ?? []),
      paraAvisos: ctx.temporada ? { eventosTemporada: eventos, parametros: ctx.temporada.parametros } : undefined,
    },
    fecha,
  );
}

/**
 * Habilitación del equipo (deuda del equipo) para una fecha.
 * @param {Awaited<ReturnType<typeof contextoTemporada>>} ctx
 * @param {string} equipoTemporadaId
 * @param {string} fecha
 */
export function habilitacionDeEquipoEnContexto(ctx, equipoTemporadaId, fecha) {
  const cargosEquipo = ctx.cargosPorEquipo.get(equipoTemporadaId) ?? [];
  return habilitacionEquipo(
    { cargosEquipo, movimientos: cargosEquipo.flatMap((c) => ctx.movimientosPorCargo.get(c.id) ?? []) },
    fecha,
  );
}

/**
 * El próximo partido de un equipo desde una fecha (incluida), o null.
 * @param {Awaited<ReturnType<typeof contextoTemporada>>} ctx
 * @param {string} equipoTemporadaId
 * @param {string} desde
 * @returns {Partido | null}
 */
export function proximoPartido(ctx, equipoTemporadaId, desde) {
  return (
    (ctx.partidosPorEquipo.get(equipoTemporadaId) ?? [])
      .filter((p) => p.estado === "programado" && p.dia && p.dia >= desde)
      .sort((a, b) => (a.dia ?? "").localeCompare(b.dia ?? ""))[0] ?? null
  );
}

/**
 * Proyección para la vista pública: el estado es público; los motivos privados se reservan al equipo.
 * TODO(C-18, C-21): confirmar el alcance de los motivos visibles para otros equipos.
 * @param {Habilitacion} habilitacion
 * @param {import('../domain/modelos.js').Usuario | null} usuario
 * @param {string} equipoId
 * @returns {Habilitacion}
 */
export function habilitacionVisible(habilitacion, usuario, equipoId) {
  if (puede(usuario, "ver:datos-personales", { equipo_id: equipoId })) return habilitacion;
  return { ...habilitacion, motivos: habilitacion.habilitado ? [] : [{ codigo: "restringido", texto: "Los motivos los ven su equipo y el cuerpo neutral." }], avisos: [] };
}
