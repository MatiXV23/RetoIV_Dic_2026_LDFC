/** Seed: ruedas de la temporada 2026. Se pueden cambiar desde Temporada (C-01). */

import type { Torneo } from '../../domain/modelos';

export const torneos: Torneo[] = [
  { id: 'tor-2026-r1', temporada_id: 'tem-2026', tipo: 'rueda', nombre: 'Apertura', orden: 1 },
  { id: 'tor-2026-r2', temporada_id: 'tem-2026', tipo: 'rueda', nombre: 'Clausura', orden: 2 },
  { id: 'tor-2026-lg', temporada_id: 'tem-2026', tipo: 'liguilla', nombre: 'Liguilla', orden: 3 },
];
