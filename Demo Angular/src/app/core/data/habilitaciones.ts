/**
 * Servicio de habilitaciones: junta los datos que necesita la regla de dominio y la llama.
 * La regla en sí está SOLO en `core/domain/habilitacion.ts`; acá no se decide nada.
 * Los índices se arman una vez y se rehacen cuando cambian los datos.
 */

import { puede } from '../auth/permisos';
import { calcularHabilitacion, habilitacionEquipo } from '../domain/habilitacion';
import type {
  Cargo,
  Cotizacion,
  Equipo,
  EquipoTemporada,
  EventoPartido,
  Habilitacion,
  Inscripcion,
  Jugador,
  Motivo,
  Movimiento,
  Partido,
  Sancion,
  Temporada,
  Usuario,
} from '../domain/modelos';
import { listar, versionDatos } from './almacen';

export type EventoTemporada = EventoPartido & {
  partido_id: string;
  dia: string;
  liguilla: boolean;
};

export interface ContextoTemporada {
  version: number;
  temporada_id: string;
  temporada: Temporada | undefined;
  partidosPorEquipo: Map<string, Partido[]>;
  sancionesPorJugador: Map<string, Sancion[]>;
  sancionesCuerpoTecnico: Map<string, Sancion[]>;
  cargosPorInscripcion: Map<string, Cargo[]>;
  cargosPorEquipo: Map<string, Cargo[]>;
  movimientosPorCargo: Map<string, Movimiento[]>;
  cotizaciones: Cotizacion[];
  eventosPorJugador: Map<string, EventoTemporada[]>;
  eventosTemporada: EventoTemporada[];
  inscripciones: Inscripcion[];
  jugadores: Map<string, Jugador>;
  equiposTemporada: Map<string, EquipoTemporada>;
  equipos: Map<string, Equipo>;
}

function agregar<T>(mapa: Map<string, T[]>, clave: string, valor: T): void {
  const lista = mapa.get(clave);
  if (lista) lista.push(valor);
  else mapa.set(clave, [valor]);
}

let cache: ContextoTemporada | null = null;

