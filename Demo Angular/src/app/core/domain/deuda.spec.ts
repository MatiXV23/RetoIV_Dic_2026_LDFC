import { aplicarPago, cargosPendientes, deudaTotal, montoRestante, saldoCargo } from './deuda';
import type { Cargo, Cotizacion, Movimiento } from './modelos';

function cargo(datos: Partial<Cargo> = {}): Cargo {
  return {
    id: 'car-1',
    temporada_id: 'tem-2026',
    concepto: 'Inscripción',
    unidad: 'UYU',
    monto: 450,
    monto_restante: 450,
    equipo_temporada_id: 'et-1',
    inscripcion_id: 'ins-1',
    origen: 'inscripcion',
    origen_id: 'ins-1',
    fecha: '2026-04-01',
    anulacion: null,
    ...datos,
  };
}

function pago(datos: Partial<Movimiento> = {}): Movimiento {
  return {
    id: 'mov-1',
    tipo: 'ingreso',
    fecha: '2026-04-05',
    responsable: 'usr-1',
    concepto: 'Pago',
    rubro: 'Ingresos',
    observaciones: '',
    comprobante: 'R-1',
    monto: 450,
    cargo_id: 'car-1',
    anulacion: null,
    ...datos,
  };
}

const cotizaciones: Cotizacion[] = [
  { id: 'a', unidad: 'UM', vigente_desde: '2026-03-01', valor: 1800, cargada_por: 'u' },
  { id: 'b', unidad: 'UM', vigente_desde: '2026-06-01', valor: 2000, cargada_por: 'u' },
];
const multaUm = () =>
  cargo({ id: 'car-um', unidad: 'UM', monto: 2, monto_restante: 2, origen: 'multa', inscripcion_id: null });

describe('core/domain/deuda', () => {
  it('un cargo sin pagos tiene saldo completo', () => {
    expect(saldoCargo(cargo(), [], '2026-04-10')).toBe(450);
  });

  it('el pago cancela el cargo desde su fecha', () => {
    expect(saldoCargo(cargo(), [pago()], '2026-04-04')).toBe(450);
    expect(saldoCargo(cargo(), [pago()], '2026-04-05')).toBe(0);
  });

  it('los pagos parciales se suman', () => {
    const pagos = [pago({ id: 'm1', monto: 200 }), pago({ id: 'm2', monto: 100 })];
    expect(saldoCargo(cargo(), pagos, '2026-04-10')).toBe(150);
  });

  it('un pago anulado no cuenta, ni un egreso ni el pago de otro cargo', () => {
    const movimientos = [
      pago({ anulacion: { motivo: 'error', responsable: 'usr-1', fecha: '2026-04-06' } }),
      pago({ id: 'm2', tipo: 'egreso' }),
      pago({ id: 'm3', cargo_id: 'otro' }),
    ];
    expect(saldoCargo(cargo(), movimientos, '2026-04-10')).toBe(450);
  });

  it('un cargo anulado o futuro no deja saldo', () => {
    expect(
      saldoCargo(cargo({ anulacion: { motivo: 'x', responsable: 'u', fecha: '2026-04-02' } }), [], '2026-04-10'),
    ).toBe(0);
    expect(saldoCargo(cargo({ fecha: '2026-05-01' }), [], '2026-04-10')).toBe(0);
  });

  it('deuda total y cargos pendientes', () => {
    const cargos = [cargo(), cargo({ id: 'car-2', monto: 1800 })];
    expect(deudaTotal(cargos, [pago()], '2026-04-10', [])).toBe(1800);
    expect(cargosPendientes(cargos, [pago()], '2026-04-10').map((c) => c.cargo.id)).toEqual(['car-2']);
  });

  it('un pago en pesos descuenta UM con la cotización del día del pago', () => {
    expect(aplicarPago(multaUm(), 1800, 2, cotizaciones, '2026-05-10')).toEqual({
      cotizacion: 1800,
      monto_cancelado: 1,
    });
    // Después de junio la UM vale más: los mismos pesos cancelan menos.
    expect(aplicarPago(multaUm(), 1000, 0.5, cotizaciones, '2026-06-10')).toEqual({
      cotizacion: 2000,
      monto_cancelado: 0.5,
    });
  });

  it('si el pago cubre el saldo en pesos, cancela el cargo entero', () => {
    expect(aplicarPago(multaUm(), 4000, 2, cotizaciones, '2026-06-10')).toEqual({
      cotizacion: 2000,
      monto_cancelado: 2,
    });
  });

  it('sin cotización para la fecha no se puede aplicar el pago', () => {
    expect(aplicarPago(multaUm(), 1000, 2, cotizaciones, '2026-01-10')).toBe(null);
  });

  it('el saldo en UM baja con lo cancelado y vuelve si se anula el pago', () => {
    const p1 = pago({
      id: 'p1',
      cargo_id: 'car-um',
      monto: 1800,
      cotizacion: 1800,
      monto_cancelado: 1,
      fecha: '2026-05-10',
    });
    expect(saldoCargo(multaUm(), [p1], '2026-05-10')).toBe(1);
    expect(montoRestante(multaUm(), [p1])).toBe(1);
    expect(
      montoRestante(multaUm(), [
        { ...p1, anulacion: { motivo: 'error', responsable: 'u', fecha: '2026-05-11' } },
      ]),
    ).toBe(2);
  });

  it('la deuda total pasa a pesos con la cotización de la fecha', () => {
    expect(deudaTotal([multaUm(), cargo()], [], '2026-05-10', cotizaciones)).toBe(2 * 1800 + 450);
    expect(deudaTotal([multaUm()], [], '2026-07-01', cotizaciones)).toBe(4000);
  });
});
