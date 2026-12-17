import { calcularCupos, validarCupo } from './cupos';
import type { Cupo, Inscripcion, Temporada } from './modelos';

const temporada = {
  anio: 2026,
  parametros: { cupos_primera: 3, cupos_primera_equipo_nuevo: 1, cupos_oriundo: 3, cupos_juvenil: 3 },
} as unknown as Temporada;
const baja = { fecha: '2026-03-20', motivo: 'pase' as const, pase_id: 'p' };
const anulacion = { fecha: '2026-03-20', motivo: 'Error', responsable: 'usr-1' };

const ins = (cupo: Cupo | null, datos: Partial<Inscripcion> = {}): Inscripcion =>
  ({ jugador_id: 'jug-1', cupo, baja: null, anulacion: null, ...datos }) as Inscripcion;

const calcular = (
  inscripcionesEquipo: Inscripcion[],
  datos: Partial<{ nacimientoDe: (jugadorId: string) => string | null; equipoNuevo: boolean }> = {},
) =>
  calcularCupos({
    temporada,
    inscripcionesEquipo,
    nacimientoDe: () => '2009-01-01',
    equipoNuevo: false,
    ...datos,
  });

describe('core/domain/cupos', () => {
  it('cuenta las inscripciones de cada cupo; Libre y anuladas no ocupan lugar', () => {
    const cupos = calcular([ins('primera'), ins('primera', { anulacion }), ins(null), ins('juvenil')]);
    expect(cupos).toEqual({
      primera: { usados: 1, tope: 3 },
      oriundo: { usados: 0, tope: 3 },
      juvenil: { usados: 1, tope: 3 },
    });
  });

  it('un equipo nuevo tiene un lugar más de Primera (art. 17)', () => {
    expect(calcular([], { equipoNuevo: true }).primera.tope).toBe(4);
  });

  it('quien se fue libera el lugar de Primera, pero no el de Oriundo (art. 19)', () => {
    const cupos = calcular([ins('primera', { baja }), ins('oriundo', { baja })]);
    expect(cupos.primera.usados).toBe(0);
    expect(cupos.oriundo.usados).toBe(1);
  });

  it('los juveniles que cumplen 18 en la temporada no ocupan lugar ni tienen tope (art. 23)', () => {
    const cupos = calcular([ins('juvenil'), ins('juvenil')], { nacimientoDe: () => '2008-12-31' });
    expect(cupos.juvenil.usados).toBe(0);
    const llenos = { ...cupos, juvenil: { usados: 3, tope: 3 } };
    expect(validarCupo({ cupo: 'juvenil', cupos: llenos, fecha_nacimiento: '2008-12-31', anio: 2026 })).toEqual([]);
    expect(validarCupo({ cupo: 'juvenil', cupos: llenos, fecha_nacimiento: '2009-01-01', anio: 2026 })[0].codigo).toBe(
      'cupo-completo',
    );
  });
});
