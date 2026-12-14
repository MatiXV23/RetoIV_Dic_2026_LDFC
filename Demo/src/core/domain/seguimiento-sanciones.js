/**
 * Seguimiento de una suspensión fecha a fecha: qué partidos del equipo cuentan como fecha cumplida,
 * cuáles no cuentan y cuáles le quedan por cumplir.
 *
 * TODO(C-12): se descuenta una fecha por cada partido JUGADO por el equipo después del partido que
 * originó la sanción. Una fecha libre o un partido suspendido no cuentan.
 */

import { fechasPendientes } from "./sanciones.js";

/** @typedef {import('./modelos.js').Sancion} Sancion */
/** @typedef {import('./modelos.js').Partido} Partido */

/**
 * @typedef {Object} SeguimientoSuspension
 * @property {Partido[]} cumplidos  partidos jugados que ya contaron como fecha cumplida (en orden)
 * @property {Partido[]} noCuentan  partidos suspendidos en el período, que no descuentan fecha
 * @property {Partido[]} proximos  próximos partidos con día, hasta completar las fechas pendientes
 * @property {number} pendientes  fechas que le quedan en `fecha`
 * @property {number} sinDia  fechas pendientes que todavía no tienen un partido con día
 */

/** @param {Partido} a @param {Partido} b */
function porDia(a, b) {
  return (a.dia ?? "").localeCompare(b.dia ?? "") || a.id.localeCompare(b.id);
}

/**
 * @param {Sancion} sancion  una suspensión
 * @param {Partido[]} partidosEquipo  partidos del equipo de la sanción
 * @param {string} fecha  `aaaa-mm-dd` para la que se calcula (por ejemplo, hoy)
 * @returns {SeguimientoSuspension}
 */
export function seguimientoSuspension(sancion, partidosEquipo, fecha) {
  const posteriores = partidosEquipo.filter((p) => p.dia !== null && p.dia > sancion.fecha).sort(porDia);
  const antesDeLaFecha = posteriores.filter((p) => /** @type {string} */ (p.dia) < fecha);

  const cumplidos = antesDeLaFecha.filter((p) => p.estado === "jugado").slice(0, sancion.fechas);
  const ultimoCumplido = cumplidos.length === sancion.fechas ? cumplidos[cumplidos.length - 1] : null;
  const noCuentan = antesDeLaFecha.filter(
    (p) => p.estado === "suspendido" && (!ultimoCumplido || /** @type {string} */ (p.dia) < /** @type {string} */ (ultimoCumplido.dia)),
  );

  const pendientes = sancion.anulacion ? 0 : sancion.fecha >= fecha ? sancion.fechas : fechasPendientes(sancion, partidosEquipo, fecha);
  const proximos = posteriores
    .filter((p) => /** @type {string} */ (p.dia) >= fecha && p.estado !== "jugado" && p.estado !== "suspendido")
    .slice(0, pendientes);

  return { cumplidos, noCuentan, proximos, pendientes, sinDia: pendientes - proximos.length };
}
