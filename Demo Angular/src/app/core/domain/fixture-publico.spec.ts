import { armarFixturePublico } from './fixture-publico';

const equipo = (n: number) => ({
  id: `et-${n}`,
  deuda: 900,
  equipo: { id: `eq-${n}`, nombre: `Equipo ${n}`, iniciales: `E${n}`, escudo: null, delegado: 'Privado' },
});
const partido = (id: string, fechaId: string, datos: Record<string, unknown> = {}) => ({
  id,
  fecha_id: fechaId,
  local_id: 'et-1',
  visitante_id: 'et-2',
  cancha_id: 'can-1',
  dia: '2026-05-02',
  hora_inicio: '14:00',
  goles_local: null,
  goles_visitante: null,
  estado: 'programado',
  ...datos,
});
const base = {
  torneos: [
    { id: 't-2', nombre: 'Clausura', orden: 2 },
    { id: 't-1', nombre: 'Apertura', orden: 1 },
    { id: 't-3', nombre: 'Liguilla', orden: 3 },
  ],
  fechas: [
    { id: 'f-2', torneo_id: 't-1', numero: 2, dia: null },
    { id: 'f-1', torneo_id: 't-1', numero: 1, dia: '2026-05-02' },
    { id: 'f-3', torneo_id: 't-2', numero: 1, dia: null },
  ],
  partidos: [
    partido('p-1', 'f-1', {
      estado: 'jugado',
      goles_local: 2,
      goles_visitante: 1,
      observacionInterna: 'No fijado por deuda',
    }),
    partido('p-2', 'f-2'),
    partido('p-3', 'f-3', { estado: 'sin-programar' }),
  ],
  equipos: [equipo(1), equipo(2)],
  canchas: [{ id: 'can-1', nombre: 'Cancha 1' }],
} as unknown as Parameters<typeof armarFixturePublico>[0];

describe('core/domain/fixture-publico', () => {
  it('publica solo equipos, día, hora, cancha y resultado', () => {
    const [p] = armarFixturePublico(base).ruedas[0].fechas[0].partidos;
    expect(p).toEqual({
      local: { nombre: 'Equipo 1', iniciales: 'E1', escudo: null },
      visitante: { nombre: 'Equipo 2', iniciales: 'E2', escudo: null },
      estado: 'jugado',
      dia: '2026-05-02',
      hora: '14:00',
      cancha: 'Cancha 1',
      resultado: { local: 2, visitante: 1 },
    });
  });

  it('ordena ruedas y fechas, sin las ruedas que no tienen partidos', () => {
    const { ruedas } = armarFixturePublico(base);
    expect(ruedas.map((r) => [r.nombre, r.fechas.map((f) => f.numero)])).toEqual([
      ['Apertura', [1, 2]],
      ['Clausura', [1]],
    ]);
  });

  it('encuentra la próxima fecha y la última con resultados', () => {
    const { proxima, ultima } = armarFixturePublico(base);
    expect(proxima?.id).toBe('f-2');
    expect(ultima?.id).toBe('f-1');
    const vacio = armarFixturePublico({ ...base, partidos: [] });
    expect(vacio).toEqual({ ruedas: [], proxima: null, ultima: null });
  });

  it('un partido suspendido no muestra día ni resultado', () => {
    const { ruedas } = armarFixturePublico({
      ...base,
      partidos: [
        partido('p-1', 'f-1', { estado: 'suspendido', goles_local: 1, goles_visitante: 0 }),
      ] as Parameters<typeof armarFixturePublico>[0]['partidos'],
    });
    const [p] = ruedas[0].fechas[0].partidos;
    expect([p.estado, p.dia, p.hora, p.cancha, p.resultado]).toEqual(['suspendido', null, null, null, null]);
  });
});
