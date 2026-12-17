/**
 * Reglas de sanciones: cumplimiento fecha a fecha, estado y sanciones automáticas
 * (por roja, por acumulación de amarillas y multa al equipo por expulsados acumulados).
 * Fuente: estatuto de la LSFC, capítulo VI (art. 70 a 72). Los números salen de los parámetros de la temporada.
 */

import type {
  EstadoSancion,
  EventoPartido,
  Motivo,
  ParametrosTemporada,
  Partido,
  PersonaSancionada,
  Sancion,
  Temporada,
  TipoEvento,
} from './modelos';

/**
 * Motivos frecuentes en los fallos del Tribunal de Penas (planilla de control 2026). Son sugerencias para
 * los formularios: se puede escribir otro.
 */
export const MOTIVOS_FRECUENTES: readonly string[] = Object.freeze([
  'Doble amonestación',
  'Agresión',
  'Agresión a un juez',
  'Juego brusco grave',
  'Conducta violenta',
  'Insultos al árbitro',
  'Insultos a un rival',
  'Protestar un fallo arbitral',
  'Juego desleal',
  'Evitar una ocasión de gol',
]);

/** Integrantes del cuerpo técnico y delegados que se pueden suspender (estatuto, art. 71). */
export const ROLES_SANCIONABLES: Readonly<Record<PersonaSancionada['rol'], string>> = Object.freeze({
  tecnico: 'Director técnico',
  ayudante: 'Ayudante técnico',
  delegado: 'Delegado',
});

export interface ContextoEstadoSancion {
  partidosEquipo?: readonly Partido[];
  fecha: string;
  saldoMulta?: number;
}

export interface UmbralesSancion {
  amarillas: number;
  rojasMulta: number;
}

export interface DatosSancionesAutomaticas {
  temporada: Temporada;
  /** El partido del formulario (tiene que tener `dia`). */
  partido: Partido;
  /** Eventos del formulario nuevo, en orden. */
  eventos: readonly EventoPartido[];
  /** Eventos ANTERIORES de la misma competencia, en orden cronológico. */
  eventosPrevios: readonly EventoPartido[];
  /** El partido es de la Liguilla. */
  esLiguilla?: boolean;
}

export type BorradorSancion = Omit<Sancion, 'id' | 'cargo_id'>;

export interface ResumenAmarillasJugador {
  jugador_id: string;
  inscripcion_id: string;
  equipo_temporada_id: string;
  activas: number;
  total: number;
  enCapilla: boolean;
}

export type ParametrosAvisosSancion = Pick<ParametrosTemporada, 'amarillas_por_fecha'> & {
  roja_reinicia_amarillas?: boolean;
};

export interface DatosAvisosSancion {
  jugador_id: string;
  /** Sanciones del jugador. */
  sanciones: readonly Sancion[];
  partidosEquipo: readonly Partido[];
  /** Eventos del acumulado en orden cronológico (se filtran por jugador). */
  eventosTemporada: readonly EventoPartido[];
  parametros: ParametrosAvisosSancion;
}

/**
 * Fechas de suspensión ya cumplidas antes de una fecha.
 * TODO(C-12): se descuenta una fecha por cada partido JUGADO por el equipo después del partido que
 * originó la sanción y antes de la fecha consultada. Una fecha libre o un partido suspendido no cuentan.
 * @param partidosEquipo partidos del equipo para el que se calcula
 * @param fecha `aaaa-mm-dd`
 */
export function fechasCumplidas(sancion: Sancion, partidosEquipo: readonly Partido[], fecha: string): number {
  const jugados = partidosEquipo.filter(
    (p) => p.estado === 'jugado' && p.dia !== null && p.dia > sancion.fecha && p.dia < fecha,
  ).length;
  return Math.min(jugados, sancion.fechas);
}

/**
 * Fechas de suspensión que le quedan para jugar en `fecha`.
 * Una sanción anulada, una multa o una sanción posterior a la fecha no suspenden.
 */
