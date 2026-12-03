import { test } from "node:test";
import assert from "node:assert/strict";
import { digitoVerificador, esCedulaValida, normalizarCedula } from "./cedula.js";

test("normaliza cualquier formato a dígitos", () => {
  assert.equal(normalizarCedula("1.234.567-2"), "12345672");
  assert.equal(normalizarCedula("1234567-2"), "12345672");
  assert.equal(normalizarCedula(" 12345672 "), "12345672");
});

test("calcula el dígito verificador", () => {
  assert.equal(digitoVerificador("1234567"), 2);
  assert.equal(digitoVerificador("4567890"), 5);
  // con menos de 7 dígitos se completa con ceros a la izquierda
  assert.equal(digitoVerificador("987654"), digitoVerificador("0987654"));
});

test("valida la cédula con el dígito verificador", () => {
  assert.equal(esCedulaValida("1.234.567-2"), true);
  assert.equal(esCedulaValida("12345672"), true);
  assert.equal(esCedulaValida("1.234.567-8"), false);
  assert.equal(esCedulaValida("123"), false);
  assert.equal(esCedulaValida(""), false);
});
