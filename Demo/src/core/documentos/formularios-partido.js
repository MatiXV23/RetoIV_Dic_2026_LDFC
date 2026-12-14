/**
 * Los tres formularios de un partido en un solo PDF, listo para imprimir: el formulario arbitral, la planilla de
 * jugadores del locatario y la del visitante, en ese orden.
 */

import { hojaFormularioArbitral } from "./formulario-arbitral.js";
import { armarPdf } from "./pdf.js";
import { hojasPlanillaJugadores } from "./planilla-jugadores.js";

/** @typedef {import('./planilla-jugadores.js').JugadorPlanilla} JugadorPlanilla */

/**
 * @param {number} num_fecha  número de la fecha (entero)
 * @param {string} rueda  por ejemplo "Clausura" o "Liguilla"
 * @param {string} nombre_local
 * @param {JugadorPlanilla[]} jugadores_local
 * @param {string} nombre_visitante
 * @param {JugadorPlanilla[]} jugadores_visitante
 * @returns {Uint8Array} el archivo PDF
 */
export function generarFormulariosPartido(num_fecha, rueda, nombre_local, jugadores_local, nombre_visitante, jugadores_visitante) {
  return armarPdf(
    [
      hojaFormularioArbitral(num_fecha, rueda, nombre_local, nombre_visitante),
      ...hojasPlanillaJugadores(num_fecha, nombre_local, true, jugadores_local),
      ...hojasPlanillaJugadores(num_fecha, nombre_visitante, false, jugadores_visitante),
    ],
    `Formularios del partido - ${nombre_local} vs ${nombre_visitante} - Fecha ${num_fecha}`,
  );
}
