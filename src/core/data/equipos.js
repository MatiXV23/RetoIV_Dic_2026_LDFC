/** Repositorio de equipos (datos permanentes) y de su participación en cada temporada. */

import { actualizar, listar, obtener } from "./almacen.js";

/** @typedef {import('../domain/modelos.js').Equipo} Equipo */
/** @typedef {import('../domain/modelos.js').EquipoTemporada} EquipoTemporada */

/**
 * Un equipo en una temporada, con sus datos permanentes.
 * @typedef {EquipoTemporada & { equipo: Equipo }} EquipoEnTemporada
 */

/** @returns {Promise<Equipo[]>} por nombre */
export async function listarEquipos() {
  const equipos = await listar("equipos");
  return equipos.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/**
 * @param {string} id
 * @returns {Promise<Equipo | null>}
 */
export function obtenerEquipo(id) {
  return obtener("equipos", id);
}

/**
 * Los equipos que participan en una temporada.
 * @param {string} temporadaId
 * @returns {Promise<EquipoEnTemporada[]>} por nombre
 */
export async function equiposDeTemporada(temporadaId) {
  const [participaciones, equipos] = await Promise.all([listar("equiposTemporada"), listar("equipos")]);
  const porId = new Map(equipos.map((e) => [e.id, e]));
  return participaciones
    .filter((et) => et.temporadaId === temporadaId)
    .map((et) => ({ ...et, equipo: porId.get(et.equipoId) }))
    .sort((a, b) => a.equipo.nombre.localeCompare(b.equipo.nombre, "es"));
}

/**
 * Cambia los datos permanentes de un equipo (nombre, iniciales, escudo).
 * @param {string} id
 * @param {Partial<Omit<Equipo, 'id'>>} cambios
 * @returns {Promise<Equipo>}
 */
export function actualizarEquipo(id, cambios) {
  return actualizar("equipos", id, cambios);
}

/**
 * Cambia la participación de un equipo en una temporada (posición sorteada, estado, confirmación).
 * @param {string} id
 * @param {Partial<Omit<EquipoTemporada, 'id'>>} cambios
 * @returns {Promise<EquipoTemporada>}
 */
export function actualizarEquipoTemporada(id, cambios) {
  return actualizar("equiposTemporada", id, cambios);
}
