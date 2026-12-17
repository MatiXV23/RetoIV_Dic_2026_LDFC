import { seguimientoSuspension } from './seguimiento-sanciones';
import type { EstadoPartido, Partido, Sancion } from './modelos';

function partido(dia: string, estado: EstadoPartido = 'jugado'): Partido {
  return {
    id: `par-${dia}`,
    fecha_id: 'f',
    local_id: 'et-1',
    visitante_id: 'et-2',
    cancha_id: null,
    dia,
    hora_inicio: null,
    goles_local: null,
    goles_visitante: null,
    estado,
  };
}

function suspension(datos: Partial<Sancion> = {}): Sancion {
  return {
    id: 'san-1',
    temporada_id: 'tem-2026',
    tipo: 'suspension',
    origen: 'roja',
    jugador_id: 'jug-1',
    inscripcion_id: 'ins-1',
    equipo_temporada_id: 'et-1',
    fechas: 3,
    monto: 0,
    partido_id: 'par-2026-05-02',
    fecha: '2026-05-02',
    observaciones: '',
    cargo_id: null,
    anulacion: null,
    ...datos,
  };
}

const partidos = [
  partido('2026-05-02'), // el que la originó
  partido('2026-05-09'),
  partido('2026-05-16', 'suspendido'),
  partido('2026-05-23'),
  partido('2026-05-30', 'programado'),
  partido('2026-06-06', 'programado'),
];

const ids = (lista: Partido[]) => lista.map((p) => p.id);

describe('core/domain/seguimiento-sanciones', () => {
  it('separa fechas cumplidas, partidos que no cuentan y próximos', () => {
    const s = seguimientoSuspension(suspension(), partidos, '2026-05-28');
    expect(ids(s.cumplidos)).toEqual(['par-2026-05-09', 'par-2026-05-23']);
    expect(ids(s.noCuentan)).toEqual(['par-2026-05-16']);
    expect(s.pendientes).toBe(1);
    expect(ids(s.proximos)).toEqual(['par-2026-05-30']);
    expect(s.sinDia).toBe(0);
  });

  it('cuando no hay partidos con día suficientes, cuenta las fechas sin día', () => {
    const s = seguimientoSuspension(suspension({ fechas: 5 }), partidos, '2026-05-28');
    expect(s.pendientes).toBe(3);
    expect(ids(s.proximos)).toEqual(['par-2026-05-30', 'par-2026-06-06']);
    expect(s.sinDia).toBe(1);
  });

  it('una suspensión cumplida no lista suspendidos posteriores al último cumplido', () => {
    const s = seguimientoSuspension(suspension({ fechas: 1 }), partidos, '2026-06-30');
    expect(ids(s.cumplidos)).toEqual(['par-2026-05-09']);
    expect(ids(s.noCuentan)).toEqual([]);
    expect(s.pendientes).toBe(0);
    expect(s.proximos).toEqual([]);
  });

  it('una anulada no tiene pendientes', () => {
    const anulada = suspension({ anulacion: { motivo: 'Error', responsable: 'usr-1', fecha: '2026-05-03' } });
    const s = seguimientoSuspension(anulada, partidos, '2026-05-10');
    expect(s.pendientes).toBe(0);
    expect(s.proximos).toEqual([]);
  });

  it('una sanción que empieza a correr después de la fecha tiene todas las fechas pendientes', () => {
    const s = seguimientoSuspension(suspension({ fecha: '2026-05-24' }), partidos, '2026-05-20');
    expect(s.pendientes).toBe(3);
    expect(ids(s.cumplidos)).toEqual([]);
  });
});
