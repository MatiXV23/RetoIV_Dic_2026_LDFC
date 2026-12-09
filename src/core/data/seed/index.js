/**
 * Arma todas las colecciones de la demo a partir de los datos ficticios.
 * Un archivo por entidad, con IDs estables (siempre se generan iguales).
 */

import { canchas } from "./canchas.js";
import { equiposTemporada } from "./equipos-temporada.js";
import { equipos } from "./equipos.js";
import { fechas } from "./fechas.js";
import { inscripciones } from "./inscripciones.js";
import { jugadores } from "./jugadores.js";
import { partidosLiguilla } from "./liguilla.js";
import { partidos } from "./partidos.js";
import { pases } from "./pases.js";
import { cargos, formularios, movimientos, planillas, sanciones } from "./simulacion.js";
import { temporadas } from "./temporadas.js";
import { torneos } from "./torneos.js";
import { usuarios } from "./usuarios.js";

/** @returns {Record<string, any[]>} copia nueva de todos los datos */
export function generarSeed() {
  return structuredClone({
    temporadas,
    torneos,
    fechas,
    canchas,
    equipos,
    equiposTemporada,
    usuarios,
    jugadores,
    inscripciones,
    pases,
    partidos: [...partidos, ...partidosLiguilla],
    planillas,
    formularios,
    sanciones,
    cargos,
    movimientos,
  });
}
