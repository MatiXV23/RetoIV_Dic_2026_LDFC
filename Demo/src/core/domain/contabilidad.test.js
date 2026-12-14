import { test } from "node:test";
import assert from "node:assert/strict";
import { resumenMovimientos, resumenPorRubro, rubroDeCobro, validarCargo, validarMovimiento } from "./contabilidad.js";

const cargo = { id: "c", unidad: "UYU", monto: 450, fecha: "2026-04-01", anulacion: null };
const cotizaciones = [{ id: "um", unidad: "UM", vigente_desde: "2026-03-01", valor: 1800, cargada_por: "u" }];
const base = { tipo: "ingreso", monto: 250, fecha: "2026-04-02", cargo_id: "c", concepto: "Pago", rubro: "Inscripciones", responsable: "u" };
const validar = (datos = {}, movimientos = []) => validarMovimiento({ ...base, ...datos }, { cargo, movimientos, cotizaciones });
test("admite un pago parcial y un movimiento sin cargo", () => {
  assert.deepEqual(validar(), []);
  assert.deepEqual(validar({ tipo: "egreso", cargo_id: null }), []);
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

test("un cargo en UM se compara en pesos con la cotización del día del pago", () => {
  const enUm = { ...cargo, unidad: "UM", monto: 2 };
  const validarUm = (datos = {}) => validarMovimiento({ ...base, ...datos }, { cargo: enUm, movimientos: [], cotizaciones });
  assert.deepEqual(validarUm({ monto: 3600 }), []);
  assert.ok(validarUm({ monto: 3601 }).some((e) => e.codigo === "excede-saldo"));
  assert.ok(validarUm({ fecha: "2026-04-02", monto: 100 }).length === 0);
  assert.ok(validarMovimiento({ ...base }, { cargo: { ...enUm, unidad: "UR" }, movimientos: [], cotizaciones }).some((e) => e.codigo === "cotizacion"));
});

test("un cargo a mano necesita equipo, concepto, unidad, monto positivo y fecha", () => {
  const nuevo = { equipo_temporada_id: "et-01", concepto: "Arbitraje adeudado", unidad: "UYU", monto: 1500, fecha: "2026-12-11" };
  assert.deepEqual(validarCargo(nuevo), []);
  assert.deepEqual(validarCargo({ ...nuevo, unidad: "UM", monto: 0.5 }), []);
  assert.ok(validarCargo({ ...nuevo, equipo_temporada_id: "" }).some((e) => e.codigo === "equipo"));
  assert.ok(validarCargo({ ...nuevo, concepto: "  " }).some((e) => e.codigo === "concepto"));
  assert.ok(validarCargo({ ...nuevo, unidad: "USD" }).some((e) => e.codigo === "unidad"));
  for (const monto of [0, -1, NaN]) assert.ok(validarCargo({ ...nuevo, monto }).some((e) => e.codigo === "monto"));
  assert.ok(validarCargo({ ...nuevo, fecha: "11/12/2026" }).some((e) => e.codigo === "fecha"));
});

test("el rubro de un cobro sale del origen del cargo", () => {
  assert.equal(rubroDeCobro({ ...cargo, origen: "multa" }), "Multas");
  assert.equal(rubroDeCobro({ ...cargo, origen: "inscripcion" }), "Inscripciones");
  assert.equal(rubroDeCobro(null), "Otros cobros");
});

test("el resumen por rubro suma solo los asientos vigentes del período, de mayor a menor", () => {
  const m = (tipo, rubro, monto, fecha, anulacion = null) => ({ tipo, rubro, monto, fecha, anulacion });
  const r = resumenPorRubro(
    [
      m("ingreso", "Inscripciones", 450, "2026-04-02"),
      m("ingreso", "Multas", 1800, "2026-05-10"),
      m("ingreso", "Inscripciones", 450, "2026-05-11"),
      m("ingreso", "Multas", 900, "2026-05-12", { motivo: "x" }),
      m("egreso", "Arbitrajes", 2200, "2026-05-10"),
      m("egreso", "Canchas", 1200, "2026-06-01"),
    ],
    { desde: "2026-04-01", hasta: "2026-05-31" },
  );
  assert.deepEqual(r.ingresos, [{ rubro: "Multas", total: 1800 }, { rubro: "Inscripciones", total: 900 }]);
  assert.deepEqual(r.egresos, [{ rubro: "Arbitrajes", total: 2200 }]);
  assert.equal(r.saldo, 500);
});
