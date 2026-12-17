/** Validación de asientos: los pagos parciales cancelan como máximo el saldo del cargo. */

import { redondearPesos, valorUnidad } from './cotizaciones';
import { saldoCargo, type CargoParaSaldo, type MovimientoParaSaldo } from './deuda';
import type { Anulacion, Cargo, Cotizacion, Motivo, Movimiento, OrigenCargo, Unidad } from './modelos';

export type BorradorMovimiento = Pick<
  Movimiento,
  'tipo' | 'monto' | 'fecha' | 'cargo_id' | 'concepto' | 'rubro' | 'responsable'
> &
  Partial<Pick<Movimiento, 'observaciones' | 'comprobante' | 'cotizacion' | 'monto_cancelado'>>;

export interface ContextoValidarMovimiento {
  cargo: CargoParaSaldo | null;
  movimientos: readonly MovimientoParaSaldo[];
  cotizaciones: readonly Cotizacion[];
}

export type BorradorCargo = Pick<Cargo, 'concepto' | 'unidad' | 'monto' | 'equipo_temporada_id' | 'fecha'>;

export interface ResumenMovimientos {
  ingresos: number;
  egresos: number;
  saldo: number;
}

export interface TotalRubro {
  rubro: string;
  total: number;
}

export interface ResumenPorRubro {
  ingresos: TotalRubro[];
  egresos: TotalRubro[];
  totalIngresos: number;
  totalEgresos: number;
  saldo: number;
}

export interface PeriodoFechas {
  desde: string;
  hasta: string;
}

const TIPOS_MOVIMIENTO: readonly string[] = ['ingreso', 'egreso'];
const UNIDADES_CARGO: readonly string[] = ['UYU', 'UM', 'UR'];

export function validarMovimiento(
  movimiento: BorradorMovimiento,
  { cargo, movimientos, cotizaciones }: ContextoValidarMovimiento,
): Motivo[] {
  const errores: Motivo[] = [];
  if (!TIPOS_MOVIMIENTO.includes(movimiento.tipo)) {
    errores.push({ codigo: 'tipo', texto: 'Elegí ingreso o egreso.' });
  }
  if (!Number.isFinite(movimiento.monto) || movimiento.monto <= 0) {
    errores.push({ codigo: 'monto', texto: 'Escribí un monto mayor a cero.' });
  }
  if (!movimiento.concepto.trim() || !movimiento.rubro.trim() || !movimiento.responsable) {
    errores.push({ codigo: 'datos', texto: 'Completá concepto, rubro y responsable.' });
  }
  if (movimiento.cargo_id) {
    if (!cargo || cargo.anulacion) {
      errores.push({ codigo: 'cargo', texto: 'El cargo no existe o está anulado.' });
    } else {
      if (movimiento.tipo !== 'ingreso') {
        errores.push({ codigo: 'pago-egreso', texto: 'Para pagar un cargo registrá un ingreso.' });
      }
      if (movimiento.fecha < cargo.fecha) {
        errores.push({ codigo: 'fecha', texto: 'El pago no puede ser anterior al cargo.' });
      }
      // También se consideran los pagos posteriores ya registrados: un pago retroactivo no duplica la cancelación.
      // Un cargo en UM o UR se compara en pesos, con la cotización del día del pago.
      const unidad: Unidad = cargo.unidad ?? 'UYU';
      const valor = valorUnidad(cotizaciones, unidad, movimiento.fecha);
      const saldo = saldoCargo(cargo, movimientos, '9999-12-31');
      if (valor === null) {
        errores.push({
          codigo: 'cotizacion',
          texto: `No hay valor de la ${unidad} para esa fecha. Cargalo en Temporada.`,
        });
      } else if (movimiento.monto > redondearPesos(saldo * valor)) {
        errores.push({
          codigo: 'excede-saldo',
          texto: 'El pago supera el saldo pendiente del cargo. Revisá el monto.',
        });
      }
    }
  }
  return errores;
}

/**
 * Valida un cargo cargado a mano por el cuerpo neutral (lo que un equipo debe y no sale de una
 * inscripción, un pase ni una multa).
 */