export function fechasPendientes(sancion: Sancion, partidosEquipo: readonly Partido[], fecha: string): number {
  if (sancion.anulacion || sancion.tipo !== 'suspension' || sancion.fecha >= fecha) return 0;
  return sancion.fechas - fechasCumplidas(sancion, partidosEquipo, fecha);
}

/**
 * Estado de una sanción en una fecha.
 * - Suspensión: vigente mientras le queden fechas.
 * - Multa: vigente mientras su cargo tenga saldo (`saldoMulta`, calculado con deuda.ts).
 */
export function estadoSancion(
  sancion: Sancion,
  { partidosEquipo = [], fecha, saldoMulta = 0 }: ContextoEstadoSancion,
): EstadoSancion {
  if (sancion.anulacion) return 'anulada';
  if (sancion.tipo === 'multa') return saldoMulta > 0 ? 'vigente' : 'cumplida';
  if (sancion.fecha >= fecha) return 'vigente';
  return fechasPendientes(sancion, partidosEquipo, fecha) > 0 ? 'vigente' : 'cumplida';
}

function contar(
  eventos: readonly EventoPartido[],
  tipo: TipoEvento,
  filtro: (e: EventoPartido) => boolean,
): number {
  return eventos.filter((e) => e.tipo === tipo && filtro(e)).length;
}

/**
 * Múltiplos de `cada` que se cruzan al pasar de `antes` a `despues`: (antes, despues].
 * Por ejemplo, de 4 a 6 con cada 5 → [1] (se cruzó la 5.ª).
 * @returns índices de cada cruce (1 = el primero de la temporada)
 */
function crucesDeUmbral(antes: number, despues: number, cada: number): number[] {
  if (cada <= 0) return [];
  const cruces: number[] = [];
  for (let k = Math.floor(antes / cada) + 1; k * cada <= despues; k++) cruces.push(k);
  return cruces;
}

/**
 * Amarillas que cuentan para la acumulación de un jugador: si `rojaReinicia`, solo las posteriores a su
 * última roja (estatuto, art. 70 b). Los eventos tienen que venir en orden cronológico.
 * @param eventos de una misma competencia (acumulado o Liguilla)
 */
export function amarillasActivas(
  eventos: readonly EventoPartido[],
  jugadorId: string,
  rojaReinicia: boolean,
): number {
  let cuenta = 0;
  for (const e of eventos) {
    if (e.jugador_id !== jugadorId) continue;
    if (e.tipo === 'amarilla') cuenta++;
    if (e.tipo === 'roja' && rojaReinicia) cuenta = 0;
  }
  return cuenta;
}

/**
 * Umbrales de la competencia: la Liguilla cuenta amarillas y expulsados aparte (estatuto, art. 70 c y e).
 */
export function umbralesDeSancion(p: ParametrosTemporada, esLiguilla: boolean): UmbralesSancion {
  return {
    amarillas: esLiguilla ? p.amarillas_por_fecha_liguilla : p.amarillas_por_fecha,
    rojasMulta: esLiguilla ? p.rojas_por_multa_liguilla : p.rojas_por_multa,
  };
}

/**
 * Sanciones que genera automáticamente un formulario arbitral, según el estatuto (art. 70 y 71).
 * Devuelve borradores sin `id` ni `cargo_id`: los completa la capa de datos al guardarlos.
 *
 * - Cada roja: suspensión automática de `fechas_por_roja` fechas, que empieza a cumplirse enseguida.
 *   El Tribunal de Penas fija después la pena definitiva (se registra como fallo).
 * - Amarillas: cada `amarillas_por_fecha` (en la Liguilla, `amarillas_por_fecha_liguilla`), 1 fecha.
 *   Si `roja_reinicia_amarillas`, una roja vuelve la cuenta a cero.
 * - Cada `rojas_por_multa` expulsados del equipo (en la Liguilla, `rojas_por_multa_liguilla`, contando de cero):
 *   multa de `um_multa_rojas` UM, que se duplica en cada reincidencia (2, 4, 8 UM…).
 */
