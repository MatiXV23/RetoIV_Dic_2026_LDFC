/** Seed: participación de cada equipo en la temporada, con la posición sorteada (C-02). */

import { crearAzar, pad } from "./azar.js";
import { equipos } from "./equipos.js";

const { mezclar } = crearAzar(2026);
const posiciones = mezclar(equipos.map((_, i) => i + 1));

/** @type {import('../../domain/modelos.js').EquipoTemporada[]} */
export const equiposTemporada = equipos.map((e, i) => ({
  id: `et-2026-${pad(i + 1, 2)}`,
  equipoId: e.id,
  temporadaId: "tem-2026",
  posicion: posiciones[i],
  confirmado: true,
  estado: "activo",
}));