export function validarCargo(cargo: BorradorCargo): Motivo[] {
  const errores: Motivo[] = [];
  if (!cargo.equipo_temporada_id) errores.push({ codigo: 'equipo', texto: 'Elegí el equipo que debe.' });
  if (!cargo.concepto.trim()) errores.push({ codigo: 'concepto', texto: 'Escribí el concepto.' });
  if (!UNIDADES_CARGO.includes(cargo.unidad)) {
    errores.push({ codigo: 'unidad', texto: 'Elegí pesos, UM o UR.' });
  }
  if (!Number.isFinite(cargo.monto) || cargo.monto <= 0) {
    errores.push({ codigo: 'monto', texto: 'Escribí un monto mayor a cero.' });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cargo.fecha)) {
    errores.push({ codigo: 'fecha', texto: 'Revisá la fecha. Usá por ejemplo 1/12/2026.' });
  }
  return errores;
}

/**
 * Balance de caja hasta una fecha: solo asientos vigentes, sin confundir cargos con ingresos.
 */
export function resumenMovimientos(
  movimientos: readonly (Pick<Movimiento, 'tipo' | 'fecha' | 'monto'> & { anulacion?: Anulacion | null })[],
  fecha: string,
): ResumenMovimientos {
  const vigentes = movimientos.filter((m) => !m.anulacion && m.fecha <= fecha);
  const ingresos = vigentes.filter((m) => m.tipo === 'ingreso').reduce((s, m) => s + m.monto, 0);
  const egresos = vigentes.filter((m) => m.tipo === 'egreso').reduce((s, m) => s + m.monto, 0);
  return { ingresos, egresos, saldo: ingresos - egresos };
}

/**
 * Rubros de los pagos de la liga (egresos). TODO(C-21): la lista la define la Liga; esta sale de los gastos que
 * contaron en la entrevista.
 */
export const RUBROS_DE_PAGO: readonly string[] = [
  'Arbitrajes',
  'Canchas',
  'Premios y trofeos',
  'Administración',
  'Otros gastos',
];

const RUBRO_POR_ORIGEN: Record<OrigenCargo, string> = {
  inscripcion: 'Inscripciones',
  pase: 'Pases',
  confirmacion: 'Confirmación de equipos',
  multa: 'Multas',
  manual: 'Otros cobros',
};

/**
 * El rubro de un cobro sale de lo que cancela: una inscripción, un pase, una multa… Sin cargo, "Otros cobros".
 */
export function rubroDeCobro(cargo: Pick<Cargo, 'origen'> | null | undefined): string {
  return (cargo && RUBRO_POR_ORIGEN[cargo.origen]) ?? 'Otros cobros';
}

/**
 * Totales de cobros y pagos por rubro entre dos fechas (incluidas), solo con asientos vigentes. Es lo que ve el
 * delegado: no dice qué equipo pagó cada cosa. Ordenados de mayor a menor.
 */
export function resumenPorRubro(
  movimientos: readonly (Pick<Movimiento, 'tipo' | 'rubro' | 'monto' | 'fecha'> & { anulacion?: Anulacion | null })[],
  { desde, hasta }: PeriodoFechas,
): ResumenPorRubro {
  const vigentes = movimientos.filter((m) => !m.anulacion && m.fecha >= desde && m.fecha <= hasta);
  const agrupar = (tipo: 'ingreso' | 'egreso'): TotalRubro[] => {
    const totales = new Map<string, number>();
    for (const m of vigentes.filter((item) => item.tipo === tipo)) {
      totales.set(m.rubro, (totales.get(m.rubro) ?? 0) + m.monto);
    }
    return [...totales]
      .map(([rubro, total]) => ({ rubro, total }))
      .sort((a, b) => b.total - a.total || a.rubro.localeCompare(b.rubro, 'es'));
  };
  const ingresos = agrupar('ingreso');
  const egresos = agrupar('egreso');
  const totalIngresos = ingresos.reduce((s, r) => s + r.total, 0);
  const totalEgresos = egresos.reduce((s, r) => s + r.total, 0);
  return { ingresos, egresos, totalIngresos, totalEgresos, saldo: totalIngresos - totalEgresos };
}
