import { test } from "node:test";
import assert from "node:assert/strict";
import { aPesos, validarCotizacion, valorUnidad } from "./cotizaciones.js";

const cotizaciones = [
  { id: "a", unidad: "UM", vigente_desde: "2026-03-01", valor: 1800, cargada_por: "u" },
  { id: "b", unidad: "UM", vigente_desde: "2026-06-01", valor: 2000, cargada_por: "u" },
  { id: "c", unidad: "UR", vigente_desde: "2026-03-01", valor: 1750, cargada_por: "u" },
];

test("usa la última cotización vigente en la fecha", () => {
  assert.equal(valorUnidad(cotizaciones, "UM", "2026-05-31"), 1800);
  assert.equal(valorUnidad(cotizaciones, "UM", "2026-06-01"), 2000);
  assert.equal(valorUnidad(cotizaciones, "UR", "2026-12-01"), 1750);
});

test("los pesos valen 1 y sin cotización no hay valor", () => {
  assert.equal(valorUnidad([], "UYU", "2026-01-01"), 1);
  assert.equal(valorUnidad(cotizaciones, "UM", "2026-01-01"), null);
  assert.equal(aPesos(2, "UM", cotizaciones, "2026-01-01"), null);
});

test("pasa a pesos redondeando al centésimo", () => {
  assert.equal(aPesos(0.5, "UR", cotizaciones, "2026-04-01"), 875);
  assert.equal(aPesos(1 / 3, "UM", cotizaciones, "2026-04-01"), 600);
});

test("valida unidad, fecha y valor", () => {
  assert.deepEqual(validarCotizacion({ unidad: "UM", vigente_desde: "2026-12-11", valor: 1900, cargada_por: "u" }), []);
  const errores = validarCotizacion({ unidad: /** @type {any} */ ("USD"), vigente_desde: "", valor: 0, cargada_por: "u" }).map((e) => e.codigo);
  assert.deepEqual(errores, ["unidad", "fecha", "valor"]);
});
