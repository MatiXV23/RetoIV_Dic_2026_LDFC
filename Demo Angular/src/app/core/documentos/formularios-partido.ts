/**
 * Los tres formularios de un partido en un solo PDF, listo para imprimir: el formulario arbitral, la planilla de
 * jugadores del locatario y la del visitante, en ese orden.
 */

import { hojaFormularioArbitral } from './formulario-arbitral';
import { armarPdf } from './pdf';
import { hojasPlanillaJugadores, type JugadorPlanilla } from './planilla-jugadores';

export type { JugadorPlanilla } from './planilla-jugadores';

/**
 * @param num_fecha número de la fecha (entero)
 * @param rueda por ejemplo "Clausura" o "Liguilla"
 * @returns el archivo PDF
 */
export function generarFormulariosPartido(
  num_fecha: number,
  rueda: string,
  nombre_local: string,
  jugadores_local: readonly JugadorPlanilla[],
  nombre_visitante: string,
  jugadores_visitante: readonly JugadorPlanilla[],
): Uint8Array {
  return armarPdf(
    [
      hojaFormularioArbitral(num_fecha, rueda, nombre_local, nombre_visitante),
      ...hojasPlanillaJugadores(num_fecha, nombre_local, true, jugadores_local),
      ...hojasPlanillaJugadores(num_fecha, nombre_visitante, false, jugadores_visitante),
    ],
    `Formularios del partido - ${nombre_local} vs ${nombre_visitante} - Fecha ${num_fecha}`,
  );
}
