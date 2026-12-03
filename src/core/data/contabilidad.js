/** Repositorio de contabilidad: cargos (lo que se debe) y movimientos (ingresos y egresos). */

import { validarMovimiento } from "../domain/contabilidad.js";
import { anular, crear, listar, obtener } from "./almacen.js";

/** @typedef {import('../domain/modelos.js').Cargo} Cargo */
/** @typedef {import('../domain/modelos.js').Movimiento} Movimiento */

/**
 * @param {string} temporadaId
 * @returns {Promise<Cargo[]>}
 */
export async function cargosDeTemporada(temporadaId) {
  const cargos = await listar("cargos");
  return cargos.filter((c) => c.temporadaId === temporadaId);
}

/**
 * @param {string} equipoTemporadaId
 * @returns {Promise<Cargo[]>} del equipo y de sus jugadores
 */
export async function cargosDeEquipo(equipoTemporadaId) {
  const cargos = await listar("cargos");
  return cargos.filter((c) => c.equipoTemporadaId === equipoTemporadaId);
}

/** @returns {Promise<Movimiento[]>} del más nuevo al más viejo */
export async function listarMovimientos() {
  const movimientos = await listar("movimientos");
  return movimientos.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/**
 * Crea un cargo (lo que alguien debe).
 * @param {Omit<Cargo, 'id' | 'anulacion'>} cargo
 * @returns {Promise<Cargo>}
 */
export function crearCargo(cargo) {
  return crear("cargos", { ...cargo, anulacion: null });
}

/**
 * Registra un movimiento del tesorero (ingreso o egreso). Si cancela un cargo, lleva su `cargoId`.
 * @param {Omit<Movimiento, 'id' | 'anulacion'>} movimiento
 * @returns {Promise<Movimiento>}
 */
export async function registrarMovimiento(movimiento) {
  const errores = validarMovimiento(movimiento, {
    cargo: movimiento.cargoId ? await obtener("cargos", movimiento.cargoId) : null,
    movimientos: await listarMovimientos(),
  });
  if (errores.length) throw new Error(errores.map((e) => e.texto).join(" "));
  return crear("movimientos", { ...movimiento, anulacion: null });
}

/**
 * Anula un movimiento (nada se borra). Si cancelaba un cargo, el cargo vuelve a tener saldo.
 * @param {string} id
 * @param {{ motivo: string, responsable: string }} anulacion
 * @returns {Promise<Movimiento>}
 */
export function anularMovimiento(id, anulacion) {
  return anular("movimientos", id, anulacion);
}

/**
 * Anula un cargo (nada se borra): deja de contar como deuda.
 * @param {string} id
 * @param {{ motivo: string, responsable: string }} anulacion
 * @returns {Promise<Cargo>}
 */
export function anularCargo(id, anulacion) {
  return anular("cargos", id, anulacion);
}
