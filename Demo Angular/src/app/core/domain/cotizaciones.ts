/**
 * Cotizaciones de la UM y la UR: su valor en pesos a lo largo del tiempo.
 * Un monto en UM o UR se pasa a pesos con la cotización vigente en la fecha que importa
 * (la del pago, o la de hoy para mostrar una deuda). TODO(C-14)
 */

import type { Cotizacion, Motivo, Unidad } from './modelos';

export type BorradorCotizacion = Omit<Cotizacion, 'id'>;

const UNIDADES_COTIZABLES: readonly string[] = ['UM', 'UR'];

/**
 * Valor en pesos de una unidad en una fecha: la última cotización vigente desde ese día o antes.
 * @param fecha `aaaa-mm-dd`
 * @returns 1 para UYU; null si no hay cotización para esa fecha
 */
export function valorUnidad(cotizaciones: readonly Cotizacion[], unidad: Unidad, fecha: string): number | null {
  if (unidad === 'UYU') return 1;
  let vigente: Cotizacion | null = null;
  for (const c of cotizaciones) {
    if (c.unidad === unidad && c.vigente_desde <= fecha && (!vigente || c.vigente_desde > vigente.vigente_desde)) {
      vigente = c;
    }
  }
  return vigente ? vigente.valor : null;
}

/**
 * Pasa una cantidad de una unidad a pesos, redondeado al centésimo.
 * @returns null si no hay cotización
 */
export function aPesos(
  cantidad: number,
  unidad: Unidad,
  cotizaciones: readonly Cotizacion[],
  fecha: string,
): number | null {
  const valor = valorUnidad(cotizaciones, unidad, fecha);
  return valor === null ? null : redondearPesos(cantidad * valor);
}

export function redondearPesos(monto: number): number {
  return Math.round(monto * 100) / 100;
}

export function validarCotizacion(cotizacion: BorradorCotizacion): Motivo[] {
  const errores: Motivo[] = [];
  if (!UNIDADES_COTIZABLES.includes(cotizacion.unidad)) {
    errores.push({ codigo: 'unidad', texto: 'Elegí UM o UR.' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cotizacion.vigente_desde ?? '')) {
    errores.push({ codigo: 'fecha', texto: 'Escribí desde qué día vale.' });
  }
  if (!Number.isFinite(cotizacion.valor) || cotizacion.valor <= 0) {
    errores.push({ codigo: 'valor', texto: 'Escribí un valor en pesos mayor a cero.' });
  }
  return errores;
}
