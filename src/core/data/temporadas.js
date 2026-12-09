/** Repositorio de temporadas y torneos (Apertura, Clausura y Liguilla). */

import { actualizar, listar, obtener } from "./almacen.js";

/** @typedef {import('../domain/modelos.js').Temporada} Temporada */
/** @typedef {import('../domain/modelos.js').Torneo} Torneo */

/** @returns {Promise<Temporada[]>} de la más nueva a la más vieja */
export async function listarTemporadas() {
  const temporadas = await listar("temporadas");
  return temporadas.sort((a, b) => b.anio - a.anio);
}

/**
 * La temporada en curso: la que contiene la fecha dada o, si ninguna, la más nueva.
 * @param {string} hoy  `aaaa-mm-dd`
 * @returns {Promise<Temporada>}
 */
export async function temporadaActual(hoy) {
  const temporadas = await listarTemporadas();
  return temporadas.find((t) => t.inicio <= hoy && hoy <= t.fin) ?? temporadas[0];
}

/**
 * @param {string} id
 * @returns {Promise<Temporada | null>}
 */
export function obtenerTemporada(id) {
  return obtener("temporadas", id);
}

/**
 * @param {string} temporadaId
 * @returns {Promise<Torneo[]>} en orden
 */
export async function listarTorneos(temporadaId) {
  const torneos = await listar("torneos");
  return torneos.filter((t) => t.temporadaId === temporadaId).sort((a, b) => a.orden - b.orden);
}

/**
 * Cambia fechas clave o parámetros de una temporada (los gestiona el cuerpo neutral).
 * @param {string} id
 * @param {Partial<Omit<Temporada, 'id'>>} cambios
 * @returns {Promise<Temporada>}
 */
export function actualizarTemporada(id, cambios) {
  return actualizar("temporadas", id, cambios);
}