export function sancionesAutomaticas({
  temporada,
  partido,
  eventos,
  eventosPrevios,
  esLiguilla = false,
}: DatosSancionesAutomaticas): BorradorSancion[] {
  const p = temporada.parametros;
  const umbral = umbralesDeSancion(p, esLiguilla);
  const competencia = esLiguilla ? 'la Liguilla' : 'el campeonato';
  const resultado: BorradorSancion[] = [];
  const base = {
    temporada_id: temporada.id,
    partido_id: partido.id,
    fecha: partido.dia as string,
    observaciones: '',
    anulacion: null,
  };

  // Rojas: una suspensión automática por cada roja.
  for (const e of eventos.filter((ev) => ev.tipo === 'roja')) {
    resultado.push({
      ...base,
      tipo: 'suspension',
      origen: 'roja',
      jugador_id: e.jugador_id,
      inscripcion_id: e.inscripcion_id,
      equipo_temporada_id: e.equipo_temporada_id,
      fechas: p.fechas_por_roja,
      monto: 0,
      observaciones: 'Pena automática hasta el fallo del Tribunal de Penas.',
    });
  }

  // Amarillas: por jugador, se recorre la temporada en orden y se cuentan los umbrales que cruza este partido.
  const conAmarilla = new Map<string, EventoPartido>();
  for (const e of eventos.filter((ev) => ev.tipo === 'amarilla')) conAmarilla.set(e.jugador_id, e);
  for (const [jugadorId, e] of conAmarilla) {
    let cuenta = amarillasActivas(eventosPrevios, jugadorId, p.roja_reinicia_amarillas);
    for (const ev of eventos) {
      if (ev.jugador_id !== jugadorId) continue;
      if (ev.tipo === 'roja' && p.roja_reinicia_amarillas) cuenta = 0;
      if (ev.tipo !== 'amarilla') continue;
      cuenta++;
      if (umbral.amarillas > 0 && cuenta % umbral.amarillas === 0) {
        resultado.push({
          ...base,
          tipo: 'suspension',
          origen: 'acumulacion',
          jugador_id: jugadorId,
          inscripcion_id: e.inscripcion_id,
          equipo_temporada_id: e.equipo_temporada_id,
          fechas: 1,
          monto: 0,
          observaciones: `Acumuló ${cuenta} amarillas en ${competencia}.`,
        });
      }
    }
  }

  // Multa al equipo por expulsados acumulados en la competencia.
  const equipos = new Set(eventos.filter((ev) => ev.tipo === 'roja').map((ev) => ev.equipo_temporada_id));
  for (const equipoTemporadaId of equipos) {
    const antes = contar(eventosPrevios, 'roja', (ev) => ev.equipo_temporada_id === equipoTemporadaId);
    const despues = antes + contar(eventos, 'roja', (ev) => ev.equipo_temporada_id === equipoTemporadaId);
    for (const k of crucesDeUmbral(antes, despues, umbral.rojasMulta)) {
      const um = p.um_multa_rojas * 2 ** (k - 1);
      resultado.push({
        ...base,
        tipo: 'multa',
        origen: 'multa-rojas',
        jugador_id: null,
        inscripcion_id: null,
        equipo_temporada_id: equipoTemporadaId,
        fechas: 0,
        monto: um,
        unidad: 'UM',
        observaciones: `${k * umbral.rojasMulta} expulsados del equipo en ${competencia}: multa de ${um} UM.`,
      });
    }
  }

  return resultado;
}

/**
 * Valida las sanciones de un formulario arbitral después de que el cuerpo neutral las revisó: una suspensión
 * se cumple en 1 fecha o más (entero) y una multa tiene un monto mayor que 0.
 */
export function validarSancionesRevisadas(
  sanciones: readonly Pick<Sancion, 'tipo' | 'fechas' | 'monto'>[],
): Motivo[] {
  const errores: Motivo[] = [];
  if (sanciones.some((s) => s.tipo === 'suspension' && !(Number.isInteger(s.fechas) && s.fechas >= 1))) {
    errores.push({
      codigo: 'fechas',
      texto: 'Cada suspensión se cumple en 1 fecha o más. Revisá las fechas.',
    });
  }
  if (sanciones.some((s) => s.tipo === 'multa' && !(Number.isFinite(s.monto) && s.monto > 0))) {
    errores.push({ codigo: 'monto', texto: 'Cada multa necesita un monto mayor que 0. Revisá los montos.' });
  }
  return errores;
}

