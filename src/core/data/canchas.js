/** Repositorio de canchas. */

import { actualizar, crear, listar } from "./almacen.js";

/** @returns {Promise<import('../domain/modelos.js').Cancha[]>} */
export function listarCanchas() {
  return listar("canchas");
}

/**
 * @param {string} nombre
 * @returns {Promise<import('../domain/modelos.js').Cancha>}
 */
export function crearCancha(nombre) {
  return crear("canchas", { nombre: nombre.trim() });
}

/**
 * @param {string} id
 * @param {string} nombre
 * @returns {Promise<import('../domain/modelos.js').Cancha>}
 */
export function renombrarCancha(id, nombre) {
  return actualizar("canchas", id, { nombre: nombre.trim() });
}
