/**
 * Arma todas las colecciones de la demo a partir de los datos ficticios.
 * Un archivo por entidad, con IDs estables (siempre se generan iguales).
 */

import type { Colecciones } from '../almacen';
import { canchas } from './canchas';
import { cotizaciones } from './cotizaciones';
import { equiposTemporada } from './equipos-temporada';
import { equipos } from './equipos';
import { fechas } from './fechas';
import { inscripciones } from './inscripciones';
import { jugadores } from './jugadores';
import { partidosLiguilla } from './liguilla';
import { partidos } from './partidos';
import { pases } from './pases';
import { cargos, formularios, movimientos, planillas, sanciones } from './simulacion';
import { equiposTemporada2025, fechas2025, partidos2025, temporada2025, torneos2025 } from './temporada-2025';
import { temporadas } from './temporadas';
import { torneos } from './torneos';
import { usuarios } from './usuarios';

/** Devuelve una copia nueva de todos los datos del seed. */
export function generarSeed(): Colecciones {
  return structuredClone({
    temporadas: [...temporadas, temporada2025],
    torneos: [...torneos, ...torneos2025],
    fechas: [...fechas, ...fechas2025],
    canchas,
    equipos,
    equiposTemporada: [...equiposTemporada, ...equiposTemporada2025],
    usuarios,
    jugadores,
    inscripciones,
    pases,
    partidos: [...partidos, ...partidosLiguilla, ...partidos2025],
    planillas,
    formularios,
    sanciones,
    cargos,
    movimientos,
    cotizaciones,
    noticias: [],
  });
}
