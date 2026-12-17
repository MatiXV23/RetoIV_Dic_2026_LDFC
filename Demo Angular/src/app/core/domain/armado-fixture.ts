/**
 * Reglas para armar el fixture a mano: ruedas, fechas y partidos.
 * La cantidad de ruedas y de fechas se decide cada año, así que nada de eso está fijo (C-01).
 * Los cruces los sortea el cuerpo neutral fuera del sistema; acá solo se cargan.
 */

import { sumarDias } from './fixture';
import type { Fecha, Motivo, Partido, Torneo } from './modelos';

const DIAS_ENTRE_FECHAS = 7;

export interface FechaSugerida {
  numero: number;
  dia: string | null;
}

/**
 * @param otras las demás ruedas de la temporada
 */
export function validarRueda({ nombre }: { nombre: string }, otras: readonly Pick<Torneo, 'nombre'>[]): Motivo[] {
  if (!nombre.trim()) {
    return [{ codigo: 'sin-nombre', texto: 'Escribí el nombre de la rueda, por ejemplo Apertura.' }];
  }
  if (otras.some((t) => t.nombre.toLowerCase() === nombre.trim().toLowerCase())) {
    return [{ codigo: 'repetida', texto: `Ya hay una rueda que se llama "${nombre.trim()}". Usá otro nombre.` }];
  }
  return [];
}

/**
 * @param otras las demás fechas de la rueda
 */
export function validarFecha({ numero }: { numero: number }, otras: readonly Pick<Fecha, 'numero'>[]): Motivo[] {
  if (!Number.isInteger(numero) || numero < 1) {
    return [{ codigo: 'numero', texto: 'Escribí el número de la fecha, por ejemplo 1.' }];
  }
  if (otras.some((f) => f.numero === numero)) {
    return [{ codigo: 'repetida', texto: `La rueda ya tiene una fecha ${numero}. Usá otro número.` }];
  }
  return [];
}

/**
 * Dos equipos distintos, y cada uno juega una sola vez por fecha.
 * @param otros los demás partidos de la fecha
 * @param nombre para el texto del error
 */
export function validarPartido(
  { local_id: localId, visitante_id: visitanteId }: { local_id: string; visitante_id: string },
  otros: readonly Pick<Partido, 'local_id' | 'visitante_id'>[],
  nombre: (equipoTemporadaId: string) => string,
): Motivo[] {
  if (!localId || !visitanteId) {
    return [{ codigo: 'sin-equipos', texto: 'Elegí el local y el visitante.' }];
  }
  if (localId === visitanteId) {
    return [{ codigo: 'mismo-equipo', texto: 'El local y el visitante tienen que ser equipos distintos.' }];
  }
  return [localId, visitanteId]
    .filter((id) => otros.some((p) => p.local_id === id || p.visitante_id === id))
    .map((id) => ({ codigo: 'ya-juega', texto: `${nombre(id)} ya tiene un partido en esta fecha.` }));
}

/**
 * ¿Se pueden quitar estos partidos (o la fecha o la rueda que los contiene)? Los que ya tienen datos cargados
 * no: de ellos salen la tabla, las sanciones y el historial de los jugadores.
 * @param conLegajo ids de partidos con planilla o formulario cargado
 * @returns null si se pueden quitar
 */
export function impedimentoParaQuitar(
  partidos: readonly Pick<Partido, 'id' | 'estado'>[],
  conLegajo: ReadonlySet<string>,
): Motivo | null {
  const cantidad = partidos.filter((p) => p.estado === 'jugado' || conLegajo.has(p.id)).length;
  if (!cantidad) return null;
  if (partidos.length === 1) {
    return { codigo: 'con-datos', texto: 'El partido ya se jugó o tiene una planilla cargada.' };
  }
  return {
    codigo: 'con-datos',
    texto: `Tiene ${cantidad === 1 ? '1 partido jugado o con planilla cargada' : `${cantidad} partidos jugados o con planilla cargada`}.`,
  };
}

/**
 * Lo que se sugiere al agregar una fecha: el número siguiente y, si la última tiene día, una semana después.
 * @param fechas las de la rueda
 */
export function fechaSugerida(fechas: readonly Pick<Fecha, 'numero' | 'dia'>[]): FechaSugerida {
  const ultima = [...fechas].sort((a, b) => b.numero - a.numero)[0];
  return {
    numero: (ultima?.numero ?? 0) + 1,
    dia: ultima?.dia ? sumarDias(ultima.dia, DIAS_ENTRE_FECHAS) : null,
  };
}