/**
 * Equipos que quedan observados por el Tribunal de Penas por tener muchos expulsados en un mismo partido
 * (estatuto, art. 70 f). Si reinciden, el estatuto prevé la pérdida de 3 puntos: eso lo resuelve el Tribunal.
 * TODO(C-11): el formulario solo registra rojas de jugadores; el estatuto cuenta también al cuerpo técnico y al delegado.
 * @param eventos de un partido
 * @returns ids de EquipoTemporada
 */
export function equiposObservados(
  eventos: readonly EventoPartido[],
  parametros: Pick<ParametrosTemporada, 'expulsados_para_observacion'>,
): string[] {
  const rojas = new Map<string, number>();
  for (const e of eventos) {
    if (e.tipo === 'roja') {
      rojas.set(e.equipo_temporada_id, (rojas.get(e.equipo_temporada_id) ?? 0) + 1);
    }
  }
  return [...rojas]
    .filter(([, n]) => parametros.expulsados_para_observacion > 0 && n >= parametros.expulsados_para_observacion)
    .map(([id]) => id);
}

/**
 * Resumen de amarillas por jugador para el control de acumulación (como la hoja "Amarillas RESUMEN" de la liga).
 * @param eventos de una misma competencia, en orden cronológico
 */
export function resumenAmarillas(
  eventos: readonly EventoPartido[],
  parametros: ParametrosTemporada,
  esLiguilla = false,
): ResumenAmarillasJugador[] {
  const { amarillas: umbral } = umbralesDeSancion(parametros, esLiguilla);
  const ultimo = new Map<string, EventoPartido>();
  const total = new Map<string, number>();
  for (const e of eventos) {
    if (e.tipo !== 'amarilla') continue;
    ultimo.set(e.jugador_id, e);
    total.set(e.jugador_id, (total.get(e.jugador_id) ?? 0) + 1);
  }
  return [...ultimo].map(([jugadorId, e]) => {
    const activas = amarillasActivas(eventos, jugadorId, parametros.roja_reinicia_amarillas);
    return {
      jugador_id: jugadorId,
      inscripcion_id: e.inscripcion_id,
      equipo_temporada_id: e.equipo_temporada_id,
      activas,
      total: total.get(jugadorId) ?? 0,
      enCapilla: umbral > 0 && activas % umbral === umbral - 1,
    };
  });
}

/**
 * Avisos útiles de sanciones para un jugador en una fecha (no inhabilitan):
 * - "Cumple su última fecha de sanción en este partido".
 * - "Una amarilla más y suspende" (con las amarillas que cuentan: las posteriores a su última roja).
 */
export function avisosDeSancion(
  { jugador_id: jugadorId, sanciones, partidosEquipo, eventosTemporada, parametros }: DatosAvisosSancion,
  fecha: string,
): Motivo[] {
  const avisos: Motivo[] = [];
  const pendientes = sanciones.reduce((max, s) => Math.max(max, fechasPendientes(s, partidosEquipo, fecha)), 0);
  if (pendientes === 1) {
    avisos.push({ codigo: 'ultima-fecha-sancion', texto: 'Cumple su última fecha de sanción en este partido.' });
  }

  // TODO(C-01): en la Liguilla el umbral es otro; los avisos usan el del acumulado.
  const amarillas = amarillasActivas(eventosTemporada, jugadorId, Boolean(parametros.roja_reinicia_amarillas));
  const umbral = parametros.amarillas_por_fecha;
  if (umbral > 0 && amarillas % umbral === umbral - 1) {
    avisos.push({ codigo: 'amarilla-mas', texto: `Tiene ${amarillas} amarillas: una más y suspende.` });
  }
  return avisos;
}
