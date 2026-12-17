import { aPesos, validarCotizacion, valorUnidad } from './cotizaciones';
import type { Cotizacion } from './modelos';

const cotizaciones: Cotizacion[] = [
  { id: 'a', unidad: 'UM', vigente_desde: '2026-03-01', valor: 1800, cargada_por: 'u' },
  { id: 'b', unidad: 'UM', vigente_desde: '2026-06-01', valor: 2000, cargada_por: 'u' },
  { id: 'c', unidad: 'UR', vigente_desde: '2026-03-01', valor: 1750, cargada_por: 'u' },
];

describe('core/domain/cotizaciones', () => {
  it('usa la última cotización vigente en la fecha', () => {
    expect(valorUnidad(cotizaciones, 'UM', '2026-05-31')).toBe(1800);
    expect(valorUnidad(cotizaciones, 'UM', '2026-06-01')).toBe(2000);
    expect(valorUnidad(cotizaciones, 'UR', '2026-12-01')).toBe(1750);
  });

  it('los pesos valen 1 y sin cotización no hay valor', () => {
    expect(valorUnidad([], 'UYU', '2026-01-01')).toBe(1);
    expect(valorUnidad(cotizaciones, 'UM', '2026-01-01')).toBe(null);
    expect(aPesos(2, 'UM', cotizaciones, '2026-01-01')).toBe(null);
  });

  it('pasa a pesos redondeando al centésimo', () => {
    expect(aPesos(0.5, 'UR', cotizaciones, '2026-04-01')).toBe(875);
    expect(aPesos(1 / 3, 'UM', cotizaciones, '2026-04-01')).toBe(600);
  });

  it('valida unidad, fecha y valor', () => {
    expect(validarCotizacion({ unidad: 'UM', vigente_desde: '2026-12-11', valor: 1900, cargada_por: 'u' })).toEqual([]);
    const errores = validarCotizacion({
      unidad: 'USD' as unknown as 'UM' | 'UR',
      vigente_desde: '',
      valor: 0,
      cargada_por: 'u',
    }).map((e) => e.codigo);
    expect(errores).toEqual(['unidad', 'fecha', 'valor']);
  });
});