async function armarContexto(temporadaId: string): Promise<ContextoTemporada> {
  const [
    temporadas,
    torneos,
    fechas,
    partidos,
    inscripciones,
    jugadores,
    sanciones,
    cargos,
    movimientos,
    formularios,
    equiposTemporada,
    equipos,
    cotizaciones,
  ] = await Promise.all([
    listar('temporadas'),
    listar('torneos'),
    listar('fechas'),
    listar('partidos'),
    listar('inscripciones'),
    listar('jugadores'),
    listar('sanciones'),
    listar('cargos'),
    listar('movimientos'),
    listar('formularios'),
    listar('equiposTemporada'),
    listar('equipos'),
    listar('cotizaciones'),
  ]);

  const temporada = temporadas.find((t) => t.id === temporadaId);
  const torneosIds = new Set(torneos.filter((t) => t.temporada_id === temporadaId).map((t) => t.id));
  const fechasIds = new Set(fechas.filter((f) => torneosIds.has(f.torneo_id)).map((f) => f.id));
  const partidosTemporada = partidos.filter((p) => fechasIds.has(p.fecha_id) && !p.anulacion);
  const equiposTemporadaIds = new Set(equiposTemporada.filter((et) => et.temporada_id === temporadaId).map((et) => et.id));

  const partidosPorEquipo = new Map<string, Partido[]>();
  for (const p of partidosTemporada) {
    agregar(partidosPorEquipo, p.local_id, p);
    agregar(partidosPorEquipo, p.visitante_id, p);
  }

  const sancionesPorJugador = new Map<string, Sancion[]>();
  for (const s of sanciones) {
    if (s.jugador_id && s.temporada_id === temporadaId) agregar(sancionesPorJugador, s.jugador_id, s);
  }
  /** Suspensiones al cuerpo técnico y a delegados, por equipo: no inhabilitan jugadores, pero se avisan. */
  const sancionesCuerpoTecnico = new Map<string, Sancion[]>();
  for (const s of sanciones) {
    if (s.persona && s.temporada_id === temporadaId) agregar(sancionesCuerpoTecnico, s.equipo_temporada_id, s);
  }

  const cargosPorInscripcion = new Map<string, Cargo[]>();
  const cargosPorEquipo = new Map<string, Cargo[]>();
  for (const c of cargos) {
    if (c.inscripcion_id) agregar(cargosPorInscripcion, c.inscripcion_id, c);
    else agregar(cargosPorEquipo, c.equipo_temporada_id, c);
  }
  const movimientosPorCargo = new Map<string, Movimiento[]>();
  for (const m of movimientos) {
    if (m.cargo_id) agregar(movimientosPorCargo, m.cargo_id, m);
  }

  /**
   * Eventos con el día del partido, en orden cronológico, para los avisos y el control de amarillas.
   * `liguilla` marca los de la Liguilla, que cuenta aparte (estatuto, art. 70 c y e).
   */
  const diaDePartido = new Map(partidosTemporada.map((p) => [p.id, p.dia]));
  const torneoDeFecha = new Map(fechas.filter((f) => fechasIds.has(f.id)).map((f) => [f.id, f.torneo_id]));
  const tipoDeTorneo = new Map(torneos.map((t) => [t.id, t.tipo]));
  const esDeLiguilla = new Map(
    partidosTemporada.map((p) => [p.id, tipoDeTorneo.get(torneoDeFecha.get(p.fecha_id) ?? '') === 'liguilla']),
  );
  const eventosPorJugador = new Map<string, EventoTemporada[]>();
  const eventosTemporada: EventoTemporada[] = [];
  const ordenados = formularios
    .filter((f) => diaDePartido.get(f.partido_id))
    .sort(
      (a, b) =>
        (diaDePartido.get(a.partido_id) ?? '').localeCompare(diaDePartido.get(b.partido_id) ?? '') ||
        a.cargado_el.localeCompare(b.cargado_el),
    );
  for (const f of ordenados) {
    const dia = diaDePartido.get(f.partido_id) as string;
    for (const e of f.eventos) {
      const conDia: EventoTemporada = { ...e, partido_id: f.partido_id, dia, liguilla: !!esDeLiguilla.get(f.partido_id) };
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
    cotizaciones,
    eventosPorJugador,
    eventosTemporada,
    inscripciones: inscripciones.filter((i) => equiposTemporadaIds.has(i.equipo_temporada_id)),
    jugadores: new Map(jugadores.map((j) => [j.id, j])),
    equiposTemporada: new Map(equiposTemporada.map((et) => [et.id, et])),
    equipos: new Map(equipos.map((e) => [e.id, e])),
  };
}

/** Datos indexados de una temporada (cacheados hasta que cambien los datos). */
export async function contextoTemporada(temporadaId: string): Promise<ContextoTemporada> {
  if (cache && cache.version === versionDatos() && cache.temporada_id === temporadaId) return cache;
  cache = await armarContexto(temporadaId);
  return cache;
}

/** Habilitación de una inscripción para una fecha (`aaaa-mm-dd`). */
export function habilitacionEnContexto(
  ctx: ContextoTemporada,
  inscripcion: Inscripcion,
  fecha: string,
): Habilitacion {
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

/** Habilitación del equipo (deuda del equipo) para una fecha. */
export function habilitacionDeEquipoEnContexto(
  ctx: ContextoTemporada,
  equipoTemporadaId: string,
  fecha: string,
): { habilitado: boolean; motivos: Motivo[] } {
  const cargosEquipo = ctx.cargosPorEquipo.get(equipoTemporadaId) ?? [];
  return habilitacionEquipo(
    { cargosEquipo, movimientos: cargosEquipo.flatMap((c) => ctx.movimientosPorCargo.get(c.id) ?? []) },
    fecha,
  );
}

/** El próximo partido de un equipo desde una fecha (incluida), o null. */
export function proximoPartido(ctx: ContextoTemporada, equipoTemporadaId: string, desde: string): Partido | null {
  return (
    (ctx.partidosPorEquipo.get(equipoTemporadaId) ?? [])
      .filter((p) => p.estado === 'programado' && !!p.dia && p.dia >= desde)
      .sort((a, b) => (a.dia ?? '').localeCompare(b.dia ?? ''))[0] ?? null
  );
}

/**
 * Proyección para la vista pública: el estado es público; los motivos privados se reservan al equipo.
 * TODO(C-18, C-21): confirmar el alcance de los motivos visibles para otros equipos.
 */
export function habilitacionVisible(
  habilitacion: Habilitacion,
  usuario: Usuario | null,
  equipoId: string,
): Habilitacion {
  if (puede(usuario, 'ver:datos-personales', { equipo_id: equipoId })) return habilitacion;
  return {
    ...habilitacion,
    motivos: habilitacion.habilitado
      ? []
      : [{ codigo: 'restringido', texto: 'Los motivos los ven su equipo y el cuerpo neutral.' }],
    avisos: [],
  };
}
