import { test } from "node:test";
import assert from "node:assert/strict";
import { validarFechasClave, validarParametros } from "./parametros-temporada.js";

const fechas = {
  inicio: "2026-04-01",
  fin: "2026-12-20",
  cierreListaBuenaFe: "2026-04-04",
  diaPases: "2026-08-01",
  inicioLiguilla: "2026-12-19",
};

const parametros = {
  valorUm: 1800,
  valorUr: 1800,
  montoInscripcion: 450,
  montoPase: 450,
  montoPaseEspecial: 900,
  pasesEspecialesPorEquipo: 3,
  cuposPrimera: 3,
  cuposPrimeraEquipoNuevo: 1,
  cuposOriundo: 3,
  cuposJuvenil: 3,
  montoConfirmacion: null,
  montoDerechoProtesta: null,
  urEquipoNuevo: 4,
  amarillasPorFecha: 5,
  amarillasPorFechaLiguilla: 2,
  rojaReiniciaAmarillas: true,
  fechasPorRoja: 1,
  rojasPorMulta: 5,
  rojasPorMultaLiguilla: 3,
  umMultaRojas: 2,
  expulsadosParaObservacion: 5,
  multas: [{ id: "no-presentacion", concepto: "No se presentó a jugar", cantidad: 3, unidad: "UM", articulo: "Art. 72" }],
  penaExternaMinima: 10,
  puntosVictoria: 3,
  puntosEmpate: 1,
};

const codigos = (e) => e.map((x) => x.codigo);

test("fechas clave en orden y dentro de la temporada", () => {
  assert.deepEqual(validarFechasClave(fechas), []);
});

test("el día de pases no puede ser antes del cierre de la lista", () => {
  assert.deepEqual(codigos(validarFechasClave({ ...fechas, diaPases: "2026-04-02" })), ["pases-antes-de-lista"]);
});

test("la Liguilla no puede empezar antes del día de pases", () => {
  assert.deepEqual(codigos(validarFechasClave({ ...fechas, inicioLiguilla: "2026-07-01" })), ["liguilla-antes-de-pases"]);
});

test("las fechas clave no pueden quedar fuera de la temporada", () => {
  assert.ok(codigos(validarFechasClave({ ...fechas, inicioLiguilla: "2027-01-10" })).includes("fuera-de-temporada"));
});

test("faltan fechas", () => {
  assert.deepEqual(codigos(validarFechasClave({ ...fechas, diaPases: "" })), ["incompleto"]);
});

test("parámetros válidos, con montos a definir", () => {
  assert.deepEqual(validarParametros(parametros), []);
});

test("rechaza umbrales en cero o con decimales y montos negativos", () => {
  const errores = codigos(validarParametros({ ...parametros, amarillasPorFecha: 0, fechasPorRoja: 1.5, montoPase: -1 }));
  assert.deepEqual(errores, ["amarillasPorFecha", "fechasPorRoja", "montoPase"]);
});

test("el empate no da más puntos que la victoria", () => {
  assert.deepEqual(codigos(validarParametros({ ...parametros, puntosEmpate: 4 })), ["puntos"]);
});

test("los topes por equipo son enteros y pueden ser 0; la pena externa arranca en 1", () => {
  assert.deepEqual(validarParametros({ ...parametros, cuposOriundo: 0 }), []);
  assert.deepEqual(codigos(validarParametros({ ...parametros, cuposPrimera: -1, pasesEspecialesPorEquipo: 1.5, penaExternaMinima: 0 })), ["penaExternaMinima", "cuposPrimera", "pasesEspecialesPorEquipo"]);
});
