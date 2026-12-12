/** Validación de asientos: los pagos parciales cancelan como máximo el saldo del cargo. */
import { redondearPesos, valorUnidad } from "./cotizaciones.js";
import { saldoCargo } from "./deuda.js";

/**
 * @param {Omit<import('./modelos.js').Movimiento, 'id' | 'anulacion'>} movimiento
 * @param {{ cargo: import('./modelos.js').Cargo | null, movimientos: import('./modelos.js').Movimiento[], cotizaciones: import('./modelos.js').Cotizacion[] }} contexto
 * @returns {import('./modelos.js').Motivo[]}
 */
export function validarMovimiento(movimiento, { cargo, movimientos, cotizaciones }) {
  const errores = [];
  if (!["ingreso", "egreso"].includes(movimiento.tipo)) errores.push({ codigo: "tipo", texto: "Elegí ingreso o egreso." });
  if (!Number.isFinite(movimiento.monto) || movimiento.monto <= 0) errores.push({ codigo: "monto", texto: "Escribí un monto mayor a cero." });
  if (!movimiento.concepto.trim() || !movimiento.rubro.trim() || !movimiento.responsable) errores.push({ codigo: "datos", texto: "Completá concepto, rubro y responsable." });
  if (movimiento.cargo_id) {
    if (!cargo || cargo.anulacion) errores.push({ codigo: "cargo", texto: "El cargo no existe o está anulado." });
    else {
      if (movimiento.tipo !== "ingreso") errores.push({ codigo: "pago-egreso", texto: "Para pagar un cargo registrá un ingreso." });
      if (movimiento.fecha < cargo.fecha) errores.push({ codigo: "fecha", texto: "El pago no puede ser anterior al cargo." });
      // También se consideran los pagos posteriores ya registrados: un pago retroactivo no duplica la cancelación.
      // Un cargo en UM o UR se compara en pesos, con la cotización del día del pago.
      const unidad = cargo.unidad ?? "UYU";
      const valor = valorUnidad(cotizaciones, unidad, movimiento.fecha);
      const saldo = saldoCargo(cargo, movimientos, "9999-12-31");
      if (valor === null) errores.push({ codigo: "cotizacion", texto: `No hay valor de la ${unidad} para esa fecha. Cargalo en Temporada.` });
      else if (movimiento.monto > redondearPesos(saldo * valor)) errores.push({ codigo: "excede-saldo", texto: "El pago supera el saldo pendiente del cargo. Revisá el monto." });
    }
  }
  return errores;
}

/**
 * Valida un cargo cargado a mano por el cuerpo neutral (lo que un equipo debe y no sale de una
 * inscripción, un pase ni una multa).
 * @param {Pick<import('./modelos.js').Cargo, 'concepto' | 'unidad' | 'monto' | 'equipo_temporada_id' | 'fecha'>} cargo
 * @returns {import('./modelos.js').Motivo[]}
 */
export function validarCargo(cargo) {
  const errores = [];
  if (!cargo.equipo_temporada_id) errores.push({ codigo: "equipo", texto: "Elegí el equipo que debe." });
  if (!cargo.concepto.trim()) errores.push({ codigo: "concepto", texto: "Escribí el concepto." });
  if (!["UYU", "UM", "UR"].includes(cargo.unidad)) errores.push({ codigo: "unidad", texto: "Elegí pesos, UM o UR." });
  if (!Number.isFinite(cargo.monto) || cargo.monto <= 0) errores.push({ codigo: "monto", texto: "Escribí un monto mayor a cero." });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cargo.fecha)) errores.push({ codigo: "fecha", texto: "Revisá la fecha. Usá por ejemplo 1/12/2026." });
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
