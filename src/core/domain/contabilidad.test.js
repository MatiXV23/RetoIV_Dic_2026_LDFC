import { test } from "node:test";
import assert from "node:assert/strict";
import { resumenMovimientos, validarMovimiento } from "./contabilidad.js";

const cargo = { id: "c", monto: 450, fecha: "2026-04-01", anulacion: null };
const base = { tipo: "ingreso", monto: 250, fecha: "2026-04-02", cargoId: "c", concepto: "Pago", rubro: "Inscripciones", responsable: "u" };
const validar = (datos = {}, movimientos = []) => validarMovimiento({ ...base, ...datos }, { cargo, movimientos });
test("admite un pago parcial y un movimiento sin cargo", () => {
  assert.deepEqual(validar(), []);
  assert.deepEqual(validar({ tipo: "egreso", cargoId: null }), []);
});
test("rechaza montos negativos o no finitos y datos vacíos", () => {
  for (const monto of [0, -1, NaN, Infinity]) assert.ok(validar({ monto }).some((e) => e.codigo === "monto"));
  assert.ok(validar({ concepto: " " }).some((e) => e.codigo === "datos"));
});
test("un egreso y un pago anterior al cargo no cancelan deuda", () => {
  assert.ok(validar({ tipo: "egreso" }).some((e) => e.codigo === "pago-egreso"));
  assert.ok(validar({ fecha: "2026-03-01" }).some((e) => e.codigo === "fecha"));
});
test("evita sobrepagos, incluso retroactivos cuando hay pagos posteriores", () => {
  const pago = { ...base, monto: 300, anulacion: null, fecha: "2026-05-01" };
  assert.ok(validar({}, [pago]).some((e) => e.codigo === "excede-saldo"));
  assert.deepEqual(validar({ monto: 150 }, [pago]), []);
  assert.deepEqual(validar({}, [{ ...pago, anulacion: { motivo: "error" } }]), []);
});

test("el balance separa ingresos de egresos y excluye asientos futuros o anulados", () => {
  assert.deepEqual(resumenMovimientos([
    { ...base, monto: 500 },
    { ...base, tipo: "egreso", monto: 120 },
    { ...base, monto: 100, anulacion: { motivo: "error" } },
    { ...base, monto: 900, fecha: "2026-05-01" },
  ], "2026-04-30"), { ingresos: 500, egresos: 120, saldo: 380 });
});
