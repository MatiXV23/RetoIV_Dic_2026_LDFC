import { test } from "node:test";
import assert from "node:assert/strict";
import { inscripcionActiva, siguienteNumero, validarInscripcion } from "./inscripcion.js";

const temporada = /** @type {any} */ ({
  id: "tem-2026",
  anio: 2026,
  inicio_liguilla: "2026-12-19",
  parametros: { pena_externa_minima: 10 },
});

/** @returns {any} */
function inscripcion(datos = {}) {
  return { id: "ins-1", jugador_id: "jug-1", equipo_temporada_id: "et-1", numero_lbf: 4, fecha: "2026-03-20", baja: null, anulacion: null, ...datos };
}

const cupos = { primera: { usados: 2, tope: 3 }, oriundo: { usados: 3, tope: 3 }, juvenil: { usados: 3, tope: 3 } };
const base = { temporada, cupos, fecha: "2026-05-01", cedula: "1.234.567-2", jugador_id: null, penaOfiPartidos: 0, inscripcionesTemporada: [] };
const codigos = (errores) => errores.map((e) => e.codigo);

test("un jugador nuevo con cédula válida se puede inscribir", () => {
  assert.deepEqual(validarInscripcion(base), []);
});

test("rechaza una cédula con el dígito verificador mal", () => {
  assert.deepEqual(codigos(validarInscripcion({ ...base, cedula: "1.234.567-8" })), ["cedula-invalida"]);
});

test("no se puede inscribir después del inicio de la Liguilla", () => {
  assert.deepEqual(codigos(validarInscripcion({ ...base, fecha: "2026-12-20" })), ["fuera-de-plazo"]);
  assert.deepEqual(validarInscripcion({ ...base, fecha: "2026-12-19" }), []);
});

test("bloquea una pena externa de 10 partidos o más (art. 34)", () => {
  assert.deepEqual(validarInscripcion({ ...base, penaOfiPartidos: 9 }), []);
  assert.deepEqual(codigos(validarInscripcion({ ...base, penaOfiPartidos: 10 })), ["pena-ofi"]);
});

test("no se puede inscribir dos veces en la misma temporada", () => {
  const datos = { ...base, jugador_id: "jug-1", inscripcionesTemporada: [inscripcion()] };
  assert.deepEqual(codigos(validarInscripcion(datos)), ["ya-inscripto"]);
});

test("después de la baja por pase, la inscripción vieja ya no cuenta", () => {
  const vieja = inscripcion({ baja: { fecha: "2026-04-15", motivo: "pase", pase_id: "p" } });
  assert.equal(inscripcionActiva([vieja], "jug-1", "2026-04-10")?.id, "ins-1");
  assert.equal(inscripcionActiva([vieja], "jug-1", "2026-05-01"), null);
});

test("el número sigue al más alto de la lista", () => {
  assert.equal(siguienteNumero([inscripcion({ numero_lbf: 4 }), inscripcion({ numero_lbf: 12 })]), 13);
  assert.equal(siguienteNumero([]), 1);
});

test("para Juvenil hace falta la fecha de nacimiento; para los demás, no", () => {
  assert.deepEqual(validarInscripcion({ ...base, cupo: null, fecha_nacimiento: null }), []);
  assert.deepEqual(validarInscripcion({ ...base, cupo: "primera", fecha_nacimiento: null }), []);
  assert.deepEqual(codigos(validarInscripcion({ ...base, cupo: "juvenil", fecha_nacimiento: null })), ["nacimiento-juvenil"]);
  assert.deepEqual(validarInscripcion({ ...base, cupo: "juvenil", fecha_nacimiento: "2008-05-01" }), []);
});

test("no se puede inscribir en un cupo completo", () => {
  assert.deepEqual(validarInscripcion({ ...base, cupo: "primera" }), []);
  assert.deepEqual(codigos(validarInscripcion({ ...base, cupo: "oriundo" })), ["cupo-completo"]);
  assert.deepEqual(codigos(validarInscripcion({ ...base, cupo: "juvenil", fecha_nacimiento: "2009-05-01" })), ["cupo-completo"]);
});
