/** Repositorio de usuarios. */

import { actualizar, crear, listar, obtener } from "./almacen.js";

/** @typedef {import('../domain/modelos.js').Usuario} Usuario */

/** @returns {Promise<Usuario[]>} */
export function listarUsuarios() {
  return listar("usuarios");
}

/**
 * @param {string} id
 * @returns {Promise<Usuario | null>}
 */
export function obtenerUsuario(id) {
  return obtener("usuarios", id);
}

/**
 * Crea un usuario. Los usuarios los crea la liga (cuerpo neutral).
 * @param {Omit<Usuario, 'id'>} datos
 * @returns {Promise<Usuario>}
 */
export function crearUsuario(datos) {
  return crear("usuarios", datos);
}

/**
 * @param {string} id
 * @param {Partial<Omit<Usuario, 'id'>>} cambios
 * @returns {Promise<Usuario>}
 */
export function actualizarUsuario(id, cambios) {
  return actualizar("usuarios", id, cambios);
}
