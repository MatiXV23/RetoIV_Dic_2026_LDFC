/**
 * Deuda = cargos − movimientos (ingresos) que los cancelan.
 * Todo se calcula para una fecha dada, para poder responder "¿debía algo ese día?".
 *
 * Un cargo puede estar en pesos, UM o UR, y su saldo se lleva en esa unidad. Cada pago guarda cuánto
 * descontó del cargo (`monto_cancelado`), convertido con la cotización del día del pago. TODO(C-14)
 */

import { redondearPesos, valorUnidad } from "./cotizaciones.js";

/** @typedef {import('./modelos.js').Cargo} Cargo */
/** @typedef {import('./modelos.js').Movimiento} Movimiento */
/** @typedef {import('./modelos.js').Cotizacion} Cotizacion */
/** @typedef {import('./modelos.js').Unidad} Unidad */

/** Por debajo de esto, un saldo en UM o UR se considera cero (evita restos de redondeo). */
const MINIMO = 1e-6;

/**
 * Cuánto descontó un movimiento de su cargo, en la unidad del cargo.
 * @param {Movimiento} movimiento
 * @returns {number}
 */
export function montoCancelado(movimiento) {
  return movimiento.monto_cancelado ?? movimiento.monto;
}

/**
 * Lo que queda por pagar de un cargo en una fecha, en la unidad del cargo.
 * Un cargo anulado, o que todavía no existía en esa fecha, no deja saldo.
 * @param {Cargo} cargo
 * @param {Movimiento[]} movimientos  pueden venir todos; se usan los ingresos que cancelan este cargo
 * @param {string} fecha  `aaaa-mm-dd`
 * @returns {number}
 */
export function saldoCargo(cargo, movimientos, fecha) {
  if (cargo.anulacion || cargo.fecha > fecha) return 0;
  const pagado = movimientos
    .filter((m) => m.cargo_id === cargo.id && m.tipo === "ingreso" && !m.anulacion && m.fecha <= fecha)
    .reduce((total, m) => total + montoCancelado(m), 0);
  const saldo = cargo.monto - pagado;
  return saldo > MINIMO ? saldo : 0;
}

/**
 * Saldo de hoy en adelante: el que guarda el cargo en `monto_restante`.
 * @param {Cargo} cargo
 * @param {Movimiento[]} movimientos
 * @returns {number}
 */
export function montoRestante(cargo, movimientos) {
  return saldoCargo({ ...cargo, anulacion: null, fecha: "0000-01-01" }, movimientos, "9999-12-31");
}

/**
 * Lo que hace el "trigger" al registrar un pago: con la cotización del día del pago, calcula cuánto
 * descuenta del cargo. Si el pago cubre el saldo en pesos, lo cancela entero.
 * @param {Cargo} cargo
 * @param {number} montoPesos  lo que se pagó
 * @param {number} saldo  lo que quedaba del cargo, en su unidad
 * @param {Cotizacion[]} cotizaciones
 * @param {string} fecha  del pago
 * @returns {{ cotizacion: number | null, monto_cancelado: number } | null} null si no hay cotización ese día
 */
export function aplicarPago(cargo, montoPesos, saldo, cotizaciones, fecha) {
  const unidad = cargo.unidad ?? "UYU";
  if (unidad === "UYU") return { cotizacion: null, monto_cancelado: Math.min(montoPesos, saldo) };
  const valor = valorUnidad(cotizaciones, unidad, fecha);
  if (valor === null) return null;
  const cubre = montoPesos >= redondearPesos(saldo * valor);
  return { cotizacion: valor, monto_cancelado: cubre ? saldo : montoPesos / valor };
}

/**
 * Saldo de un cargo pasado a pesos con la cotización de una fecha.
 * @param {Cargo} cargo
 * @param {number} saldo  en la unidad del cargo
 * @param {Cotizacion[]} cotizaciones
 * @param {string} fecha
 * @returns {number} 0 si no hay cotización
 */
export function saldoEnPesos(cargo, saldo, cotizaciones, fecha) {
  return redondearPesos(saldo * (valorUnidad(cotizaciones, cargo.unidad ?? "UYU", fecha) ?? 0));
}

/**
 * Cargos con saldo pendiente en una fecha.
 * @param {Cargo[]} cargos
 * @param {Movimiento[]} movimientos
 * @param {string} fecha
 * @returns {{ cargo: Cargo, saldo: number }[]} saldo en la unidad de cada cargo
 */
export function cargosPendientes(cargos, movimientos, fecha) {
  return cargos
    .map((cargo) => ({ cargo, saldo: saldoCargo(cargo, movimientos, fecha) }))
    .filter((c) => c.saldo > 0);
}

/**
 * Total adeudado en una fecha, en pesos, con las cotizaciones de esa fecha.
 * @param {Cargo[]} cargos
 * @param {Movimiento[]} movimientos
 * @param {string} fecha
 * @param {Cotizacion[]} cotizaciones
 * @returns {number}
 */
export function deudaTotal(cargos, movimientos, fecha, cotizaciones) {
  return redondearPesos(
    cargosPendientes(cargos, movimientos, fecha).reduce((total, c) => total + saldoEnPesos(c.cargo, c.saldo, cotizaciones, fecha), 0),
  );
}
