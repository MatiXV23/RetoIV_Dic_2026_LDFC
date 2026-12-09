import { test } from "node:test";
import assert from "node:assert/strict";
import { fechaSugerida, fechasDePlantilla, impedimentoParaQuitar, validarFecha, validarPartido, validarRueda } from "./armado-fixture.js";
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
  const otros = [{ localId: "a", visitanteId: "b" }];
  assert.deepEqual(validarPartido({ localId: "c", visitanteId: "d" }, otros, nombre), []);
  assert.deepEqual(codigos(validarPartido({ localId: "c", visitanteId: "" }, otros, nombre)), ["sin-equipos"]);
  assert.deepEqual(codigos(validarPartido({ localId: "c", visitanteId: "c" }, otros, nombre)), ["mismo-equipo"]);
  assert.match(validarPartido({ localId: "c", visitanteId: "a" }, otros, nombre)[0].texto, /^A ya tiene un partido/);
});

test("no se quita lo que tiene partidos jugados o con planilla", () => {
  const programado = /** @type {const} */ ({ id: "p1", estado: "programado" });
  const jugado = /** @type {const} */ ({ id: "p2", estado: "jugado" });
  assert.equal(impedimentoParaQuitar([], new Set()), null);
  assert.equal(impedimentoParaQuitar([programado], new Set()), null);
  assert.equal(impedimentoParaQuitar([programado], new Set(["p1"]))?.codigo, "con-datos");
  assert.match(impedimentoParaQuitar([programado, jugado], new Set())?.texto ?? "", /1 partido jugado/);
});

test("la plantilla arma todos contra todos, con un día por semana", () => {
  const r = fechasDePlantilla({ posiciones: { a: 1, b: 2, c: 3, d: 4 }, invertir: false, primerDia: "2027-04-24" });
  assert.ok(r.ok);
  assert.deepEqual(r.fechas.map((f) => f.dia), ["2027-04-24", "2027-05-01", "2027-05-08"]);
  const cruces = r.fechas.flatMap((f) => f.partidos.map((p) => [p.localId, p.visitanteId].sort().join("-")));
  assert.deepEqual(cruces.sort(), ["a-b", "a-c", "a-d", "b-c", "b-d", "c-d"]);
});

test("la plantilla puede invertir la localía y quedar sin días", () => {
  const datos = { posiciones: { a: 1, b: 2, c: 3, d: 4 }, primerDia: null };
  const ida = fechasDePlantilla({ ...datos, invertir: false });
  const vuelta = fechasDePlantilla({ ...datos, invertir: true });
  assert.ok(ida.ok && vuelta.ok);
  assert.deepEqual(vuelta.fechas[0].partidos[0], { localId: ida.fechas[0].partidos[0].visitanteId, visitanteId: ida.fechas[0].partidos[0].localId });
  assert.equal(vuelta.fechas[0].dia, null);
});

test("con una cantidad impar de equipos, cada uno queda libre una fecha", () => {
  const r = fechasDePlantilla({ posiciones: { a: 1, b: 2, c: 3 }, invertir: false, primerDia: null });
  assert.ok(r.ok);
  assert.deepEqual(r.fechas.map((f) => f.partidos.length), [1, 1, 1]);
  assert.ok(r.fechas.every((f) => f.partidos.every((p) => p.localId && p.visitanteId)));
});

test("la plantilla rechaza posiciones repetidas o un solo equipo", () => {
  const repetidas = fechasDePlantilla({ posiciones: { a: 1, b: 1 }, invertir: false, primerDia: null });
  const solo = fechasDePlantilla({ posiciones: { a: 1 }, invertir: false, primerDia: null });
  assert.ok(!repetidas.ok && !solo.ok);
  assert.deepEqual(codigos(repetidas.errores), ["repetidas"]);
  assert.deepEqual(codigos(solo.errores), ["pocos-equipos"]);
});

test("al agregar una fecha se sugiere la siguiente, una semana después", () => {
  assert.deepEqual(fechaSugerida([]), { numero: 1, dia: null });
  assert.deepEqual(fechaSugerida([{ numero: 2, dia: "2026-12-26" }, { numero: 1, dia: null }]), { numero: 3, dia: "2027-01-02" });
});

test("un equipo necesita nombre e iniciales, y el nombre no se repite aunque cambien tildes o mayúsculas", () => {
  assert.deepEqual(validarEquipo({ nombre: "Los Pinos", iniciales: "LP" }, [{ nombre: "La Mecánica" }]), []);
  assert.deepEqual(codigos(validarEquipo({ nombre: "la mecanica", iniciales: "" }, [{ nombre: "La Mecánica" }])), ["repetido", "sin-iniciales"]);
});
