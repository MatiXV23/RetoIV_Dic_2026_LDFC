/** Seed: participación de cada equipo en la temporada. */

import type { EquipoTemporada } from '../../domain/modelos';
import { pad } from './azar';
import { equipos } from './equipos';

export const equiposTemporada: EquipoTemporada[] = equipos.map((e, i) => ({
  id: `et-2026-${pad(i + 1, 2)}`,
  equipo_id: e.id,
  temporada_id: 'tem-2026',
  confirmado: true,
  estado: 'activo',
}));
