import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularFairPlay, calcularGoleadores, calcularTabla } from "./tabla-posiciones.js";

const parametros = { puntos_victoria: 3, puntos_empate: 1 };

/** @returns {import('./modelos.js').Partido} */
function partido(localId, visitanteId, golesLocal, golesVisitante, estado = "jugado") {
  return {
    id: `${localId}-${visitanteId}`,
    fecha_id: "f",
    local_id: localId,
    visitante_id: visitanteId,
    cancha_id: null,
    dia: "2026-05-02",
    hora_inicio: null,
    goles_local: golesLocal,
    goles_visitante: golesVisitante,
    estado,
  };
}

test("suma puntos, goles y diferencia", () => {
  const tabla = calcularTabla(
    ["a", "b", "c"],
    [partido("a", "b", 2, 0), partido("b", "c", 1, 1), partido("c", "a", 3, 1)],
    parametros,
  );
  const a = tabla.find((f) => f.equipo_temporada_id === "a");
  assert.deepEqual(
    { pj: a?.pj, pg: a?.pg, pe: a?.pe, pp: a?.pp, gf: a?.gf, gc: a?.gc, dif: a?.dif, pts: a?.pts },
    { pj: 2, pg: 1, pe: 0, pp: 1, gf: 3, gc: 3, dif: 0, pts: 3 },
  );
});

test("ordena por puntos, después diferencia y goles a favor", () => {
  const tabla = calcularTabla(
    ["a", "b", "c", "d"],
    [partido("a", "b", 4, 0), partido("c", "d", 1, 0)],
    parametros,
  );
  assert.deepEqual(tabla.map((f) => f.equipo_temporada_id), ["a", "c", "d", "b"]);
  assert.deepEqual(tabla.map((f) => f.posicion), [1, 2, 3, 4]);
});

test("ignora los partidos no jugados e incluye a los equipos sin partidos", () => {
  const tabla = calcularTabla(["a", "b", "c"], [partido("a", "b", null, null, "programado"), partido("a", "b", 2, 2, "suspendido")], parametros);
  assert.equal(tabla.length, 3);
  assert.ok(tabla.every((f) => f.pj === 0 && f.pts === 0));
});

test("los puntos salen de los parámetros de la temporada", () => {
  const tabla = calcularTabla(["a", "b"], [partido("a", "b", 1, 0)], { puntos_victoria: 2, puntos_empate: 1 });
  assert.equal(tabla[0].pts, 2);
});

test("goleadores ordenados por goles", () => {
  const gol = (jugadorId) => ({ tipo: "gol", jugador_id: jugadorId, inscripcion_id: "i", equipo_temporada_id: "et", minuto: null });
  const goleadores = calcularGoleadores([gol("j1"), gol("j2"), gol("j2"), { ...gol("j1"), tipo: "amarilla" }]);
  assert.deepEqual(goleadores.map((g) => [g.jugador_id, g.goles]), [["j2", 2], ["j1", 1]]);
});

test("fair play: cuenta amarillas y rojas por equipo, con menos rojas primero", () => {
  const ev = (tipo, et) => ({ tipo, equipo_temporada_id: et, jugador_id: "j", inscripcion_id: "i", minuto: null });
  const filas = calcularFairPlay(["a", "b", "c"], [ev("amarilla", "a"), ev("amarilla", "a"), ev("roja", "b"), ev("gol", "c"), ev("amarilla", "c")]);
  assert.deepEqual(filas, [
    { equipo_temporada_id: "c", amarillas: 1, rojas: 0 },
    { equipo_temporada_id: "a", amarillas: 2, rojas: 0 },
    { equipo_temporada_id: "b", amarillas: 0, rojas: 1 },
  ]);
});
