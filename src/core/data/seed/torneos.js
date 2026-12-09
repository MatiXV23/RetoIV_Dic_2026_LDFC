/** Seed: torneos de cada temporada. TODO(C-01): Apertura y Clausura son las dos ruedas. */

/** @type {import('../../domain/modelos.js').Torneo[]} */
export const torneos = [
  { id: "tor-2026-r1", temporadaId: "tem-2026", tipo: "rueda1", nombre: "Apertura", orden: 1 },
  { id: "tor-2026-r2", temporadaId: "tem-2026", tipo: "rueda2", nombre: "Clausura", orden: 2 },
  { id: "tor-2026-lg", temporadaId: "tem-2026", tipo: "liguilla", nombre: "Liguilla", orden: 3 },
];
