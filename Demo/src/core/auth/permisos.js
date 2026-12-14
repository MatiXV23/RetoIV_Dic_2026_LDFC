/**
 * Permisos centralizados. Ninguna pantalla compara strings de rol: todas preguntan `puede(...)`.
 * La matriz de permisos por rol está en docs/02-mvp.md (Roles y permisos).
 */

/** @typedef {import('../domain/modelos.js').Usuario} Usuario */

export const ROL_CUERPO_NEUTRAL = "cuerpo-neutral";
export const ROL_DELEGADO = "delegado";

/**
 * Acciones que puede hacer cualquier usuario con sesión.
 * El delegado ve de los otros equipos solo la información pública (ver `ver:datos-personales`).
 */
const PARA_TODOS = new Set([
  "ver:inicio",
  "ver:fixture",
  "ver:partidos",
  "ver:tabla",
  "ver:sanciones",
  "ver:habilitaciones",
  "ver:jugadores",
  "ver:lista-buena-fe",
  "ver:pases",
  "ver:temporada",
  "ver:documentos",
  "ver:noticias", // Fuera del MVP (PUB-03)
  "reiniciar:demo",
]);

/** Acciones exclusivas del cuerpo neutral. */
const SOLO_CUERPO_NEUTRAL = new Set([
  "ver:equipos",
  "ver:usuarios",
  "ver:movimientos",
  "ver:contabilidad", // Pagos: cobros y pagos de la liga
  "ver:historial-sanciones", // Sanciones de todas las temporadas, por equipo y por jugador
  "gestionar:temporada",
  "gestionar:fixture",
  "gestionar:equipos",
  "gestionar:usuarios",
  "gestionar:sanciones",
  "gestionar:contabilidad",
  "gestionar:pases",
  "cargar:formulario-arbitral",
  "validar:inscripcion",
  "validar:lista-buena-fe",
  "publicar:noticias", // Fuera del MVP (PUB-03)
]);

/**
 * Acciones sobre un equipo: el cuerpo neutral siempre; el delegado, solo sobre el suyo.
 * El recurso tiene que traer `equipo_id` (el Equipo permanente, no el EquipoTemporada).
 */
const SOBRE_SU_EQUIPO = new Set([
  "inscribir:jugador",
  "cargar:planilla",
  "ver:datos-personales", // TODO(C-18): de otros equipos, solo nombre, número y estado
  "ver:deuda", // TODO(C-21): el delegado ve solo la deuda de su equipo
]);

/** Acciones solo de los delegados (el cuerpo neutral ya ve todas las listas). */
const SOLO_DELEGADOS = new Set(["ver:rivales", "ver:cuentas"]); // Cuentas: lo que debe su equipo y la caja de la liga por rubro

/** Acciones solo del delegado de ese equipo. */
const SOLO_DELEGADO_DEL_EQUIPO = new Set([
  "solicitar:pase",
  "presentar:documentacion",
]);

/**
 * @param {Usuario | null} usuario
 * @param {string} accion  por ejemplo `ver:fixture` o `cargar:planilla`
 * @param {{ equipo_id?: string | null }} [recurso]
 * @returns {boolean}
 */
export function puede(usuario, accion, recurso = {}) {
  if (!usuario) return false;
  const esCuerpoNeutral = usuario.rol === ROL_CUERPO_NEUTRAL;
  const esSuEquipo = usuario.rol === ROL_DELEGADO && !!recurso.equipo_id && recurso.equipo_id === usuario.equipo_id;

  if (PARA_TODOS.has(accion)) return true;
  if (SOLO_CUERPO_NEUTRAL.has(accion)) return esCuerpoNeutral;
  if (SOBRE_SU_EQUIPO.has(accion)) return esCuerpoNeutral || esSuEquipo;
  if (SOLO_DELEGADO_DEL_EQUIPO.has(accion)) return esSuEquipo;
  if (SOLO_DELEGADOS.has(accion)) return usuario.rol === ROL_DELEGADO;

  console.warn(`Permiso desconocido: ${accion}`);
  return false;
}

/**
 * Nombre del rol para mostrar.
 * @param {Usuario} usuario
 * @returns {string}
 */
export function nombreRol(usuario) {
  return usuario.rol === ROL_CUERPO_NEUTRAL ? "Cuerpo neutral" : "Delegado";
}

/**
 * Si el usuario es delegado, el equipo que representa. Si no, null.
 * @param {Usuario | null} usuario
 * @returns {string | null}
 */
export function equipoDelUsuario(usuario) {
  return usuario?.rol === ROL_DELEGADO ? usuario.equipo_id : null;
}

/**
 * Separa los usuarios por rol (por ejemplo, para el selector del login).
 * @param {Usuario[]} usuarios
 * @returns {{ cuerpoNeutral: Usuario[], delegados: Usuario[] }}
 */
export function agruparPorRol(usuarios) {
  return {
    cuerpoNeutral: usuarios.filter((u) => u.rol === ROL_CUERPO_NEUTRAL),
    delegados: usuarios.filter((u) => u.rol === ROL_DELEGADO),
  };
}
