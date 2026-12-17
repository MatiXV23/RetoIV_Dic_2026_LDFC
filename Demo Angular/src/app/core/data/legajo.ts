/**
 * Escrituras del legajo del partido: planillas de jugadores y formulario arbitral.
 * Al cargar el formulario se actualiza el resultado y se guardan las sanciones: las sugiere la regla de dominio
 * (incluida la multa al equipo por expulsados) y el cuerpo neutral las revisa antes de guardar.
 */

import type {
  EventoPartido,
  FormularioArbitral,
  OrigenSancion,
  Partido,
  PlanillaPartido,
  Sancion,
  Temporada,
} from '../domain/modelos';
import { sancionesAutomaticas, validarSancionesRevisadas } from '../domain/sanciones';
import { actualizar, crear, listar } from './almacen';
import { anularSancion, crearSancion } from './sanciones';

/**
 * Guarda la planilla de jugadores de un equipo en un partido. Si ya existía, la corrige y guarda la
 * versión anterior en `versiones` (nada se borra). TODO(C-13)
 */
export async function guardarPlanilla(
  datos: {
    partido_id: string;
    equipo_temporada_id: string;
    firmaron: string[];
    tecnico: string;
    ayudante: string;
    delegado: string;
  },
  usuarioId: string,
): Promise<PlanillaPartido> {
  const planillas = await listar('planillas');
  const existente = planillas.find(
    (p) => p.partido_id === datos.partido_id && p.equipo_temporada_id === datos.equipo_temporada_id,
  );
  const ahora = new Date().toISOString();
  if (!existente) {
    return crear('planillas', { ...datos, cargada_por: usuarioId, cargada_el: ahora });
  }
  const { versiones = [], id, ...anterior } = existente;
  return actualizar('planillas', id, {
    ...datos,
    cargada_por: usuarioId,
    cargada_el: ahora,
    versiones: [...versiones, anterior],
  });
}

type ContextoFormulario =
  | { error: string }
  | {
      partido: Partido;
      temporada: Temporada;
      esLiguilla: boolean;
      eventosPrevios: EventoPartido[];
      existente: FormularioArbitral | undefined;
    };

/**
 * Lo que hace falta para calcular las sanciones de un formulario: el partido, su temporada y los eventos previos de
 * la misma competencia (la Liguilla cuenta aparte), en orden cronológico.
 */
async function contextoDelFormulario(
  partidoId: string,
  { corrigiendo = false }: { corrigiendo?: boolean } = {},
): Promise<ContextoFormulario> {
  const [partidos, fechas, torneos, temporadas, formularios] = await Promise.all([
    listar('partidos'),
    listar('fechas'),
    listar('torneos'),
    listar('temporadas'),
    listar('formularios'),
  ]);
  const partido = partidos.find((p) => p.id === partidoId);
  if (!partido || partido.anulacion) return { error: 'No encontramos el partido.' };
  const diaPartido = partido.dia;
  if (!diaPartido) return { error: 'El partido todavía no tiene día. Programalo antes de cargar el formulario.' };
  const existente = formularios.find((f) => f.partido_id === partido.id);
  if (existente && !corrigiendo) return { error: 'Este partido ya tiene el formulario arbitral cargado.' };
  if (!existente && corrigiendo) return { error: 'Este partido todavía no tiene el formulario arbitral cargado.' };

  const fecha = fechas.find((f) => f.id === partido.fecha_id);
  const torneo = torneos.find((t) => t.id === fecha?.torneo_id);
  const temporada = temporadas.find((t) => t.id === torneo?.temporada_id);
  if (!temporada) return { error: 'No encontramos la temporada del partido.' };

  // Los eventos de los formularios de partidos anteriores o del mismo día.
  const esLiguilla = torneo?.tipo === 'liguilla';
  const torneosCompetencia = new Set(
    torneos.filter((t) => t.temporada_id === temporada.id && (t.tipo === 'liguilla') === esLiguilla).map((t) => t.id),
  );
  const fechasCompetencia = new Set(fechas.filter((f) => torneosCompetencia.has(f.torneo_id)).map((f) => f.id));
  const diaPorPartido = new Map(partidos.filter((p) => fechasCompetencia.has(p.fecha_id)).map((p) => [p.id, p.dia]));
  const eventosPrevios = formularios
    .filter(
      (f) =>
        f.partido_id !== partido.id &&
        diaPorPartido.has(f.partido_id) &&
        (diaPorPartido.get(f.partido_id) ?? '') <= diaPartido,
    )
    .sort(
      (a, b) =>
        (diaPorPartido.get(a.partido_id) ?? '').localeCompare(diaPorPartido.get(b.partido_id) ?? '') ||
        a.cargado_el.localeCompare(b.cargado_el),
    )
    .flatMap((f) => f.eventos);
  return { partido, temporada, esLiguilla, eventosPrevios, existente };
}

