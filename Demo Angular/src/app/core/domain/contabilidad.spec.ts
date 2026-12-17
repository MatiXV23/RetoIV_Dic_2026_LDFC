import {
  resumenMovimientos,
  resumenPorRubro,
  rubroDeCobro,
  validarCargo,
  validarMovimiento,
} from './contabilidad';
import type { Anulacion, Cargo, Cotizacion, Movimiento, Unidad } from './modelos';

const cargo: Cargo = {
  id: 'c',
  temporada_id: 'tem-2026',
  concepto: 'Inscripción',
  unidad: 'UYU',
  monto: 450,
  monto_restante: 450,
  equipo_temporada_id: 'et-01',
  inscripcion_id: null,
  origen: 'inscripcion',
  origen_id: null,
  fecha: '2026-04-01',
  anulacion: null,
};
const cotizaciones: Cotizacion[] = [
  { id: 'um', unidad: 'UM', vigente_desde: '2026-03-01', valor: 1800, cargada_por: 'u' },
];
const base = {
  tipo: 'ingreso' as 'ingreso' | 'egreso',
  monto: 250,
  fecha: '2026-04-02',
  cargo_id: 'c' as string | null,
  concepto: 'Pago',
  rubro: 'Inscripciones',
  responsable: 'u',
};
const validar = (datos: Partial<typeof base> = {}, movimientos: Movimiento[] = []) =>
  validarMovimiento({ ...base, ...datos }, { cargo, movimientos, cotizaciones });

const mov = (datos: Partial<Movimiento> = {}): Movimiento => ({
  id: 'm',
  observaciones: '',
  comprobante: '',
  anulacion: null,
  ...base,
  ...datos,
});

describe('core/domain/contabilidad', () => {
  it('admite un pago parcial y un movimiento sin cargo', () => {
    expect(validar()).toEqual([]);
    expect(validar({ tipo: 'egreso', cargo_id: null })).toEqual([]);
  });

  it('rechaza montos negativos o no finitos y datos vacíos', () => {
    for (const monto of [0, -1, NaN, Infinity]) {
      expect(validar({ monto }).some((e) => e.codigo === 'monto')).toBe(true);
    }
    expect(validar({ concepto: ' ' }).some((e) => e.codigo === 'datos')).toBe(true);
  });

  it('un egreso y un pago anterior al cargo no cancelan deuda', () => {
    expect(validar({ tipo: 'egreso' }).some((e) => e.codigo === 'pago-egreso')).toBe(true);
    expect(validar({ fecha: '2026-03-01' }).some((e) => e.codigo === 'fecha')).toBe(true);
  });

  it('evita sobrepagos, incluso retroactivos cuando hay pagos posteriores', () => {
    const pago = mov({ monto: 300, anulacion: null, fecha: '2026-05-01' });
    expect(validar({}, [pago]).some((e) => e.codigo === 'excede-saldo')).toBe(true);
    expect(validar({ monto: 150 }, [pago])).toEqual([]);
    expect(
      validar({}, [{ ...pago, anulacion: { motivo: 'error', responsable: 'u', fecha: '2026-05-02' } }]),
    ).toEqual([]);
  });

  it('el balance separa ingresos de egresos y excluye asientos futuros o anulados', () => {
    expect(
      resumenMovimientos(
        [
          mov({ monto: 500 }),
          mov({ tipo: 'egreso', monto: 120 }),
          mov({ monto: 100, anulacion: { motivo: 'error', responsable: 'u', fecha: '2026-04-03' } }),
          mov({ monto: 900, fecha: '2026-05-01' }),
        ],
        '2026-04-30',
      ),
    ).toEqual({ ingresos: 500, egresos: 120, saldo: 380 });
  });

  it('un cargo en UM se compara en pesos con la cotización del día del pago', () => {
    const enUm: Cargo = { ...cargo, unidad: 'UM', monto: 2, monto_restante: 2 };
    const validarUm = (datos: Partial<typeof base> = {}) =>
      validarMovimiento({ ...base, ...datos }, { cargo: enUm, movimientos: [], cotizaciones });
    expect(validarUm({ monto: 3600 })).toEqual([]);
    expect(validarUm({ monto: 3601 }).some((e) => e.codigo === 'excede-saldo')).toBe(true);
    expect(validarUm({ fecha: '2026-04-02', monto: 100 }).length === 0).toBe(true);
    expect(
      validarMovimiento({ ...base }, { cargo: { ...enUm, unidad: 'UR' }, movimientos: [], cotizaciones }).some(
        (e) => e.codigo === 'cotizacion',
      ),
    ).toBe(true);
  });

  it('un cargo a mano necesita equipo, concepto, unidad, monto positivo y fecha', () => {
    const nuevo = {
      equipo_temporada_id: 'et-01',
      concepto: 'Arbitraje adeudado',
      unidad: 'UYU' as Unidad,
      monto: 1500,
      fecha: '2026-12-11',
    };
    expect(validarCargo(nuevo)).toEqual([]);
    expect(validarCargo({ ...nuevo, unidad: 'UM', monto: 0.5 })).toEqual([]);
    expect(validarCargo({ ...nuevo, equipo_temporada_id: '' }).some((e) => e.codigo === 'equipo')).toBe(true);
    expect(validarCargo({ ...nuevo, concepto: '  ' }).some((e) => e.codigo === 'concepto')).toBe(true);
    expect(validarCargo({ ...nuevo, unidad: 'USD' as unknown as Unidad }).some((e) => e.codigo === 'unidad')).toBe(
      true,
    );
    for (const monto of [0, -1, NaN]) {
      expect(validarCargo({ ...nuevo, monto }).some((e) => e.codigo === 'monto')).toBe(true);
    }
    expect(validarCargo({ ...nuevo, fecha: '11/12/2026' }).some((e) => e.codigo === 'fecha')).toBe(true);
  });

  it('el rubro de un cobro sale del origen del cargo', () => {
    expect(rubroDeCobro({ ...cargo, origen: 'multa' })).toBe('Multas');
    expect(rubroDeCobro({ ...cargo, origen: 'inscripcion' })).toBe('Inscripciones');
    expect(rubroDeCobro(null)).toBe('Otros cobros');
  });

  it('el resumen por rubro suma solo los asientos vigentes del período, de mayor a menor', () => {
    const m = (
      tipo: 'ingreso' | 'egreso',
      rubro: string,
      monto: number,
      fecha: string,
      anulacion: Anulacion | null = null,
    ) => mov({ tipo, rubro, monto, fecha, anulacion });
    const r = resumenPorRubro(
      [
        m('ingreso', 'Inscripciones', 450, '2026-04-02'),
        m('ingreso', 'Multas', 1800, '2026-05-10'),
        m('ingreso', 'Inscripciones', 450, '2026-05-11'),
        m('ingreso', 'Multas', 900, '2026-05-12', { motivo: 'x', responsable: 'u', fecha: '2026-05-13' }),
        m('egreso', 'Arbitrajes', 2200, '2026-05-10'),
        m('egreso', 'Canchas', 1200, '2026-06-01'),
      ],
      { desde: '2026-04-01', hasta: '2026-05-31' },
    );
    expect(r.ingresos).toEqual([
      { rubro: 'Multas', total: 1800 },
      { rubro: 'Inscripciones', total: 900 },
    ]);
    expect(r.egresos).toEqual([{ rubro: 'Arbitrajes', total: 2200 }]);
    expect(r.saldo).toBe(500);
  });
});
