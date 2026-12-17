/**
 * Escrituras del fixture: alta, edición y baja de ruedas, fechas y partidos; programación y suspensiones.
 * Nada se borra: lo que se quita queda anulado, con responsable y fecha, y deja de aparecer en las lecturas.
 */

import { impedimentoParaQuitar, validarFecha, validarPartido, validarRueda } from '../domain/armado-fixture';
import type { EstadoPartido, Fecha, Motivo, Partido, TipoTorneo, Torneo } from '../domain/modelos';
import { validarProgramacion } from '../domain/programacion';
import { actualizar, anular, type Colecciones, crear, listar } from './almacen';

export interface ConErrores {
  ok: false;
  errores: Motivo[];
}

async function vigentes<K extends 'torneos' | 'fechas' | 'partidos'>(coleccion: K): Promise<Colecciones[K]> {
  const lista = await listar(coleccion);
  return lista.filter((x) => !x.anulacion) as Colecciones[K];
}

const noExiste = (que: string): ConErrores => ({
  ok: false,
  errores: [{ codigo: 'no-existe', texto: `No encontramos ${que}.` }],
});

/** Programa (o reprograma) un partido: cancha, día y hora. TODO(C-02): se carga a mano cada semana. */
export async function programarPartido(
  partidoId: string,
  datos: { cancha_id: string; dia: string; hora_inicio: string },
): Promise<{ ok: true; partido: Partido } | { ok: false; errores: Motivo[] }> {
  const [partidos, canchas] = await Promise.all([vigentes('partidos'), listar('canchas')]);
  const partido = partidos.find((p) => p.id === partidoId);
  if (!partido) return { ok: false, errores: [{ codigo: 'sin-partido', texto: 'No encontramos el partido.' }] };
  if (partido.estado === 'jugado') {
    return {
      ok: false,
      errores: [{ codigo: 'jugado', texto: 'El partido ya se jugó: no se puede reprogramar.' }],
    };
  }
  const nombre = (id: string): string => canchas.find((c) => c.id === id)?.nombre ?? 'La cancha';
  const errores = validarProgramacion({ partido_id: partidoId, ...datos }, partidos, nombre);
  if (errores.length) return { ok: false, errores };

  const actualizado = await actualizar('partidos', partidoId, { ...datos, estado: 'programado' });
  return { ok: true, partido: actualizado };
}

/** Suspende un partido (por ejemplo, por lluvia). Queda en el historial y no cuenta como fecha cumplida. */
export async function suspenderPartido(
  partidoId: string,
): Promise<{ ok: true; partido: Partido } | { ok: false; error: string }> {
  const partidos = await vigentes('partidos');
  const partido = partidos.find((p) => p.id === partidoId);
  if (!partido) return { ok: false, error: 'No encontramos el partido.' };
  if (partido.estado === 'jugado') return { ok: false, error: 'El partido ya se jugó: no se puede suspender.' };
  return { ok: true, partido: await actualizar('partidos', partidoId, { estado: 'suspendido' }) };
}

// ---------- Ruedas ----------

/** Agrega una rueda a la temporada (si no trae id) o cambia una que ya existe. */
export async function guardarRueda({
  id,
  temporada_id: temporadaId,
  nombre,
  tipo,
  orden,
}: {
  id?: string;
  temporada_id: string;
  nombre: string;
  tipo: TipoTorneo;
  orden: number;
}): Promise<{ ok: true; torneo: Torneo } | ConErrores> {
  const torneos = (await vigentes('torneos')).filter((t) => t.temporada_id === temporadaId);
  const actual = torneos.find((t) => t.id === id);
  if (id && !actual) return noExiste('la rueda');
  const otras = torneos.filter((t) => t.id !== id).sort((a, b) => a.orden - b.orden);
  const errores = validarRueda({ nombre }, otras);
  if (actual && actual.tipo !== tipo && (await partidosConDatos(await partidosDeRueda(actual.id))).length) {
    errores.push({
      codigo: 'tipo',
      texto: 'La rueda ya tiene partidos jugados: no se puede cambiar cómo suma, porque cambiaría las sanciones.',
    });
  }
  if (errores.length) return { ok: false, errores };

  const torneo = actual
    ? await actualizar('torneos', actual.id, { nombre: nombre.trim(), tipo })
    : await crear('torneos', { temporada_id: temporadaId, nombre: nombre.trim(), tipo, orden: 0, anulacion: null });
  const ordenadas = [...otras];
  ordenadas.splice(Math.max(0, orden - 1), 0, torneo);
  for (const [i, t] of ordenadas.entries()) {
    if (t.orden !== i + 1) await actualizar('torneos', t.id, { orden: i + 1 });
  }
  return { ok: true, torneo };
}

async function partidosDeRueda(torneoId: string): Promise<Partido[]> {
  const fechasIds = new Set((await vigentes('fechas')).filter((f) => f.torneo_id === torneoId).map((f) => f.id));
  return (await vigentes('partidos')).filter((p) => fechasIds.has(p.fecha_id));
}

/** Ids de los partidos con planilla o formulario cargado. */
export async function partidosConLegajo(): Promise<Set<string>> {
  const [planillas, formularios] = await Promise.all([listar('planillas'), listar('formularios')]);
  return new Set([...planillas, ...formularios].map((x) => x.partido_id));
}

async function partidosConDatos(partidos: Partido[]): Promise<Partido[]> {
  const conLegajo = await partidosConLegajo();
  return partidos.filter((p) => impedimentoParaQuitar([p], conLegajo));
}

/**
 * Quita una rueda, una fecha o un partido del fixture, con todo lo que contiene. No se puede si algún partido ya
 * tiene datos cargados.
 */
