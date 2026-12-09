/**
 * Repositorio de temporadas y sus ruedas (Apertura, Clausura, Liguilla o las que se definan cada año).
 * También guarda qué temporada se está viendo: por defecto, la actual.
 */

import { validarTemporadaNueva } from "../domain/parametros-temporada.js";
import { actualizar, crear, listar, obtener } from "./almacen.js";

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

/** La temporada elegida para ver. Vive en memoria: al recargar la página vuelve a la actual. */
let enVistaId = /** @type {string | null} */ (null);

/** @param {string | null} id  null para volver a la actual */
export function verTemporada(id) {
  enVistaId = id;
}

/**
 * La temporada que se está viendo en Fixture, Listas, Tabla, Equipos y Temporada.
 * Las anteriores a la actual son solo para consultar.
 * @param {string} hoy  `aaaa-mm-dd`
 * @returns {Promise<{ temporada: Temporada, esActual: boolean, soloConsulta: boolean }>}
 */
export async function temporadaEnVista(hoy) {
  const actual = await temporadaActual(hoy);
  const temporada = (await listarTemporadas()).find((t) => t.id === enVistaId) ?? actual;
  return { temporada, esActual: temporada.id === actual.id, soloConsulta: temporada.anio < actual.anio };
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
  return torneos.filter((t) => t.temporadaId === temporadaId && !t.anulacion).sort((a, b) => a.orden - b.orden);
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

/**
 * Crea una temporada sin ruedas, con los parámetros de otra. Los equipos empiezan sin posición sorteada y sin confirmar.
 * @param {Omit<Temporada, 'id' | 'nombre' | 'parametros'>} datos
 * @param {Temporada} base  de dónde se copian los parámetros y los equipos
 * @param {{ conEquipos: boolean }} opciones
 * @returns {Promise<{ ok: true, temporada: Temporada } | { ok: false, errores: import('../domain/modelos.js').Motivo[] }>}
 */
export async function crearTemporada(datos, base, { conEquipos }) {
  const errores = validarTemporadaNueva(datos, await listarTemporadas());
  if (errores.length) return { ok: false, errores };
  const temporada = await crear("temporadas", { ...datos, nombre: `Temporada ${datos.anio}`, parametros: base.parametros });
  if (conEquipos) {
    const equipos = (await listar("equiposTemporada")).filter((et) => et.temporadaId === base.id && !et.baja);
    for (const { equipoId, estado } of equipos) {
      await crear("equiposTemporada", { equipoId, temporadaId: temporada.id, posicion: null, confirmado: false, estado, baja: null });
    }
  }
  return { ok: true, temporada };
}
