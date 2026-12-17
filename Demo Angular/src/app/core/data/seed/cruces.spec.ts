import { fechasTodosContraTodos, generarCruces, invertirLocalia } from './cruces';

describe('core/data/seed/cruces', () => {
  it('con 12 equipos hay 11 fechas de 6 partidos', () => {
    const cruces = generarCruces(12);
    expect(cruces.length).toBe(11);
    expect(cruces.every((fecha) => fecha.length === 6)).toBe(true);
  });

  it('todos juegan contra todos una sola vez', () => {
    const vistos = new Set<string>();
    for (const fecha of generarCruces(12)) {
      const enLaFecha = new Set<number>();
      for (const [a, b] of fecha) {
        const clave = [Math.min(a, b), Math.max(a, b)].join('-');
        expect(vistos.has(clave), `se repite ${clave}`).toBe(false);
        vistos.add(clave);
        expect(!enLaFecha.has(a) && !enLaFecha.has(b), 'un equipo juega dos veces en la misma fecha').toBe(true);
        enLaFecha.add(a);
        enLaFecha.add(b);
      }
    }
    expect(vistos.size).toBe((12 * 11) / 2);
  });

  it('con un número impar, uno queda libre en cada fecha', () => {
    const cruces = generarCruces(5);
    expect(cruces.length).toBe(5);
    expect(cruces.every((fecha) => fecha.length === 2)).toBe(true);
  });

  it('la segunda rueda invierte la localía', () => {
    const primera = generarCruces(4);
    const segunda = invertirLocalia(primera);
    expect(segunda[0][0]).toEqual([primera[0][0][1], primera[0][0][0]]);
  });

  it('las fechas de todos contra todos usan el orden de los equipos y van cada 7 días', () => {
    const fechas = fechasTodosContraTodos(['a', 'b', 'c', 'd'], '2027-04-24');
    expect(fechas.map((f) => f.dia)).toEqual(['2027-04-24', '2027-05-01', '2027-05-08']);
    const cruces = fechas.flatMap((f) => f.partidos.map((p) => [p.local_id, p.visitante_id].sort().join('-')));
    expect(cruces.sort()).toEqual(['a-b', 'a-c', 'a-d', 'b-c', 'b-d', 'c-d']);
  });
});
