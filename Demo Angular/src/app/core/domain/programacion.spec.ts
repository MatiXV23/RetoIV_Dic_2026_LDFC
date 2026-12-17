import { validarProgramacion } from './programacion';
import type { Motivo, Partido } from './modelos';

function partido(datos: Partial<Partido> = {}): Partido {
  return {
    id: 'par-2',
    fecha_id: 'f',
    local_id: 'a',
    visitante_id: 'b',
    cancha_id: 'can-01',
    dia: '2026-12-05',
    hora_inicio: '14:00',
    goles_local: null,
    goles_visitante: null,
    estado: 'programado',
    ...datos,
  };
}

const base = { partido_id: 'par-1', cancha_id: 'can-01', dia: '2026-12-05', hora_inicio: '16:00' };
const codigos = (e: Motivo[]) => e.map((x) => x.codigo);

describe('core/domain/programacion', () => {
  it('una programación en horario y con la cancha libre es válida', () => {
    expect(validarProgramacion(base, [partido()])).toEqual([]);
  });

  it('fuera de la franja de 14 a 18 no se puede', () => {
    expect(codigos(validarProgramacion({ ...base, hora_inicio: '13:00' }, []))).toEqual(['fuera-de-horario']);
    expect(codigos(validarProgramacion({ ...base, hora_inicio: '18:00' }, []))).toEqual(['fuera-de-horario']);
  });

  it('detecta la cancha ocupada a la misma hora; a otra hora no choca', () => {
    const errores = validarProgramacion({ ...base, hora_inicio: '14:00' }, [partido()], () => 'Arsenal 1');
    expect(codigos(errores)).toEqual(['cancha-ocupada']);
    expect(errores[0].texto).toBe('Arsenal 1 ya tiene un partido a las 14:00 ese día.');
    expect(validarProgramacion({ ...base, hora_inicio: '15:00' }, [partido()])).toEqual([]);
  });

  it('no choca con otra cancha, otro día, un suspendido ni consigo mismo', () => {
    const otros = [
      partido({ cancha_id: 'can-02', hora_inicio: '16:00' }),
      partido({ dia: '2026-12-12', hora_inicio: '16:00' }),
      partido({ estado: 'suspendido', hora_inicio: '16:00' }),
      partido({ id: 'par-1', hora_inicio: '16:00' }),
    ];
    expect(validarProgramacion(base, otros)).toEqual([]);
  });

  it('faltan datos', () => {
    expect(codigos(validarProgramacion({ ...base, cancha_id: '', hora_inicio: '' }, []))).toEqual([
      'sin-cancha',
      'sin-hora',
    ]);
  });
});
