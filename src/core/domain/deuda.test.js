import { test } from "node:test";
import assert from "node:assert/strict";
import { cargosPendientes, deudaTotal, saldoCargo, umAPesos } from "./deuda.js";

/** @returns {import('./modelos.js').Cargo} */
function cargo(datos = {}) {
  return {
    id: "car-1",
    temporadaId: "tem-2026",
    concepto: "Inscripción",
    monto: 450,
    equipoTemporadaId: "et-1",
    inscripcionId: "ins-1",
    origen: "inscripcion",
    origenId: "ins-1",
    fecha: "2026-04-01",
    anulacion: null,
    ...datos,
  };
}

/** @returns {import('./modelos.js').Movimiento} */
function pago(datos = {}) {
  return {
    id: "mov-1",
    tipo: "ingreso",
    fecha: "2026-04-05",
    responsable: "usr-1",
    concepto: "Pago",
    rubro: "Ingresos",
    subrubro: "Inscripciones",
    observaciones: "",
    comprobante: "R-1",
    monto: 450,
    cargoId: "car-1",
    anulacion: null,
    ...datos,
  };
}

test("un cargo sin pagos tiene saldo completo", () => {
  assert.equal(saldoCargo(cargo(), [], "2026-04-10"), 450);
});

test("el pago cancela el cargo desde su fecha", () => {
  assert.equal(saldoCargo(cargo(), [pago()], "2026-04-04"), 450);
  assert.equal(saldoCargo(cargo(), [pago()], "2026-04-05"), 0);
});

test("los pagos parciales se suman", () => {
  const pagos = [pago({ id: "m1", monto: 200 }), pago({ id: "m2", monto: 100 })];
  assert.equal(saldoCargo(cargo(), pagos, "2026-04-10"), 150);
});

test("un pago anulado no cuenta, ni un egreso ni el pago de otro cargo", () => {
  const movimientos = [
    pago({ anulacion: { motivo: "error", responsable: "usr-1", fecha: "2026-04-06" } }),
    pago({ id: "m2", tipo: "egreso" }),
    pago({ id: "m3", cargoId: "otro" }),
  ];
  assert.equal(saldoCargo(cargo(), movimientos, "2026-04-10"), 450);
});

test("un cargo anulado o futuro no deja saldo", () => {
  assert.equal(saldoCargo(cargo({ anulacion: { motivo: "x", responsable: "u", fecha: "2026-04-02" } }), [], "2026-04-10"), 0);
  assert.equal(saldoCargo(cargo({ fecha: "2026-05-01" }), [], "2026-04-10"), 0);
});

test("deuda total y cargos pendientes", () => {
  const cargos = [cargo(), cargo({ id: "car-2", monto: 1800 })];
  assert.equal(deudaTotal(cargos, [pago()], "2026-04-10"), 1800);
  assert.deepEqual(
    cargosPendientes(cargos, [pago()], "2026-04-10").map((c) => c.cargo.id),
    ["car-2"],
  );
});

test("convierte UM a pesos con el valor de la temporada", () => {
  assert.equal(umAPesos(2, /** @type {any} */ ({ valorUm: 1800 })), 3600);
});