/**
 * Las sanciones que sugiere el estatuto para un formulario, antes de guardarlo, para que el cuerpo neutral las revise:
 * suspensiones por roja y por acumulación de amarillas, y multa al equipo por expulsados.
 */
export async function sancionesSugeridas(
  partidoId: string,
  eventos: EventoPartido[],
  opciones?: { corrigiendo?: boolean },
): Promise<{ ok: true; sanciones: Omit<Sancion, 'id' | 'cargo_id'>[] } | { ok: false; error: string }> {
  const ctx = await contextoDelFormulario(partidoId, opciones);
  if ('error' in ctx) return { ok: false, error: ctx.error };
  return { ok: true, sanciones: sancionesAutomaticas({ ...ctx, eventos }) };
}

/**
 * Carga el formulario arbitral de un partido (una sola vez).
 * - Calcula el resultado con los goles y deja el partido como jugado.
 * - Guarda las sanciones que revisó el cuerpo neutral o, si no vienen, las que sugiere el estatuto (rojas,
 * acumulación de amarillas y multa por expulsados).
 */
export async function guardarFormulario(
  datos: {
    partido_id: string;
    terna: [string, string, string];
    observaciones: string;
    eventos: EventoPartido[];
    sanciones?: Omit<Sancion, 'id' | 'cargo_id'>[];
  },
  usuarioId: string,
): Promise<{ ok: true; formulario: FormularioArbitral; sanciones: Sancion[] } | { ok: false; error: string }> {
  const ctx = await contextoDelFormulario(datos.partido_id);
  if ('error' in ctx) return { ok: false, error: ctx.error };
  const { partido } = ctx;
  // Las que revisó el cuerpo neutral; si no vienen, las que sugiere el estatuto.
  const borradores = datos.sanciones ?? sancionesAutomaticas({ ...ctx, eventos: datos.eventos });
  const errores = validarSancionesRevisadas(borradores);
  if (errores.length) return { ok: false, error: errores.map((e) => e.texto).join(' ') };

  const formulario = await crear('formularios', {
    partido_id: partido.id,
    terna: datos.terna,
    observaciones: datos.observaciones,
    eventos: datos.eventos,
    cargado_por: usuarioId,
    cargado_el: new Date().toISOString(),
  });

  const goles = (et: string): number =>
    datos.eventos.filter((e) => e.tipo === 'gol' && e.equipo_temporada_id === et).length;
  await actualizar('partidos', partido.id, {
    goles_local: goles(partido.local_id),
    goles_visitante: goles(partido.visitante_id),
    estado: 'jugado',
  });

  const sanciones: Sancion[] = [];
  for (const borrador of borradores) {
    sanciones.push(await crearSancion(borrador));
  }
  return { ok: true, formulario, sanciones };
}

/** Sanciones que el formulario genera solo, a diferencia de las que carga el cuerpo neutral a mano. */
const ORIGENES_DEL_FORMULARIO = new Set<OrigenSancion>(['roja', 'acumulacion', 'multa-rojas']);

