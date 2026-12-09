/**
 * Seed: partidos de la Liguilla, sin programar.
 * TODO(C-01): falta el formato oficial. Suponemos el de la planilla de control 2026: los 6 primeros del Clausura,
 * todos contra todos, en 5 fechas de 3 partidos. Acá se toma la tabla del Clausura con las fechas ya jugadas en el
 * seed; no se recalcula si después se cargan más resultados.
 */

import { calcularTabla } from "../../domain/tabla-posiciones.js";
import { pad } from "./azar.js";
import { equiposTemporada } from "./equipos-temporada.js";
import { fechas } from "./fechas.js";
import { partidos } from "./partidos.js";
import "./simulacion.js"; // completa los goles de `partidos`
import { temporadas } from "./temporadas.js";

/** Cruces `[local, visitante]` de cada fecha, por puesto en el Clausura. Son los de la planilla de la liga. */
const CRUCES = [
  [[1, 6], [2, 5], [3, 4]],
  [[5, 1], [6, 4], [3, 2]],
  [[1, 4], [5, 3], [2, 6]],
  [[3, 1], [4, 2], [5, 6]],
  [[1, 2], [6, 3], [4, 5]],
];

const fechasClausura = new Set(fechas.filter((f) => f.torneoId === "tor-2026-r2").map((f) => f.id));
const tablaClausura = calcularTabla(
  equiposTemporada.map((et) => et.id),
  partidos.filter((p) => fechasClausura.has(p.fechaId)),
  temporadas[0].parametros,
);
const equipoEnPuesto = (/** @type {number} */ puesto) => tablaClausura[puesto - 1].equipoTemporadaId;

/** @type {import('../../domain/modelos.js').Partido[]} */
export const partidosLiguilla = fechas
  .filter((f) => f.torneoId === "tor-2026-lg")
  .flatMap((fecha) =>
    CRUCES[fecha.numero - 1].map(([local, visitante], i) => ({
      id: `par-lg-${pad(fecha.numero, 2)}-${pad(i + 1, 2)}`,
      fechaId: fecha.id,
      localId: equipoEnPuesto(local),
      visitanteId: equipoEnPuesto(visitante),
      canchaId: null,
      dia: null,
      horaInicio: null,
      horaFin: null,
      golesLocal: null,
      golesVisitante: null,
      estado: "sin-programar",
    })),
  );
