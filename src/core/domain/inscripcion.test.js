import { test } from "node:test";
import assert from "node:assert/strict";
import { inscripcionActiva, siguienteNumero, validarInscripcion } from "./inscripcion.js";

const temporada = /** @type {any} */ ({
  id: "tem-2026",
  inicioLiguilla: "2026-12-19",
  parametros: { penaOfiMaxima: 10 },
});

/** @returns {any} */
function inscripcion(datos = {}) {
  return { id: "ins-1", jugadorId: "jug-1", equipoTemporadaId: "et-1", numero: 4, fecha: "2026-03-20", baja: null, anulacion: null, ...datos };
}

const base = { temporada, fecha: "2026-05-01", cedula: "1.234.567-2", jugadorId: null, penaOfiPartidos: 0, inscripcionesTemporada: [] };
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

test("bloquea una pena de OFI mayor al máximo de la temporada", () => {
  assert.deepEqual(validarInscripcion({ ...base, penaOfiPartidos: 10 }), []);
  assert.deepEqual(codigos(validarInscripcion({ ...base, penaOfiPartidos: 11 })), ["pena-ofi"]);
});

test("no se puede inscribir dos veces en la misma temporada", () => {
  const datos = { ...base, jugadorId: "jug-1", inscripcionesTemporada: [inscripcion()] };
  assert.deepEqual(codigos(validarInscripcion(datos)), ["ya-inscripto"]);
});

test("después de la baja por pase, la inscripción vieja ya no cuenta", () => {
  const vieja = inscripcion({ baja: { fecha: "2026-04-15", motivo: "pase", paseId: "p" } });
  assert.equal(inscripcionActiva([vieja], "jug-1", "2026-04-10")?.id, "ins-1");
  assert.equal(inscripcionActiva([vieja], "jug-1", "2026-05-01"), null);
});

test("el número sigue al más alto de la lista", () => {
  assert.equal(siguienteNumero([inscripcion({ numero: 4 }), inscripcion({ numero: 12 })]), 13);
  assert.equal(siguienteNumero([]), 1);
});

test("sin cupo especial no hace falta la fecha de nacimiento; para Juvenil sí", () => {
  assert.deepEqual(validarInscripcion({ ...base, cupo: null, fechaNacimiento: null }), []);
  assert.deepEqual(validarInscripcion({ ...base, cupo: "primera", fechaNacimiento: null }), []);
  assert.deepEqual(codigos(validarInscripcion({ ...base, cupo: "juvenil", fechaNacimiento: null })), ["nacimiento-juvenil"]);
  assert.deepEqual(validarInscripcion({ ...base, cupo: "juvenil", fechaNacimiento: "2009-05-01" }), []);
});