/** Una sanción del formulario se reconoce por su origen y a quién alcanza. */
const claveSancion = (s: Pick<Sancion, 'origen' | 'jugador_id' | 'equipo_temporada_id'>): string =>
  `${s.origen}|${s.jugador_id ?? ''}|${s.equipo_temporada_id}`;

/**
 * Corrige el formulario arbitral ya cargado de un partido (LEG-04). TODO(C-13): falta que la Liga diga quién puede
 * corregirlo y hasta cuándo.
 * - Guarda la versión anterior en `versiones` (nada se borra) y recalcula el resultado.
 * - Las sanciones que generó el formulario se comparan con las nuevas que revisó el cuerpo neutral: las que siguen
 *   iguales se conservan, las que cambian o ya no corresponden se anulan y se crean las nuevas.
 * - Una sanción con fallo del Tribunal de Penas se conserva siempre: el fallo es una decisión aparte.
 * La tabla y los goleadores se recalculan solos, porque salen de los formularios.
 */
export async function corregirFormulario(
  datos: {
    partido_id: string;
    terna: [string, string, string];
    observaciones: string;
    eventos: EventoPartido[];
    sanciones?: Omit<Sancion, 'id' | 'cargo_id'>[];
  },
  usuarioId: string,
): Promise<
  | { ok: true; formulario: FormularioArbitral; creadas: Sancion[]; anuladas: Sancion[]; conservadas: Sancion[] }
  | { ok: false; error: string }
> {
  const ctx = await contextoDelFormulario(datos.partido_id, { corrigiendo: true });
  if ('error' in ctx) return { ok: false, error: ctx.error };
  const { partido, existente } = ctx;
  if (!existente) return { ok: false, error: 'Este partido todavía no tiene el formulario arbitral cargado.' };
  const borradores = datos.sanciones ?? sancionesAutomaticas({ ...ctx, eventos: datos.eventos });
  const errores = validarSancionesRevisadas(borradores);
  if (errores.length) return { ok: false, error: errores.map((e) => e.texto).join(' ') };

  const { versiones = [], id, ...anterior } = existente;
  const formulario = await actualizar('formularios', id, {
    terna: datos.terna,
    observaciones: datos.observaciones,
    eventos: datos.eventos,
    cargado_por: usuarioId,
    cargado_el: new Date().toISOString(),
    versiones: [...versiones, anterior],
  });

  const goles = (et: string): number =>
    datos.eventos.filter((e) => e.tipo === 'gol' && e.equipo_temporada_id === et).length;
  await actualizar('partidos', partido.id, {
    goles_local: goles(partido.local_id),
    goles_visitante: goles(partido.visitante_id),
    estado: 'jugado',
  });

  const actuales: Sancion[] = (await listar('sanciones')).filter(
    (s) => s.partido_id === partido.id && !s.anulacion && ORIGENES_DEL_FORMULARIO.has(s.origen),
  );
  const anulacion = { motivo: 'Se corrigió el formulario arbitral', responsable: usuarioId };
  const creadas: Sancion[] = [];
  const anuladas: Sancion[] = [];
  const conservadas: Sancion[] = [];
  const pendientes = new Map(actuales.map((s) => [claveSancion(s), s]));
  for (const borrador of borradores) {
    const actual = pendientes.get(claveSancion(borrador));
    pendientes.delete(claveSancion(borrador));
    const igual =
      !!actual &&
      actual.fechas === borrador.fechas &&
      actual.monto === borrador.monto &&
      (actual.unidad ?? 'UYU') === (borrador.unidad ?? 'UYU');
    if (actual && (igual || actual.fallo_el)) {
      conservadas.push(actual);
      continue;
    }
    if (actual) anuladas.push(await anularSancion(actual.id, anulacion));
    creadas.push(await crearSancion(borrador));
  }
  for (const actual of pendientes.values()) {
    if (actual.fallo_el) conservadas.push(actual);
    else anuladas.push(await anularSancion(actual.id, anulacion));
  }
  return { ok: true, formulario, creadas, anuladas, conservadas };
}
