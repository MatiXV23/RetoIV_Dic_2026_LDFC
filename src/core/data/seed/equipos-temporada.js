/** Seed: participación de cada equipo en la temporada. */

import { pad } from "./azar.js";
import { equipos } from "./equipos.js";

/** @type {import('../../domain/modelos.js').EquipoTemporada[]} */
export const equiposTemporada = equipos.map((e, i) => ({
  id: `et-2026-${pad(i + 1, 2)}`,
  equipo_id: e.id,
  temporada_id: "tem-2026",
  confirmado: true,
  estado: "activo",
}));
