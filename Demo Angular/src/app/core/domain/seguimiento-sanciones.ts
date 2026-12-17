/**
 * Seguimiento de una suspensión fecha a fecha: qué partidos del equipo cuentan como fecha cumplida,
 * cuáles no cuentan y cuáles le quedan por cumplir.
 *
 * TODO(C-12): se descuenta una fecha por cada partido JUGADO por el equipo después del partido que
 * originó la sanción. Una fecha libre o un partido suspendido no cuentan.
 */

import type { Partido, Sancion } from './modelos';
import { fechasPendientes } from './sanciones';

export interface SeguimientoSuspension {
  /** Partidos jugados que ya contaron como fecha cumplida (en orden). */
  cumplidos: Partido[];
  /** Partidos suspendidos en el período, que no descuentan fecha. */
  noCuentan: Partido[];
  /** Próximos partidos con día, hasta completar las fechas pendientes. */
  proximos: Partido[];
  /** Fechas que le quedan en `fecha`. */
  pendientes: number;
  /** Fechas pendientes que todavía no tienen un partido con día. */
  sinDia: number;
}

function porDia(a: Partido, b: Partido): number {
  return (a.dia ?? '').localeCompare(b.dia ?? '') || a.id.localeCompare(b.id);
}

/**
 * @param sancion una suspensión
 * @param partidosEquipo partidos del equipo de la sanción
 * @param fecha `aaaa-mm-dd` para la que se calcula (por ejemplo, hoy)
 */
export function seguimientoSuspension(
  sancion: Sancion,
  partidosEquipo: readonly Partido[],
  fecha: string,
): SeguimientoSuspension {
  const posteriores = partidosEquipo.filter((p) => p.dia !== null && p.dia > sancion.fecha).sort(porDia);
  const antesDeLaFecha = posteriores.filter((p) => (p.dia as string) < fecha);

  const cumplidos = antesDeLaFecha.filter((p) => p.estado === 'jugado').slice(0, sancion.fechas);
  const ultimoCumplido = cumplidos.length === sancion.fechas ? cumplidos[cumplidos.length - 1] : null;
  const noCuentan = antesDeLaFecha.filter(
    (p) => p.estado === 'suspendido' && (!ultimoCumplido || (p.dia as string) < (ultimoCumplido.dia as string)),
  );

  const pendientes = sancion.anulacion
    ? 0
    : sancion.fecha >= fecha
      ? sancion.fechas
      : fechasPendientes(sancion, partidosEquipo, fecha);
  const proximos = posteriores
    .filter((p) => (p.dia as string) >= fecha && p.estado !== 'jugado' && p.estado !== 'suspendido')
    .slice(0, pendientes);

  return { cumplidos, noCuentan, proximos, pendientes, sinDia: pendientes - proximos.length };
}
