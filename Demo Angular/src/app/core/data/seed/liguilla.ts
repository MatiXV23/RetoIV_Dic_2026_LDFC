/**
 * Seed: partidos de la Liguilla, sin programar.
 * TODO(C-01): falta el formato oficial. Suponemos el de la planilla de control 2026: los 6 primeros del Clausura,
 * todos contra todos, en 5 fechas de 3 partidos. Acá se toma la tabla del Clausura con las fechas ya jugadas en el
 * seed; no se recalcula si después se cargan más resultados.
 */

import type { Partido } from '../../domain/modelos';
import { calcularTabla } from '../../domain/tabla-posiciones';
import { pad } from './azar';
import { equiposTemporada } from './equipos-temporada';
import { fechas } from './fechas';
import { partidos } from './partidos';
import './simulacion'; // completa los goles de `partidos`
import { temporadas } from './temporadas';

/** Cruces `[local, visitante]` de cada fecha, por puesto en el Clausura. Son los de la planilla de la liga. */
const CRUCES: readonly (readonly [number, number][])[] = [
  [[1, 6], [2, 5], [3, 4]],
  [[5, 1], [6, 4], [3, 2]],
  [[1, 4], [5, 3], [2, 6]],
  [[3, 1], [4, 2], [5, 6]],
  [[1, 2], [6, 3], [4, 5]],
];

const fechasClausura = new Set(fechas.filter((f) => f.torneo_id === 'tor-2026-r2').map((f) => f.id));
const tablaClausura = calcularTabla(
  equiposTemporada.map((et) => et.id),
  partidos.filter((p) => fechasClausura.has(p.fecha_id)),
  temporadas[0].parametros,
);
const equipoEnPuesto = (puesto: number): string => tablaClausura[puesto - 1].equipo_temporada_id;

export const partidosLiguilla: Partido[] = fechas
  .filter((f) => f.torneo_id === 'tor-2026-lg')
  .flatMap((fecha) =>
    CRUCES[fecha.numero - 1].map(([local, visitante], i): Partido => ({
      id: `par-lg-${pad(fecha.numero, 2)}-${pad(i + 1, 2)}`,
      fecha_id: fecha.id,
      local_id: equipoEnPuesto(local),
      visitante_id: equipoEnPuesto(visitante),
      cancha_id: null,
      dia: null,
      hora_inicio: null,
      goles_local: null,
      goles_visitante: null,
      estado: 'sin-programar',
    })),
  );
