import { generarSeed } from './index';

const { fechas, partidos } = generarSeed();
const fechasLiguilla = fechas.filter((f) => f.torneo_id === 'tor-2026-lg');
const deLaFecha = (id: string) => partidos.filter((p) => p.fecha_id === id);

describe('core/data/seed/liguilla', () => {
  it('la Liguilla de ejemplo tiene 5 fechas de 3 partidos, y cada equipo juega una vez por fecha', () => {
    expect(fechasLiguilla.length).toBe(5);
    for (const f of fechasLiguilla) {
      const equipos = deLaFecha(f.id).flatMap((p) => [p.local_id, p.visitante_id]);
      expect(equipos.length).toBe(6);
      expect(new Set(equipos).size).toBe(6);
    }
  });

  it('los 6 equipos de la Liguilla juegan todos contra todos una sola vez', () => {
    const cruces = fechasLiguilla
      .flatMap((f) => deLaFecha(f.id))
      .map((p) => [p.local_id, p.visitante_id].sort().join('|'));
    expect(new Set(cruces).size).toBe(15);
    expect(new Set(cruces.flatMap((c) => c.split('|'))).size).toBe(6);
  });
});
