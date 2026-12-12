import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularCupos, validarCupo } from "./cupos.js";

const temporada = /** @type {any} */ ({ anio: 2026, parametros: { cupos_primera: 3, cupos_primera_equipo_nuevo: 1, cupos_oriundo: 3, cupos_juvenil: 3 } });
const baja = { fecha: "2026-03-20", motivo: "pase", pase_id: "p" };
const anulacion = { fecha: "2026-03-20", motivo: "Error", responsable: "usr-1" };
/** @returns {any} */
const ins = (cupo, datos = {}) => ({ jugador_id: "jug-1", cupo, baja: null, anulacion: null, ...datos });
const calcular = (inscripcionesEquipo, datos = {}) => calcularCupos({ temporada, inscripcionesEquipo, nacimientoDe: () => "2009-01-01", equipoNuevo: false, ...datos });

test("cuenta las inscripciones de cada cupo; Libre y anuladas no ocupan lugar", () => {
  const cupos = calcular([ins("primera"), ins("primera", { anulacion }), ins(null), ins("juvenil")]);
  assert.deepEqual(cupos, { primera: { usados: 1, tope: 3 }, oriundo: { usados: 0, tope: 3 }, juvenil: { usados: 1, tope: 3 } });
});

test("un equipo nuevo tiene un lugar más de Primera (art. 17)", () => {
  assert.equal(calcular([], { equipoNuevo: true }).primera.tope, 4);
});

test("quien se fue libera el lugar de Primera, pero no el de Oriundo (art. 19)", () => {
  const cupos = calcular([ins("primera", { baja }), ins("oriundo", { baja })]);
  assert.equal(cupos.primera.usados, 0);
  assert.equal(cupos.oriundo.usados, 1);
});

test("los juveniles que cumplen 18 en la temporada no ocupan lugar ni tienen tope (art. 23)", () => {
  const cupos = calcular([ins("juvenil"), ins("juvenil")], { nacimientoDe: () => "2008-12-31" });
  assert.equal(cupos.juvenil.usados, 0);
  const llenos = { ...cupos, juvenil: { usados: 3, tope: 3 } };
  assert.deepEqual(validarCupo({ cupo: "juvenil", cupos: llenos, fecha_nacimiento: "2008-12-31", anio: 2026 }), []);
  assert.equal(validarCupo({ cupo: "juvenil", cupos: llenos, fecha_nacimiento: "2009-01-01", anio: 2026 })[0].codigo, "cupo-completo");
});
