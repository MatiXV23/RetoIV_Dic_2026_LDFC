import { test } from "node:test";
import assert from "node:assert/strict";
import { cargosDePase, enCondicionDePase, periodoDePases, tipoDePase, validarMontosCobro, validarPase } from "./pases.js";

/** @type {import('./modelos.js').Temporada} */
const temporada = {
  id: "tem-2026",
  anio: 2026,
  nombre: "Temporada 2026",
  inicio: "2026-04-01",
  fin: "2026-12-20",
  dia_pases: "2026-08-01",
  inicio_liguilla: "2026-12-19",
  parametros: /** @type {any} */ ({ monto_inscripcion: 450, monto_pase: 450, monto_pase_especial: 900, pases_especiales_por_equipo: 3 }),
};

/** @returns {import('./modelos.js').Inscripcion} */
function inscripcion(datos = {}) {
  return {
    id: "ins-1",
    jugador_id: "jug-1",
    equipo_temporada_id: "et-1",
    numero_lbf: 10,
    cupo: null,
    fecha: "2026-04-01",
    cedula_validada_el: null,
    foto_validada_el: null,
    firma_validada_el: null,
    pena_ofi: false,
    descartado_desde: null,
    baja: null,
    cargada_por: "usr-1",
    anulacion: null,
    ...datos,
  };
}

const cupos = { primera: { usados: 3, tope: 3 }, oriundo: { usados: 0, tope: 3 }, juvenil: { usados: 0, tope: 3 } };
const base = { temporada, cupo: null, cupos, pasesEspeciales: 0, jugador_id: "jug-1", equipoDestinoId: "et-2" };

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
    inscripcionesTemporada: [inscripcion({ descartado_desde: "2026-07-20" })],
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
  const listas = [{ fecha: "2025-08-02", equipo_id: "eq-2" }, { fecha: "2025-03-10", equipo_id: "eq-1" }];
  assert.equal(enCondicionDePase(listas, "eq-1"), true);
  assert.equal(enCondicionDePase(listas, "eq-2"), false);
  assert.equal(enCondicionDePase([], "eq-1"), false);
});

test("cargosDePase: usa los montos que fija el cuerpo neutral y un 0 no genera cargo", () => {
  assert.deepEqual(cargosDePase("entre-temporadas", temporada.parametros, { inscripcion: 500, pase: 0 }).map((c) => [c.concepto, c.monto]), [["Inscripción", 500]]);
  assert.deepEqual(cargosDePase("dia-de-pases", temporada.parametros, { pase: 1000 }).map((c) => [c.concepto, c.monto]), [["Pase", 1000]]);
});

test("validarMontosCobro: acepta 0 o más y rechaza negativos o montos ilegibles", () => {
  assert.deepEqual(validarMontosCobro({}), []);
  assert.deepEqual(validarMontosCobro({ inscripcion: 0, pase: 450 }), []);
  assert.deepEqual(validarMontosCobro({ inscripcion: -1, pase: Number.NaN }).map((e) => e.codigo), ["monto-inscripcion", "monto-pase"]);
});
