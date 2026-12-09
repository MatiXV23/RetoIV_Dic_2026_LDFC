import { test } from "node:test";
import assert from "node:assert/strict";
import { cargosDePase, enCondicionDePase, periodoDePases, tipoDePase, validarPase } from "./pases.js";

/** @type {import('./modelos.js').Temporada} */
const temporada = {
  id: "tem-2026",
  anio: 2026,
  nombre: "Temporada 2026",
  inicio: "2026-04-01",
  fin: "2026-12-20",
  cierreListaBuenaFe: "2026-04-04",
  diaPases: "2026-08-01",
  inicioLiguilla: "2026-12-19",
  parametros: /** @type {any} */ ({ montoInscripcion: 450, montoPase: 450, montoPaseEspecial: 900, pasesEspecialesPorEquipo: 3 }),
};

/** @returns {import('./modelos.js').Inscripcion} */
function inscripcion(datos = {}) {
  return {
    id: "ins-1",
    jugadorId: "jug-1",
    equipoTemporadaId: "et-1",
    numero: 10,
    cupo: null,
    fecha: "2026-04-01",
    cedulaValidadaEl: null,
    fotoValidadaEl: null,
    firmaValidadaEl: null,
    penaOfi: false,
    descartadoDesde: null,
    baja: null,
    cargadaPor: "usr-1",
    anulacion: null,
    ...datos,
  };
}

const cupos = { primera: { usados: 3, tope: 3 }, oriundo: { usados: 0, tope: 3 }, juvenil: { usados: 0, tope: 3 } };
const base = { temporada, cupo: null, cupos, pasesEspeciales: 0, jugadorId: "jug-1", equipoDestinoId: "et-2" };

test("tipoDePase: entre temporadas antes del inicio, día de pases ese día, cerrado el resto", () => {
  assert.equal(tipoDePase(temporada, "2026-03-15"), "entre-temporadas");
  assert.equal(tipoDePase(temporada, "2026-08-01"), "dia-de-pases");
  assert.equal(tipoDePase(temporada, "2026-08-02"), null);
  assert.equal(tipoDePase(temporada, "2026-05-10"), null);
});

test("periodoDePases: avisa cuándo es el día de pases o que ya pasó", () => {
  assert.equal(periodoDePases(temporada, "2026-05-10").abierto, false);
  assert.match(periodoDePases(temporada, "2026-05-10").texto, /01\/08\/2026/);
  assert.match(periodoDePases(temporada, "2026-12-03").texto, /fue el 01\/08\/2026/);
  assert.equal(periodoDePases(temporada, "2026-08-01").abierto, true);
});

test("validarPase: el día de pases, con inscripción en otro equipo, se puede", () => {
  const errores = validarPase({ ...base, fecha: "2026-08-01", inscripcionesTemporada: [inscripcion()] });
  assert.deepEqual(errores, []);
});

test("validarPase: fuera del período no se puede", () => {
  const errores = validarPase({ ...base, fecha: "2026-09-01", inscripcionesTemporada: [inscripcion()] });
  assert.deepEqual(errores.map((e) => e.codigo), ["fuera-de-periodo"]);
});

test("validarPase: al mismo equipo no se puede", () => {
  const errores = validarPase({ ...base, equipoDestinoId: "et-1", fecha: "2026-08-01", inscripcionesTemporada: [inscripcion()] });
  assert.deepEqual(errores.map((e) => e.codigo), ["mismo-equipo"]);
});

test("validarPase: el día de pases hace falta una inscripción activa", () => {
  const errores = validarPase({ ...base, fecha: "2026-08-01", inscripcionesTemporada: [] });
  assert.deepEqual(errores.map((e) => e.codigo), ["sin-inscripcion"]);
});

test("validarPase: un descartado por la liga oficial no puede pasar", () => {
  const errores = validarPase({
    ...base,
    fecha: "2026-08-01",
    inscripcionesTemporada: [inscripcion({ descartadoDesde: "2026-07-20" })],
  });
  assert.deepEqual(errores.map((e) => e.codigo), ["descartado"]);
});

test("validarPase: entre temporadas no hace falta inscripción en la temporada de destino", () => {
  const errores = validarPase({ ...base, fecha: "2026-03-20", inscripcionesTemporada: [] });
  assert.deepEqual(errores, []);
});

test("validarPase: el día de pases solo pasan jugadores libres (art. 20 bis)", () => {
  const datos = { ...base, fecha: "2026-08-01" };
  assert.deepEqual(validarPase({ ...datos, inscripcionesTemporada: [inscripcion({ cupo: "oriundo" })] }).map((e) => e.codigo), ["no-libre"]);
  assert.deepEqual(validarPase({ ...datos, cupo: "oriundo", inscripcionesTemporada: [inscripcion()] }).map((e) => e.codigo), ["no-libre"]);
});

test("validarPase: un equipo suma hasta 3 jugadores el día de pases (art. 20 bis)", () => {
  const datos = { ...base, fecha: "2026-08-01", inscripcionesTemporada: [inscripcion()] };
  assert.deepEqual(validarPase({ ...datos, pasesEspeciales: 2 }), []);
  assert.deepEqual(validarPase({ ...datos, pasesEspeciales: 3 }).map((e) => e.codigo), ["tope-pases"]);
});

test("validarPase: entre temporadas tiene que quedar lugar en el cupo, sin el límite de 3 pases", () => {
  const datos = { ...base, fecha: "2026-03-20", inscripcionesTemporada: [], pasesEspeciales: 3 };
  assert.deepEqual(validarPase({ ...datos, cupo: "oriundo" }), []);
  assert.deepEqual(validarPase({ ...datos, cupo: "primera" }).map((e) => e.codigo), ["cupo-completo"]);
});

test("cargosDePase: entre temporadas se suma a la inscripción; el día de pases, no", () => {
  assert.deepEqual(cargosDePase("entre-temporadas", temporada.parametros).map((c) => [c.concepto, c.monto]), [["Inscripción", 450], ["Pase", 450]]);
  assert.deepEqual(cargosDePase("dia-de-pases", temporada.parametros).map((c) => [c.concepto, c.monto]), [["Pase", 900]]);
});

test("enCondicionDePase: cuenta el último equipo de la temporada anterior (art. 20)", () => {
  const listas = [{ fecha: "2025-08-02", equipoId: "eq-2" }, { fecha: "2025-03-10", equipoId: "eq-1" }];
  assert.equal(enCondicionDePase(listas, "eq-1"), true);
  assert.equal(enCondicionDePase(listas, "eq-2"), false);
  assert.equal(enCondicionDePase([], "eq-1"), false);
});
