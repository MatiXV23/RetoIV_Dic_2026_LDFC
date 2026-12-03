/** Repositorio de sanciones (suspensiones y multas). */

import { actualizar, anular, crear, listar } from "./almacen.js";
import { crearCargo } from "./contabilidad.js";

/** @typedef {import('../domain/modelos.js').Sancion} Sancion */

/**
 * @param {string} temporadaId
 * @returns {Promise<Sancion[]>} de la más nueva a la más vieja
 */
export async function sancionesDeTemporada(temporadaId) {
  const sanciones = await listar("sanciones");
  return sanciones.filter((s) => s.temporadaId === temporadaId).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/**
 * @param {string} jugadorId
 * @returns {Promise<Sancion[]>}
 */
export async function sancionesDeJugador(jugadorId) {
  const sanciones = await listar("sanciones");
  return sanciones.filter((s) => s.jugadorId === jugadorId).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/**
 * Guarda una sanción. Si es una multa, genera también su cargo al equipo.
 * @param {Omit<Sancion, 'id' | 'cargoId'>} borrador
 * @returns {Promise<Sancion>}
 */
export async function crearSancion(borrador) {
  const sancion = await crear("sanciones", { ...borrador, cargoId: null, anulacion: null });
  if (sancion.tipo !== "multa" || sancion.monto <= 0) return sancion;

  const cargo = await crearCargo({
    temporadaId: sancion.temporadaId,
    concepto: sancion.origen === "multa-rojas" ? "Multa por rojas" : "Multa",
    monto: sancion.monto,
    equipoTemporadaId: sancion.equipoTemporadaId,
    inscripcionId: null,
    origen: "multa",
    origenId: sancion.id,
    fecha: sancion.fecha,
  });
  return actualizar("sanciones", sancion.id, { cargoId: cargo.id });
}

/**
 * Amplía (o corrige) las fechas de una suspensión, por ejemplo una roja que el cuerpo neutral agrava.
 * @param {string} id
 * @param {number} fechas
 * @param {string} observaciones
 * @returns {Promise<Sancion>}
 */
export function cambiarFechasSancion(id, fechas, observaciones) {
  return actualizar("sanciones", id, { fechas, observaciones });
}

/**
 * Anula una sanción (nada se borra). Si es una multa, anula también su cargo.
 * @param {string} id
 * @param {{ motivo: string, responsable: string }} anulacion
 */
export async function anularSancion(id, anulacion) {
  const sancion = await anular("sanciones", id, anulacion);
  if (sancion.cargoId) await anular("cargos", sancion.cargoId, anulacion);
  return sancion;
}
