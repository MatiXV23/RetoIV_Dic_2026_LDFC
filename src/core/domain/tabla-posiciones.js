/**
 * Tabla de posiciones y goleadores, calculadas a partir de los resultados.
 */

/** @typedef {import('./modelos.js').Partido} Partido */
/** @typedef {import('./modelos.js').EventoPartido} EventoPartido */
/** @typedef {import('./modelos.js').ParametrosTemporada} ParametrosTemporada */

/**
 * @typedef {Object} FilaTabla
 * @property {number} posicion
 * @property {string} equipoTemporadaId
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
 * TODO(C-26): puntos por victoria y empate salen de la temporada (suponemos 3 y 1). El desempate
 * supuesto es puntos, diferencia de gol y goles a favor; falta el criterio real del reglamento.
 * @param {string[]} equiposTemporadaIds  todos los equipos, aunque no hayan jugado
 * @param {Partido[]} partidos  se usan solo los jugados
 * @param {Pick<ParametrosTemporada, 'puntosVictoria' | 'puntosEmpate'>} parametros
 * @returns {FilaTabla[]}
 */
export function calcularTabla(equiposTemporadaIds, partidos, parametros) {
  /** @type {Map<string, Omit<FilaTabla, 'posicion'>>} */
  const filas = new Map(
    equiposTemporadaIds.map((id) => [id, { equipoTemporadaId: id, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, dif: 0, pts: 0 }]),
  );

  for (const p of partidos) {
    if (p.estado !== "jugado" || p.golesLocal === null || p.golesVisitante === null) continue;
    const local = filas.get(p.localId);
    const visitante = filas.get(p.visitanteId);
    if (!local || !visitante) continue;
    sumar(local, p.golesLocal, p.golesVisitante, parametros);
    sumar(visitante, p.golesVisitante, p.golesLocal, parametros);
  }

  return [...filas.values()]
    .sort((a, b) => b.pts - a.pts || b.dif - a.dif || b.gf - a.gf || a.equipoTemporadaId.localeCompare(b.equipoTemporadaId))
    .map((fila, i) => ({ posicion: i + 1, ...fila }));
}

/**
 * @param {Omit<FilaTabla, 'posicion'>} fila
 * @param {number} favor
 * @param {number} contra
 * @param {Pick<ParametrosTemporada, 'puntosVictoria' | 'puntosEmpate'>} parametros
 */
function sumar(fila, favor, contra, parametros) {
  fila.pj++;
  fila.gf += favor;
  fila.gc += contra;
  fila.dif = fila.gf - fila.gc;
  if (favor > contra) {
    fila.pg++;
    fila.pts += parametros.puntosVictoria;
  } else if (favor === contra) {
    fila.pe++;
    fila.pts += parametros.puntosEmpate;
  } else {
    fila.pp++;
  }
}

/**
 * @typedef {Object} FilaGoleador
 * @property {string} jugadorId
 * @property {string} equipoTemporadaId  el último equipo con el que hizo un gol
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
    const fila = porJugador.get(e.jugadorId) ?? { jugadorId: e.jugadorId, equipoTemporadaId: e.equipoTemporadaId, goles: 0 };
    fila.goles++;
    fila.equipoTemporadaId = e.equipoTemporadaId;
    porJugador.set(e.jugadorId, fila);
  }
  return [...porJugador.values()].sort((a, b) => b.goles - a.goles || a.jugadorId.localeCompare(b.jugadorId));
}