export async function quitarDelFixture(
  que: 'rueda' | 'fecha' | 'partido',
  id: string,
  responsable: string,
): Promise<{ ok: true } | ConErrores> {
  const coleccion = ({ rueda: 'torneos', fecha: 'fechas', partido: 'partidos' } as const)[que];
  if (!(await vigentes(coleccion)).some((x) => x.id === id)) return noExiste('lo que querés quitar');

  const fechas = (await vigentes('fechas')).filter(
    (f) => (que === 'rueda' && f.torneo_id === id) || (que === 'fecha' && f.id === id),
  );
  const fechasIds = new Set(fechas.map((f) => f.id));
  const partidos = (await vigentes('partidos')).filter(
    (p) => fechasIds.has(p.fecha_id) || (que === 'partido' && p.id === id),
  );
  const impedimento = impedimentoParaQuitar(partidos, await partidosConLegajo());
  if (impedimento) return { ok: false, errores: [impedimento] };

  const anulacion = {
    motivo: `Se quitó ${que === 'partido' ? 'el partido' : `la ${que}`} del fixture`,
    responsable,
  };
  for (const p of partidos) await anular('partidos', p.id, anulacion);
  for (const f of fechas) await anular('fechas', f.id, anulacion);
  if (que === 'rueda') await anular('torneos', id, anulacion);
  return { ok: true };
}

// ---------- Fechas ----------

/** Agrega una fecha a la rueda (si no trae id) o cambia una que ya existe. */
export async function guardarFecha({
  id,
  torneo_id: torneoId,
  numero,
  dia,
}: {
  id?: string;
  torneo_id: string;
  numero: number;
  dia: string | null;
}): Promise<{ ok: true; fecha: Fecha } | ConErrores> {
  const fechas = (await vigentes('fechas')).filter((f) => f.torneo_id === torneoId);
  if (id && !fechas.some((f) => f.id === id)) return noExiste('la fecha');
  const errores = validarFecha({ numero }, fechas.filter((f) => f.id !== id));
  if (errores.length) return { ok: false, errores };
  return {
    ok: true,
    fecha: id
      ? await actualizar('fechas', id, { numero, dia })
      : await crear('fechas', { torneo_id: torneoId, numero, dia, anulacion: null }),
  };
}

// ---------- Partidos ----------

const partidoVacio = (fechaId: string) => ({
  fecha_id: fechaId,
  cancha_id: null as string | null,
  dia: null as string | null,
  hora_inicio: null as string | null,
  goles_local: null as number | null,
  goles_visitante: null as number | null,
  estado: 'sin-programar' as EstadoPartido,
  anulacion: null,
});

/** Agrega un partido a la fecha (si no trae id) o cambia uno que todavía no tiene datos cargados. */
export async function guardarPartido({
  id,
  fecha_id: fechaId,
  local_id: localId,
  visitante_id: visitanteId,
  programacion,
}: {
  id?: string;
  fecha_id: string;
  local_id: string;
  visitante_id: string;
  programacion: { cancha_id: string; dia: string; hora_inicio: string } | null;
}): Promise<{ ok: true; partido: Partido } | ConErrores> {
  const [partidos, canchas, participaciones, equipos] = await Promise.all([
    vigentes('partidos'),
    listar('canchas'),
    listar('equiposTemporada'),
    listar('equipos'),
  ]);
  const actual = partidos.find((p) => p.id === id);
  if (id && !actual) return noExiste('el partido');
  if (actual && (await partidosConDatos([actual])).length) {
    return {
      ok: false,
      errores: [{ codigo: 'con-datos', texto: 'El partido ya se jugó o tiene una planilla cargada: no se puede cambiar.' }],
    };
  }
  const nombreEquipo = (etId: string): string =>
    equipos.find((e) => e.id === participaciones.find((et) => et.id === etId)?.equipo_id)?.nombre ?? 'El equipo';
  const nombreCancha = (canchaId: string): string => canchas.find((c) => c.id === canchaId)?.nombre ?? 'La cancha';
  const errores = [
    ...validarPartido(
      { local_id: localId, visitante_id: visitanteId },
      partidos.filter((p) => p.fecha_id === fechaId && p.id !== id),
      nombreEquipo,
    ),
    ...(programacion ? validarProgramacion({ partido_id: id ?? '', ...programacion }, partidos, nombreCancha) : []),
  ];
  if (errores.length) return { ok: false, errores };

  const { cancha_id: canchaId, dia, hora_inicio: horaInicio, estado } = partidoVacio(fechaId);
  // Cambiar solo los equipos de un partido suspendido no lo reprograma.
  const mismaProgramacion =
    !!actual &&
    (programacion
      ? actual.cancha_id === programacion.cancha_id &&
        actual.dia === programacion.dia &&
        actual.hora_inicio === programacion.hora_inicio
      : true);
  const cambios: Partial<Partido> & { local_id: string; visitante_id: string } = {
    local_id: localId,
    visitante_id: visitanteId,
    ...(programacion
      ? { ...programacion, estado: (mismaProgramacion ? actual.estado : 'programado') as EstadoPartido }
      : {
          cancha_id: canchaId,
          dia,
          hora_inicio: horaInicio,
          estado: (actual?.estado === 'suspendido' && !actual.cancha_id ? 'suspendido' : estado) as EstadoPartido,
        }),
  };
  return {
    ok: true,
    partido: actual
      ? await actualizar('partidos', actual.id, cambios)
      : await crear('partidos', { ...partidoVacio(fechaId), ...cambios }),
  };
}
