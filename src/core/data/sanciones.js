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
  return sanciones.filter((s) => s.temporada_id === temporadaId).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/**
 * @param {string} jugadorId
 * @returns {Promise<Sancion[]>}
 */
export async function sancionesDeJugador(jugadorId) {
  const sanciones = await listar("sanciones");
  return sanciones.filter((s) => s.jugador_id === jugadorId).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/**
 * Guarda una sanción. Si es una multa, genera también su cargo al equipo.
 * @param {Omit<Sancion, 'id' | 'cargo_id'>} borrador
 * @returns {Promise<Sancion>}
 */
export async function crearSancion(borrador) {
  const sancion = await crear("sanciones", { ...borrador, cargo_id: null, anulacion: null });
  if (sancion.tipo !== "multa" || sancion.monto <= 0) return sancion;

  const cargo = await crearCargo({
    temporada_id: sancion.temporada_id,
    concepto: sancion.origen === "multa-rojas" ? "Multa por expulsados" : sancion.motivo ? `Multa: ${sancion.motivo}` : "Multa",
    unidad: sancion.unidad ?? "UYU",
    monto: sancion.monto,
    equipo_temporada_id: sancion.equipo_temporada_id,
    inscripcion_id: null,
    origen: "multa",
    origen_id: sancion.id,
    fecha: sancion.fecha,
  });
  return actualizar("sanciones", sancion.id, { cargo_id: cargo.id });
}

/**
 * Registra el fallo del Tribunal de Penas sobre una suspensión: la pena definitiva en fechas, el artículo
 * y el motivo. La pena automática de la roja se reemplaza por la del fallo (estatuto, art. 46, 47 y 71).
 * @param {string} id
 * @param {{ fechas: number, articulo: string | null, motivo: string | null, fallo_el: string, observaciones: string }} fallo
 * @returns {Promise<Sancion>}
 */
export function registrarFallo(id, { fechas, articulo, motivo, fallo_el: falloEl, observaciones }) {
  return actualizar("sanciones", id, { fechas, articulo, motivo, fallo_el: falloEl, observaciones });
}

/**
 * Anula una sanción (nada se borra). Si es una multa, anula también su cargo.
 * @param {string} id
 * @param {{ motivo: string, responsable: string }} anulacion
 */
export async function anularSancion(id, anulacion) {
  const sancion = await anular("sanciones", id, anulacion);
  if (sancion.cargo_id) await anular("cargos", sancion.cargo_id, anulacion);
  return sancion;
}
