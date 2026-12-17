/**
 * Seed: fechas (jornadas) de cada torneo, con el día previsto.
 * Los saltos de semana simulan feriados y suspensiones por lluvia.
 */

import type { Fecha } from '../../domain/modelos';
import { pad } from './azar';

const DIAS_RUEDA_1: string[] = [
  '2026-04-11', '2026-04-18', '2026-04-25', '2026-05-02', '2026-05-09', '2026-05-23',
  '2026-06-06', '2026-06-13', '2026-06-27', '2026-07-11', '2026-07-25',
];

const DIAS_RUEDA_2: string[] = [
  '2026-08-08', '2026-08-22', '2026-08-29', '2026-09-12', '2026-09-26', '2026-10-10',
  '2026-10-24', '2026-11-07', '2026-11-21', '2026-12-05', '2026-12-12',
];

/** TODO(C-01): días supuestos. La primera coincide con `inicio_liguilla` de la temporada. */
const DIAS_LIGUILLA: string[] = ['2026-12-19', '2026-12-20', '2026-12-26', '2026-12-27', '2026-12-30'];

export const fechas: Fecha[] = [
  ...DIAS_RUEDA_1.map((dia, i) => ({ id: `fec-r1-${pad(i + 1, 2)}`, torneo_id: 'tor-2026-r1', numero: i + 1, dia })),
  ...DIAS_RUEDA_2.map((dia, i) => ({ id: `fec-r2-${pad(i + 1, 2)}`, torneo_id: 'tor-2026-r2', numero: i + 1, dia })),
  ...DIAS_LIGUILLA.map((dia, i) => ({ id: `fec-lg-${pad(i + 1, 2)}`, torneo_id: 'tor-2026-lg', numero: i + 1, dia })),
];

/** Fechas ya jugadas en los datos de la demo: toda la rueda 1 y la rueda 2 hasta la 9. */
export const ULTIMA_FECHA_JUGADA = 'fec-r2-09';
/** La próxima fecha, con cancha y horario ya programados. */
export const FECHA_PROGRAMADA = 'fec-r2-10';
