/**
 * Tabla de posiciones y goleadores, calculadas a partir de los resultados.
 */

/** @typedef {import('./modelos.js').Partido} Partido */
/** @typedef {import('./modelos.js').EventoPartido} EventoPartido */
/** @typedef {import('./modelos.js').ParametrosTemporada} ParametrosTemporada */

/**
 * @typedef {Object} FilaTabla
 * @property {number} posicion
 * @property {string} equipo_temporada_id
 * @property {number} pj
 * @property {number} pg
 * @property {number} pe
 * @property {number} pp
 * @property {number} gf
 * @property {number} gc
 * @property {number} dif
 * @property {number} pts
 */

/**
 * Calcula la tabla con los partidos jugados.
 * TODO(C-27): puntos por victoria y empate salen de la temporada (suponemos 3 y 1). El desempate
 * supuesto es puntos, diferencia de gol y goles a favor; falta el criterio real del reglamento.
 * @param {string[]} equiposTemporadaIds  todos los equipos, aunque no hayan jugado
 * @param {Partido[]} partidos  se usan solo los jugados
 * @param {Pick<ParametrosTemporada, 'puntos_victoria' | 'puntos_empate'>} parametros
 * @returns {FilaTabla[]}
 */
export function calcularTabla(equiposTemporadaIds, partidos, parametros) {
  /** @type {Map<string, Omit<FilaTabla, 'posicion'>>} */
  const filas = new Map(
    equiposTemporadaIds.map((id) => [id, { equipo_temporada_id: id, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, dif: 0, pts: 0 }]),
  );

  for (const p of partidos) {
    if (p.estado !== "jugado" || p.goles_local === null || p.goles_visitante === null) continue;
    const local = filas.get(p.local_id);
    const visitante = filas.get(p.visitante_id);
    if (!local || !visitante) continue;
    sumar(local, p.goles_local, p.goles_visitante, parametros);
    sumar(visitante, p.goles_visitante, p.goles_local, parametros);
  }

  return [...filas.values()]
    .sort((a, b) => b.pts - a.pts || b.dif - a.dif || b.gf - a.gf || a.equipo_temporada_id.localeCompare(b.equipo_temporada_id))
    .map((fila, i) => ({ posicion: i + 1, ...fila }));
}

/**
 * @param {Omit<FilaTabla, 'posicion'>} fila
 * @param {number} favor
 * @param {number} contra
 * @param {Pick<ParametrosTemporada, 'puntos_victoria' | 'puntos_empate'>} parametros
 */
function sumar(fila, favor, contra, parametros) {
  fila.pj++;
  fila.gf += favor;
  fila.gc += contra;
  fila.dif = fila.gf - fila.gc;
  if (favor > contra) {
    fila.pg++;
    fila.pts += parametros.puntos_victoria;
  } else if (favor === contra) {
    fila.pe++;
    fila.pts += parametros.puntos_empate;
  } else {
    fila.pp++;
  }
}

/**
 * @typedef {Object} FilaGoleador
 * @property {string} jugador_id
 * @property {string} equipo_temporada_id  el último equipo con el que hizo un gol
 * @property {number} goles
 */

/**
 * Goleadores a partir de los eventos de los formularios arbitrales.
 * @param {EventoPartido[]} eventos
 * @returns {FilaGoleador[]} de más a menos goles
 */
export function calcularGoleadores(eventos) {
  /** @type {Map<string, FilaGoleador>} */
  const porJugador = new Map();
  for (const e of eventos) {
    if (e.tipo !== "gol") continue;
    const fila = porJugador.get(e.jugador_id) ?? { jugador_id: e.jugador_id, equipo_temporada_id: e.equipo_temporada_id, goles: 0 };
    fila.goles++;
    fila.equipo_temporada_id = e.equipo_temporada_id;
    porJugador.set(e.jugador_id, fila);
  }
  return [...porJugador.values()].sort((a, b) => b.goles - a.goles || a.jugador_id.localeCompare(b.jugador_id));
}

/**
 * Tarjetas de cada equipo (fair play, TAB-04), a partir de los eventos de los formularios arbitrales.
 * TODO(C-27): el reglamento no define un puntaje de fair play; el orden es provisorio: menos rojas y, después, menos
 * amarillas.
 * @param {string[]} equiposTemporadaIds  los que aparecen aunque no tengan tarjetas
 * @param {EventoPartido[]} eventos
 * @returns {{ equipo_temporada_id: string, amarillas: number, rojas: number }[]}
 */
export function calcularFairPlay(equiposTemporadaIds, eventos) {
  const porEquipo = new Map(equiposTemporadaIds.map((id) => [id, { equipo_temporada_id: id, amarillas: 0, rojas: 0 }]));
  for (const e of eventos) {
    if (e.tipo !== "amarilla" && e.tipo !== "roja") continue;
    const fila = porEquipo.get(e.equipo_temporada_id) ?? { equipo_temporada_id: e.equipo_temporada_id, amarillas: 0, rojas: 0 };
    if (e.tipo === "amarilla") fila.amarillas++;
    else fila.rojas++;
    porEquipo.set(e.equipo_temporada_id, fila);
  }
  return [...porEquipo.values()].sort((a, b) => a.rojas - b.rojas || a.amarillas - b.amarillas || a.equipo_temporada_id.localeCompare(b.equipo_temporada_id));
}
