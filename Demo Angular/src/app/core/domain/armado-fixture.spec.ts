import {
  fechaSugerida,
  impedimentoParaQuitar,
  validarFecha,
  validarPartido,
  validarRueda,
} from './armado-fixture';
import { validarEquipo } from './equipos';

const codigos = (errores: { codigo: string }[]) => errores.map((e) => e.codigo);
const nombre = (id: string) => id.toUpperCase();

describe('core/domain/armado-fixture', () => {
  it('una rueda necesita un nombre que no se repita en la temporada', () => {
    expect(validarRueda({ nombre: 'Clausura' }, [{ nombre: 'Apertura' }])).toEqual([]);
    expect(codigos(validarRueda({ nombre: '  ' }, []))).toEqual(['sin-nombre']);
    expect(codigos(validarRueda({ nombre: ' apertura ' }, [{ nombre: 'Apertura' }]))).toEqual(['repetida']);
  });

  it('el número de fecha es un entero desde 1 y no se repite en la rueda', () => {
    expect(validarFecha({ numero: 3 }, [{ numero: 1 }, { numero: 2 }])).toEqual([]);
    expect(codigos(validarFecha({ numero: 0 }, []))).toEqual(['numero']);
    expect(codigos(validarFecha({ numero: 1.5 }, []))).toEqual(['numero']);
    expect(codigos(validarFecha({ numero: 2 }, [{ numero: 2 }]))).toEqual(['repetida']);
  });

  it('un partido es entre dos equipos distintos que no juegan otro en la misma fecha', () => {
    const otros = [{ local_id: 'a', visitante_id: 'b' }];
    expect(validarPartido({ local_id: 'c', visitante_id: 'd' }, otros, nombre)).toEqual([]);
    expect(codigos(validarPartido({ local_id: 'c', visitante_id: '' }, otros, nombre))).toEqual(['sin-equipos']);
    expect(codigos(validarPartido({ local_id: 'c', visitante_id: 'c' }, otros, nombre))).toEqual(['mismo-equipo']);
    expect(validarPartido({ local_id: 'c', visitante_id: 'a' }, otros, nombre)[0].texto).toMatch(
      /^A ya tiene un partido/,
    );
  });

  it('no se quita lo que tiene partidos jugados o con planilla', () => {
    const programado = { id: 'p1', estado: 'programado' } as const;
    const jugado = { id: 'p2', estado: 'jugado' } as const;
    expect(impedimentoParaQuitar([], new Set())).toBe(null);
    expect(impedimentoParaQuitar([programado], new Set())).toBe(null);
    expect(impedimentoParaQuitar([programado], new Set(['p1']))?.codigo).toBe('con-datos');
    expect(impedimentoParaQuitar([programado, jugado], new Set())?.texto ?? '').toMatch(/1 partido jugado/);
  });

  it('al agregar una fecha se sugiere la siguiente, una semana después', () => {
    expect(fechaSugerida([])).toEqual({ numero: 1, dia: null });
    expect(fechaSugerida([{ numero: 2, dia: '2026-12-26' }, { numero: 1, dia: null }])).toEqual({
      numero: 3,
      dia: '2027-01-02',
    });
  });

  it('un equipo necesita nombre e iniciales, y el nombre no se repite aunque cambien tildes o mayúsculas', () => {
    expect(validarEquipo({ nombre: 'Los Pinos', iniciales: 'LP' }, [{ nombre: 'La Mecánica' }])).toEqual([]);
    expect(codigos(validarEquipo({ nombre: 'la mecanica', iniciales: '' }, [{ nombre: 'La Mecánica' }]))).toEqual([
      'repetido',
      'sin-iniciales',
    ]);
  });
});
