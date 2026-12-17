/** Repositorio de contabilidad: cargos (lo que se debe) y movimientos (ingresos y egresos). */

import { resumenPorRubro, rubroDeCobro, validarCargo, validarMovimiento } from '../domain/contabilidad';
import { validarCotizacion } from '../domain/cotizaciones';
import { aplicarPago, montoRestante, saldoCargo } from '../domain/deuda';
import type { Cargo, Cotizacion, Movimiento } from '../domain/modelos';
import { actualizar, anular, crear, listar, obtener } from './almacen';

/** De la más nueva a la más vieja. */
export async function listarCotizaciones(): Promise<Cotizacion[]> {
  const cotizaciones = await listar('cotizaciones');
  return cotizaciones.sort((a, b) => b.vigente_desde.localeCompare(a.vigente_desde));
}

/** Agrega un valor nuevo de la UM o la UR. Los anteriores se conservan: los pagos viejos guardan el suyo. */
export async function agregarCotizacion(cotizacion: Omit<Cotizacion, 'id'>): Promise<Cotizacion> {
  const errores = validarCotizacion(cotizacion);
  if (errores.length) throw new Error(errores.map((e) => e.texto).join(' '));
  return crear('cotizaciones', cotizacion);
}

export async function cargosDeTemporada(temporadaId: string): Promise<Cargo[]> {
  const cargos = await listar('cargos');
  return cargos.filter((c) => c.temporada_id === temporadaId);
}

/** Del equipo y de sus jugadores. */
export async function cargosDeEquipo(equipoTemporadaId: string): Promise<Cargo[]> {
  const cargos = await listar('cargos');
  return cargos.filter((c) => c.equipo_temporada_id === equipoTemporadaId);
}

/** Del más nuevo al más viejo. */
export async function listarMovimientos(): Promise<Movimiento[]> {
  const movimientos = await listar('movimientos');
  return movimientos.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/** Crea un cargo (lo que alguien debe). En UYU si no se dice otra unidad. */
export function crearCargo(
  cargo: Omit<Cargo, 'id' | 'anulacion' | 'unidad' | 'monto_restante'> & { unidad?: Cargo['unidad'] },
): Promise<Cargo> {
  return crear('cargos', { unidad: 'UYU', ...cargo, monto_restante: cargo.monto, anulacion: null });
}

/**
 * Crea un cargo a mano: lo que un equipo debe y no sale de una inscripción, un pase ni una multa.
 * Cuenta como deuda del equipo. TODO(C-15): confirmar qué deuda impide jugar.
 */
export function crearCargoManual(
  cargo: Pick<Cargo, 'temporada_id' | 'concepto' | 'unidad' | 'monto' | 'equipo_temporada_id' | 'fecha'>,
): Promise<Cargo> {
  const errores = validarCargo(cargo);
  if (errores.length) return Promise.reject(new Error(errores.map((e) => e.texto).join(' ')));
  return crearCargo({
    ...cargo,
    concepto: cargo.concepto.trim(),
    inscripcion_id: null,
    origen: 'manual',
    origen_id: null,
  });
}

/** Hace lo de un trigger de la base: recalcula el `monto_restante` del cargo con sus pagos vigentes. */
async function actualizarRestante(cargoId: string): Promise<void> {
  const cargo = await obtener('cargos', cargoId);
  if (!cargo) return;
  const movimientos = await listar('movimientos');
  await actualizar('cargos', cargoId, { monto_restante: montoRestante(cargo, movimientos) });
}

/**
 * Registra un movimiento del tesorero (ingreso o egreso). Si cancela un cargo, lleva su `cargo_id`:
 * se convierte con la cotización del día del pago, se guarda cuánto descontó y se actualiza el
 * `monto_restante` del cargo (lo que en la base haría un trigger).
 */
export async function registrarMovimiento(
  movimiento: Omit<Movimiento, 'id' | 'anulacion' | 'cotizacion' | 'monto_cancelado'>,
): Promise<Movimiento> {
  const cargo = movimiento.cargo_id ? await obtener('cargos', movimiento.cargo_id) : null;
  const movimientos = await listarMovimientos();
  const cotizaciones = await listar('cotizaciones');
  const errores = validarMovimiento(movimiento, { cargo, movimientos, cotizaciones });
  if (errores.length) throw new Error(errores.map((e) => e.texto).join(' '));
  if (!cargo) {
    return crear('movimientos', { ...movimiento, cotizacion: null, monto_cancelado: null, anulacion: null });
  }

  const pago = aplicarPago(
    cargo,
    movimiento.monto,
    saldoCargo(cargo, movimientos, '9999-12-31'),
    cotizaciones,
    movimiento.fecha,
  );
  if (!pago) throw new Error('No hay cotización para la fecha del pago.');
  // El rubro de un cobro sale de lo que cancela (inscripción, pase, multa…).
  const creado = await crear('movimientos', { ...movimiento, rubro: rubroDeCobro(cargo), ...pago, anulacion: null });
  await actualizarRestante(cargo.id);
  return creado;
}

/** Anula un movimiento (nada se borra). Si cancelaba un cargo, el cargo vuelve a tener saldo. */
export async function anularMovimiento(
  id: string,
  anulacion: { motivo: string; responsable: string },
): Promise<Movimiento> {
  const anulado = await anular('movimientos', id, anulacion);
  if (anulado.cargo_id) await actualizarRestante(anulado.cargo_id);
  return anulado;
}

/** Anula un cargo (nada se borra): deja de contar como deuda. */
export function anularCargo(id: string, anulacion: { motivo: string; responsable: string }): Promise<Cargo> {
  return anular('cargos', id, anulacion);
}

/**
 * Lo que ve el delegado de la caja de la liga: totales por rubro en un período, sin el detalle de cada asiento ni qué
 * equipo pagó cada cosa (PAG-07). TODO(C-21): falta que la Liga confirme el nivel de detalle.
 */
export async function resumenDeLaLiga(
  periodo: { desde: string; hasta: string },
): Promise<ReturnType<typeof resumenPorRubro>> {
  return resumenPorRubro(await listar('movimientos'), periodo);
}

/** Los cobros de los cargos de un equipo (y de sus jugadores), para que el delegado vea lo que ya pagó (PAG-06). */
export async function cuentasDeEquipo(
  equipoTemporadaId: string,
): Promise<{ cargos: Cargo[]; pagos: Movimiento[] }> {
  const cargos = await cargosDeEquipo(equipoTemporadaId);
  const ids = new Set(cargos.map((c) => c.id));
  const pagos = (await listar('movimientos')).filter((m) => !!m.cargo_id && ids.has(m.cargo_id));
  return { cargos, pagos };
}
