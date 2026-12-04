/** Validación de asientos: los pagos parciales cancelan como máximo el saldo del cargo. */
import { saldoCargo } from "./deuda.js";

/**
 * @param {Omit<import('./modelos.js').Movimiento, 'id' | 'anulacion'>} movimiento
 * @param {{ cargo: import('./modelos.js').Cargo | null, movimientos: import('./modelos.js').Movimiento[] }} contexto
 * @returns {import('./modelos.js').Motivo[]}
 */
export function validarMovimiento(movimiento, { cargo, movimientos }) {
  const errores = [];
  if (!["ingreso", "egreso"].includes(movimiento.tipo)) errores.push({ codigo: "tipo", texto: "Elegí ingreso o egreso." });
  if (!Number.isFinite(movimiento.monto) || movimiento.monto <= 0) errores.push({ codigo: "monto", texto: "Escribí un monto mayor a cero." });
  if (!movimiento.concepto.trim() || !movimiento.rubro.trim() || !movimiento.responsable) errores.push({ codigo: "datos", texto: "Completá concepto, rubro y responsable." });
  if (movimiento.cargoId) {
    if (!cargo || cargo.anulacion) errores.push({ codigo: "cargo", texto: "El cargo no existe o está anulado." });
    else {
      if (movimiento.tipo !== "ingreso") errores.push({ codigo: "pago-egreso", texto: "Para pagar un cargo registrá un ingreso." });
      if (movimiento.fecha < cargo.fecha) errores.push({ codigo: "fecha", texto: "El pago no puede ser anterior al cargo." });
      // También se consideran los pagos posteriores ya registrados: un pago retroactivo no duplica la cancelación.
      const saldo = saldoCargo(cargo, movimientos, "9999-12-31");
      if (movimiento.monto > saldo) errores.push({ codigo: "excede-saldo", texto: "El pago supera el saldo pendiente del cargo. Revisá el monto." });
    }
  }
  return errores;
}

/**
 * Balance de caja hasta una fecha: solo asientos vigentes, sin confundir cargos con ingresos.
 * @param {import('./modelos.js').Movimiento[]} movimientos
 * @param {string} fecha
 * @returns {{ ingresos: number, egresos: number, saldo: number }}
 */
export function resumenMovimientos(movimientos, fecha) {
  const vigentes = movimientos.filter((m) => !m.anulacion && m.fecha <= fecha);
  const ingresos = vigentes.filter((m) => m.tipo === "ingreso").reduce((s, m) => s + m.monto, 0);
  const egresos = vigentes.filter((m) => m.tipo === "egreso").reduce((s, m) => s + m.monto, 0);
  return { ingresos, egresos, saldo: ingresos - egresos };
}
