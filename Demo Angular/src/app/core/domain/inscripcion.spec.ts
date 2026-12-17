import { inscripcionActiva, siguienteNumero, validarInscripcion } from './inscripcion';
import type { Inscripcion, Motivo, Temporada } from './modelos';

const temporada = {
  id: 'tem-2026',
  anio: 2026,
  inicio_liguilla: '2026-12-19',
  parametros: { pena_externa_minima: 10 },
} as unknown as Temporada;

function inscripcion(datos: Partial<Inscripcion> = {}): Inscripcion {
  return {
    id: 'ins-1',
    jugador_id: 'jug-1',
    equipo_temporada_id: 'et-1',
    numero_lbf: 4,
    fecha: '2026-03-20',
    baja: null,
    anulacion: null,
    ...datos,
  } as Inscripcion;
}

const cupos = {
  primera: { usados: 2, tope: 3 },
  oriundo: { usados: 3, tope: 3 },
  juvenil: { usados: 3, tope: 3 },
};
const base = {
  temporada,
  cupos,
  fecha: '2026-05-01',
  cedula: '1.234.567-2',
  jugador_id: null as string | null,
  penaOfiPartidos: 0,
  inscripcionesTemporada: [] as Inscripcion[],
};
const codigos = (errores: Motivo[]) => errores.map((e) => e.codigo);

describe('core/domain/inscripcion', () => {
  it('un jugador nuevo con cédula válida se puede inscribir', () => {
    expect(validarInscripcion(base)).toEqual([]);
  });

  it('rechaza una cédula con el dígito verificador mal', () => {
    expect(codigos(validarInscripcion({ ...base, cedula: '1.234.567-8' }))).toEqual(['cedula-invalida']);
  });

  it('no se puede inscribir después del inicio de la Liguilla', () => {
    expect(codigos(validarInscripcion({ ...base, fecha: '2026-12-20' }))).toEqual(['fuera-de-plazo']);
    expect(validarInscripcion({ ...base, fecha: '2026-12-19' })).toEqual([]);
  });

  it('bloquea una pena externa de 10 partidos o más (art. 34)', () => {
    expect(validarInscripcion({ ...base, penaOfiPartidos: 9 })).toEqual([]);
    expect(codigos(validarInscripcion({ ...base, penaOfiPartidos: 10 }))).toEqual(['pena-ofi']);
  });

  it('no se puede inscribir dos veces en la misma temporada', () => {
    const datos = { ...base, jugador_id: 'jug-1', inscripcionesTemporada: [inscripcion()] };
    expect(codigos(validarInscripcion(datos))).toEqual(['ya-inscripto']);
  });

  it('después de la baja por pase, la inscripción vieja ya no cuenta', () => {
    const vieja = inscripcion({ baja: { fecha: '2026-04-15', motivo: 'pase', pase_id: 'p' } });
    expect(inscripcionActiva([vieja], 'jug-1', '2026-04-10')?.id).toBe('ins-1');
    expect(inscripcionActiva([vieja], 'jug-1', '2026-05-01')).toBe(null);
  });

  it('el número sigue al más alto de la lista', () => {
    expect(siguienteNumero([inscripcion({ numero_lbf: 4 }), inscripcion({ numero_lbf: 12 })])).toBe(13);
    expect(siguienteNumero([])).toBe(1);
  });

  it('para Juvenil hace falta la fecha de nacimiento; para los demás, no', () => {
    expect(validarInscripcion({ ...base, cupo: null, fecha_nacimiento: null })).toEqual([]);
    expect(validarInscripcion({ ...base, cupo: 'primera', fecha_nacimiento: null })).toEqual([]);
    expect(codigos(validarInscripcion({ ...base, cupo: 'juvenil', fecha_nacimiento: null }))).toEqual([
      'nacimiento-juvenil',
    ]);
    expect(validarInscripcion({ ...base, cupo: 'juvenil', fecha_nacimiento: '2008-05-01' })).toEqual([]);
  });

  it('no se puede inscribir en un cupo completo', () => {
    expect(validarInscripcion({ ...base, cupo: 'primera' })).toEqual([]);
    expect(codigos(validarInscripcion({ ...base, cupo: 'oriundo' }))).toEqual(['cupo-completo']);
    expect(codigos(validarInscripcion({ ...base, cupo: 'juvenil', fecha_nacimiento: '2009-05-01' }))).toEqual([
      'cupo-completo',
    ]);
  });
});
