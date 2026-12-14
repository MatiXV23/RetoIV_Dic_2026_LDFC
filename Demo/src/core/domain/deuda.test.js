import { test } from "node:test";
import assert from "node:assert/strict";
import { aplicarPago, cargosPendientes, deudaTotal, montoRestante, saldoCargo } from "./deuda.js";

/** @returns {import('./modelos.js').Cargo} */
function cargo(datos = {}) {
  return {
    id: "car-1",
    temporada_id: "tem-2026",
    concepto: "Inscripción",
    unidad: "UYU",
    monto: 450,
    monto_restante: 450,
    equipo_temporada_id: "et-1",
    inscripcion_id: "ins-1",
    origen: "inscripcion",
    origen_id: "ins-1",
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
    observaciones: "",
    comprobante: "R-1",
    monto: 450,
    cargo_id: "car-1",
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
    pago({ id: "m3", cargo_id: "otro" }),
  ];
  assert.equal(saldoCargo(cargo(), movimientos, "2026-04-10"), 450);
});

test("un cargo anulado o futuro no deja saldo", () => {
  assert.equal(saldoCargo(cargo({ anulacion: { motivo: "x", responsable: "u", fecha: "2026-04-02" } }), [], "2026-04-10"), 0);
  assert.equal(saldoCargo(cargo({ fecha: "2026-05-01" }), [], "2026-04-10"), 0);
});

test("deuda total y cargos pendientes", () => {
  const cargos = [cargo(), cargo({ id: "car-2", monto: 1800 })];
  assert.equal(deudaTotal(cargos, [pago()], "2026-04-10", []), 1800);
  assert.deepEqual(
    cargosPendientes(cargos, [pago()], "2026-04-10").map((c) => c.cargo.id),
    ["car-2"],
  );
});

const cotizaciones = [
  { id: "a", unidad: "UM", vigente_desde: "2026-03-01", valor: 1800, cargada_por: "u" },
  { id: "b", unidad: "UM", vigente_desde: "2026-06-01", valor: 2000, cargada_por: "u" },
];
const multaUm = () => cargo({ id: "car-um", unidad: "UM", monto: 2, monto_restante: 2, origen: "multa", inscripcion_id: null });

test("un pago en pesos descuenta UM con la cotización del día del pago", () => {
  assert.deepEqual(aplicarPago(multaUm(), 1800, 2, cotizaciones, "2026-05-10"), { cotizacion: 1800, monto_cancelado: 1 });
  // Después de junio la UM vale más: los mismos pesos cancelan menos.
  assert.deepEqual(aplicarPago(multaUm(), 1000, 0.5, cotizaciones, "2026-06-10"), { cotizacion: 2000, monto_cancelado: 0.5 });
});

test("si el pago cubre el saldo en pesos, cancela el cargo entero", () => {
  assert.deepEqual(aplicarPago(multaUm(), 4000, 2, cotizaciones, "2026-06-10"), { cotizacion: 2000, monto_cancelado: 2 });
});

test("sin cotización para la fecha no se puede aplicar el pago", () => {
  assert.equal(aplicarPago(multaUm(), 1000, 2, cotizaciones, "2026-01-10"), null);
});

test("el saldo en UM baja con lo cancelado y vuelve si se anula el pago", () => {
  const p1 = pago({ id: "p1", cargo_id: "car-um", monto: 1800, cotizacion: 1800, monto_cancelado: 1, fecha: "2026-05-10" });
  assert.equal(saldoCargo(multaUm(), [p1], "2026-05-10"), 1);
  assert.equal(montoRestante(multaUm(), [p1]), 1);
  assert.equal(montoRestante(multaUm(), [{ ...p1, anulacion: { motivo: "error", responsable: "u", fecha: "2026-05-11" } }]), 2);
});

test("la deuda total pasa a pesos con la cotización de la fecha", () => {
  assert.equal(deudaTotal([multaUm(), cargo()], [], "2026-05-10", cotizaciones), 2 * 1800 + 450);
  assert.equal(deudaTotal([multaUm()], [], "2026-07-01", cotizaciones), 4000);
});
