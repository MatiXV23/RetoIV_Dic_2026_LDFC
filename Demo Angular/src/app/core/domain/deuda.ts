/**
 * Deuda = cargos − movimientos (ingresos) que los cancelan.
 * Todo se calcula para una fecha dada, para poder responder "¿debía algo ese día?".
 *
 * Un cargo puede estar en pesos, UM o UR, y su saldo se lleva en esa unidad. Cada pago guarda cuánto
 * descontó del cargo (`monto_cancelado`), convertido con la cotización del día del pago. TODO(C-14)
 */

import { redondearPesos, valorUnidad } from './cotizaciones';
import type { Anulacion, Cargo, Cotizacion, Movimiento, Unidad } from './modelos';

/** Por debajo de esto, un saldo en UM o UR se considera cero (evita restos de redondeo). */
const MINIMO = 1e-6;

export type CargoParaSaldo = Pick<Cargo, 'id' | 'monto' | 'fecha' | 'anulacion'> & {
  unidad?: Unidad;
};

export type MovimientoParaSaldo = Pick<Movimiento, 'cargo_id' | 'tipo' | 'fecha' | 'monto' | 'monto_cancelado'> & {
  anulacion?: Anulacion | null;
};

export interface ResultadoPago {
  cotizacion: number | null;
  monto_cancelado: number;
}

export interface CargoPendiente<C extends CargoParaSaldo = Cargo> {
  cargo: C;
  saldo: number;
}

/**
 * Cuánto descontó un movimiento de su cargo, en la unidad del cargo.
 */
export function montoCancelado(movimiento: Pick<Movimiento, 'monto' | 'monto_cancelado'>): number {
  return movimiento.monto_cancelado ?? movimiento.monto;
}

/**
 * Lo que queda por pagar de un cargo en una fecha, en la unidad del cargo.
 * Un cargo anulado, o que todavía no existía en esa fecha, no deja saldo.
 * @param movimientos pueden venir todos; se usan los ingresos que cancelan este cargo
 * @param fecha `aaaa-mm-dd`
 */
export function saldoCargo(
  cargo: CargoParaSaldo,
  movimientos: readonly MovimientoParaSaldo[],
  fecha: string,
): number {
  if (cargo.anulacion || cargo.fecha > fecha) return 0;
  const pagado = movimientos
    .filter((m) => m.cargo_id === cargo.id && m.tipo === 'ingreso' && !m.anulacion && m.fecha <= fecha)
    .reduce((total, m) => total + montoCancelado(m), 0);
  const saldo = cargo.monto - pagado;
  return saldo > MINIMO ? saldo : 0;
}

/**
 * Saldo de hoy en adelante: el que guarda el cargo en `monto_restante`.
 */
export function montoRestante(cargo: CargoParaSaldo, movimientos: readonly MovimientoParaSaldo[]): number {
  return saldoCargo({ ...cargo, anulacion: null, fecha: '0000-01-01' }, movimientos, '9999-12-31');
}

/**
 * Lo que hace el "trigger" al registrar un pago: con la cotización del día del pago, calcula cuánto
 * descuenta del cargo. Si el pago cubre el saldo en pesos, lo cancela entero.
 * @param montoPesos lo que se pagó
 * @param saldo lo que quedaba del cargo, en su unidad
 * @param fecha del pago
 * @returns null si no hay cotización ese día
 */
export function aplicarPago(
  cargo: { unidad?: Unidad },
  montoPesos: number,
  saldo: number,
  cotizaciones: readonly Cotizacion[],
  fecha: string,
): ResultadoPago | null {
  const unidad: Unidad = cargo.unidad ?? 'UYU';
  if (unidad === 'UYU') return { cotizacion: null, monto_cancelado: Math.min(montoPesos, saldo) };
  const valor = valorUnidad(cotizaciones, unidad, fecha);
  if (valor === null) return null;
  const cubre = montoPesos >= redondearPesos(saldo * valor);
  return { cotizacion: valor, monto_cancelado: cubre ? saldo : montoPesos / valor };
}

/**
 * Saldo de un cargo pasado a pesos con la cotización de una fecha.
 * @param saldo en la unidad del cargo
 * @returns 0 si no hay cotización
 */
export function saldoEnPesos(
  cargo: { unidad?: Unidad },
  saldo: number,
  cotizaciones: readonly Cotizacion[],
  fecha: string,
): number {
  return redondearPesos(saldo * (valorUnidad(cotizaciones, cargo.unidad ?? 'UYU', fecha) ?? 0));
}

/**
 * Cargos con saldo pendiente en una fecha.
 * @returns saldo en la unidad de cada cargo
 */
export function cargosPendientes<C extends CargoParaSaldo>(
  cargos: readonly C[],
  movimientos: readonly MovimientoParaSaldo[],
  fecha: string,
): CargoPendiente<C>[] {
  return cargos
    .map((cargo) => ({ cargo, saldo: saldoCargo(cargo, movimientos, fecha) }))
    .filter((c) => c.saldo > 0);
}

/**
 * Total adeudado en una fecha, en pesos, con las cotizaciones de esa fecha.
 */
export function deudaTotal(
  cargos: readonly CargoParaSaldo[],
  movimientos: readonly MovimientoParaSaldo[],
  fecha: string,
  cotizaciones: readonly Cotizacion[],
): number {
  return redondearPesos(
    cargosPendientes(cargos, movimientos, fecha).reduce(
      (total, c) => total + saldoEnPesos(c.cargo, c.saldo, cotizaciones, fecha),
      0,
    ),
  );
}
