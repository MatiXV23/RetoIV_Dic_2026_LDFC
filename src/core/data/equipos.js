/** Repositorio de equipos (datos permanentes) y de su participación en cada temporada. */

import { validarEquipo } from "../domain/equipos.js";
import { actualizar, crear, listar, obtener } from "./almacen.js";

/** @typedef {import('../domain/modelos.js').Equipo} Equipo */
/** @typedef {import('../domain/modelos.js').EquipoTemporada} EquipoTemporada */
/** @typedef {import('../domain/modelos.js').Motivo} Motivo */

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
 * Los equipos que participan en una temporada, incluidos los que se dieron de baja (`baja`): hacen falta para
 * mostrar lo que ya jugaron.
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
 * Crea un equipo (si no trae id) o cambia sus datos permanentes.
 * @param {{ id?: string, nombre: string, iniciales: string }} datos
 * @returns {Promise<{ ok: true, equipo: Equipo } | { ok: false, errores: Motivo[] }>}
 */
export async function guardarEquipo({ id, nombre, iniciales }) {
  const errores = validarEquipo({ nombre, iniciales }, (await listar("equipos")).filter((e) => e.id !== id));
  if (errores.length) return { ok: false, errores };
  const datos = { nombre: nombre.trim(), iniciales: iniciales.trim().toUpperCase() };
  return { ok: true, equipo: id ? await actualizar("equipos", id, datos) : await crear("equipos", { ...datos, escudo: null }) };
}

/**
 * Suma un equipo a una temporada.
 * @param {string} equipoId
 * @param {string} temporadaId
 * @param {import('../domain/modelos.js').EstadoEquipoTemporada} estado
 * @returns {Promise<EquipoTemporada>}
 */
export async function sumarEquipoATemporada(equipoId, temporadaId, estado) {
  const existente = (await listar("equiposTemporada")).find((et) => et.equipoId === equipoId && et.temporadaId === temporadaId);
  return existente ?? crear("equiposTemporada", { equipoId, temporadaId, posicion: null, confirmado: false, estado, baja: null });
}

/**
 * Da de baja a un equipo en una temporada. Nada se borra: quedan sus partidos, su lista, sus sanciones y su deuda.
 * TODO(C-28): falta saber qué pasa con los partidos que le quedan; se quitan o se cambian a mano en Temporada.
 * @param {string} id  EquipoTemporada
 * @param {{ motivo: string, responsable: string }} baja
 * @returns {Promise<EquipoTemporada>}
 */
export function darDeBajaEquipo(id, baja) {
  return actualizar("equiposTemporada", id, { baja: { ...baja, fecha: new Date().toISOString() } });
}

/**
 * Vuelve a sumar a un equipo que estaba de baja. La baja queda en su historial.
 * @param {string} id  EquipoTemporada
 * @returns {Promise<EquipoTemporada | null>}
 */
export async function reincorporarEquipo(id) {
  const et = await obtener("equiposTemporada", id);
  if (!et?.baja) return et;
  return actualizar("equiposTemporada", id, { baja: null, bajasAnteriores: [...(et.bajasAnteriores ?? []), et.baja] });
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
