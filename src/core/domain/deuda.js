/**
 * Deuda = cargos − movimientos (ingresos) que los cancelan.
 * Todo se calcula para una fecha dada, para poder responder "¿debía algo ese día?".
 */

/** @typedef {import('./modelos.js').Cargo} Cargo */
/** @typedef {import('./modelos.js').Movimiento} Movimiento */
/** @typedef {import('./modelos.js').ParametrosTemporada} ParametrosTemporada */

/**
 * Lo que queda por pagar de un cargo en una fecha.
 * Un cargo anulado, o que todavía no existía en esa fecha, no deja saldo.
 * @param {Cargo} cargo
 * @param {Movimiento[]} movimientos  pueden venir todos; se usan los ingresos que cancelan este cargo
 * @param {string} fecha  `aaaa-mm-dd`
 * @returns {number}
 */
export function saldoCargo(cargo, movimientos, fecha) {
  if (cargo.anulacion || cargo.fecha > fecha) return 0;
  const pagado = movimientos
    .filter((m) => m.cargoId === cargo.id && m.tipo === "ingreso" && !m.anulacion && m.fecha <= fecha)
    .reduce((total, m) => total + m.monto, 0);
  return Math.max(0, cargo.monto - pagado);
}

/**
 * Cargos con saldo pendiente en una fecha.
 * @param {Cargo[]} cargos
 * @param {Movimiento[]} movimientos
 * @param {string} fecha
 * @returns {{ cargo: Cargo, saldo: number }[]}
 */
export function cargosPendientes(cargos, movimientos, fecha) {
  return cargos
    .map((cargo) => ({ cargo, saldo: saldoCargo(cargo, movimientos, fecha) }))
    .filter((c) => c.saldo > 0);
}

/**
 * Total adeudado en una fecha.
 * @param {Cargo[]} cargos
 * @param {Movimiento[]} movimientos
 * @param {string} fecha
 * @returns {number}
 */
export function deudaTotal(cargos, movimientos, fecha) {
  return cargosPendientes(cargos, movimientos, fecha).reduce((total, c) => total + c.saldo, 0);
}

/**
 * Convierte UM a pesos con el valor de la temporada.
 * @param {number} cantidad
 * @param {ParametrosTemporada} parametros
 * @returns {number}
 */
export function umAPesos(cantidad, parametros) {
  return cantidad * parametros.valorUm;
}

/**
 * Convierte UR a pesos con el valor de la temporada.
 * @param {number} cantidad
 * @param {ParametrosTemporada} parametros
 * @returns {number}
 */
export function urAPesos(cantidad, parametros) {
  return cantidad * parametros.valorUr;
}
