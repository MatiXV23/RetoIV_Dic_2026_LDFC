import { test } from "node:test";
import assert from "node:assert/strict";
import { fechaSugerida, impedimentoParaQuitar, validarFecha, validarPartido, validarRueda } from "./armado-fixture.js";
import { validarEquipo } from "./equipos.js";

const codigos = (/** @type {{ codigo: string }[]} */ errores) => errores.map((e) => e.codigo);
const nombre = (/** @type {string} */ id) => id.toUpperCase();

test("una rueda necesita un nombre que no se repita en la temporada", () => {
  assert.deepEqual(validarRueda({ nombre: "Clausura" }, [{ nombre: "Apertura" }]), []);
  assert.deepEqual(codigos(validarRueda({ nombre: "  " }, [])), ["sin-nombre"]);
  assert.deepEqual(codigos(validarRueda({ nombre: " apertura " }, [{ nombre: "Apertura" }])), ["repetida"]);
});

test("el número de fecha es un entero desde 1 y no se repite en la rueda", () => {
  assert.deepEqual(validarFecha({ numero: 3 }, [{ numero: 1 }, { numero: 2 }]), []);
  assert.deepEqual(codigos(validarFecha({ numero: 0 }, [])), ["numero"]);
  assert.deepEqual(codigos(validarFecha({ numero: 1.5 }, [])), ["numero"]);
  assert.deepEqual(codigos(validarFecha({ numero: 2 }, [{ numero: 2 }])), ["repetida"]);
});

test("un partido es entre dos equipos distintos que no juegan otro en la misma fecha", () => {
  const otros = [{ local_id: "a", visitante_id: "b" }];
  assert.deepEqual(validarPartido({ local_id: "c", visitante_id: "d" }, otros, nombre), []);
  assert.deepEqual(codigos(validarPartido({ local_id: "c", visitante_id: "" }, otros, nombre)), ["sin-equipos"]);
  assert.deepEqual(codigos(validarPartido({ local_id: "c", visitante_id: "c" }, otros, nombre)), ["mismo-equipo"]);
  assert.match(validarPartido({ local_id: "c", visitante_id: "a" }, otros, nombre)[0].texto, /^A ya tiene un partido/);
});

test("no se quita lo que tiene partidos jugados o con planilla", () => {
  const programado = /** @type {const} */ ({ id: "p1", estado: "programado" });
  const jugado = /** @type {const} */ ({ id: "p2", estado: "jugado" });
  assert.equal(impedimentoParaQuitar([], new Set()), null);
  assert.equal(impedimentoParaQuitar([programado], new Set()), null);
  assert.equal(impedimentoParaQuitar([programado], new Set(["p1"]))?.codigo, "con-datos");
  assert.match(impedimentoParaQuitar([programado, jugado], new Set())?.texto ?? "", /1 partido jugado/);
});

test("al agregar una fecha se sugiere la siguiente, una semana después", () => {
  assert.deepEqual(fechaSugerida([]), { numero: 1, dia: null });
  assert.deepEqual(fechaSugerida([{ numero: 2, dia: "2026-12-26" }, { numero: 1, dia: null }]), { numero: 3, dia: "2027-01-02" });
});

test("un equipo necesita nombre e iniciales, y el nombre no se repite aunque cambien tildes o mayúsculas", () => {
  assert.deepEqual(validarEquipo({ nombre: "Los Pinos", iniciales: "LP" }, [{ nombre: "La Mecánica" }]), []);
  assert.deepEqual(codigos(validarEquipo({ nombre: "la mecanica", iniciales: "" }, [{ nombre: "La Mecánica" }])), ["repetido", "sin-iniciales"]);
});
