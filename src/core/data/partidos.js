/** Repositorio de fechas, partidos y su legajo (planillas de jugadores y formulario arbitral). */

import { listar, obtener } from "./almacen.js";

/** @typedef {import('../domain/modelos.js').Fecha} Fecha */
/** @typedef {import('../domain/modelos.js').Partido} Partido */
/** @typedef {import('../domain/modelos.js').PlanillaPartido} PlanillaPartido */
/** @typedef {import('../domain/modelos.js').FormularioArbitral} FormularioArbitral */

/**
 * Las fechas y los partidos que se quitaron del fixture (anulados) no aparecen.
 * @param {string[]} torneoIds
 * @returns {Promise<Fecha[]>}
 */
export async function listarFechas(torneoIds) {
  const fechas = await listar("fechas");
  return fechas.filter((f) => torneoIds.includes(f.torneoId) && !f.anulacion);
}

/**
 * Partidos de una o varias fechas.
 * @param {string[]} fechaIds
 * @returns {Promise<Partido[]>}
 */
export async function partidosDeFechas(fechaIds) {
  const partidos = await listar("partidos");
  return partidos.filter((p) => fechaIds.includes(p.fechaId) && !p.anulacion);
}

/**
 * @param {string} id
 * @returns {Promise<Partido | null>}
 */
export async function obtenerPartido(id) {
  const partido = await obtener("partidos", id);
  return partido?.anulacion ? null : partido;
}

/**
 * Planillas de jugadores de un partido (una por equipo).
 * @param {string} partidoId
 * @returns {Promise<PlanillaPartido[]>}
 */
export async function planillasDePartido(partidoId) {
  const planillas = await listar("planillas");
  return planillas.filter((p) => p.partidoId === partidoId);
}

/**
 * @param {string} partidoId
 * @returns {Promise<FormularioArbitral | null>}
 */
export async function formularioDePartido(partidoId) {
  const formularios = await listar("formularios");
  return formularios.find((f) => f.partidoId === partidoId) ?? null;
}
