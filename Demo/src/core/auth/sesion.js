/**
 * Sesión SIMULADA: en la demo se elige un usuario de una lista, sin contraseña.
 * Cuando haya backend, esto se reemplaza por autenticación real.
 */

import { obtenerUsuario } from "../data/usuarios.js";

const CLAVE = "lsfc-demo:sesion";

/** @type {import('../domain/modelos.js').Usuario | null} */
let actual = null;

/**
 * Recupera la sesión guardada, si hay.
 * @returns {Promise<import('../domain/modelos.js').Usuario | null>}
 */
export async function restaurarSesion() {
  const id = localStorage.getItem(CLAVE);
  actual = id ? await obtenerUsuario(id) : null;
  if (!actual) localStorage.removeItem(CLAVE);
  return actual;
}

/**
 * @param {string} usuarioId
 * @returns {Promise<import('../domain/modelos.js').Usuario | null>}
 */
export async function iniciarSesion(usuarioId) {
  actual = await obtenerUsuario(usuarioId);
  if (actual) localStorage.setItem(CLAVE, usuarioId);
  return actual;
}

export function cerrarSesion() {
  actual = null;
  localStorage.removeItem(CLAVE);
}

/** @returns {import('../domain/modelos.js').Usuario | null} */
export function usuarioActual() {
  return actual;
}
