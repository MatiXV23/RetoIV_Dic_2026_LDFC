import { generarPlanillaJugadores } from './planilla-jugadores';

const latin1 = (bytes: Uint8Array): string => {
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
  return out;
};

const lista = (cantidad: number) =>
  Array.from({ length: cantidad }, (_, i) => ({ numero: i + 1, nombre: 'Jugador', apellido: `Ejemplo ${i + 1}` }));

/** Textos impresos en cada hoja, en el orden en que se dibujan. */
function textosPorHoja(pdf: Uint8Array): string[][] {
  const crudo = latin1(pdf);
  return [...crudo.matchAll(/stream\n([\s\S]*?)\nendstream/g)].map(([, hoja]) =>
    [...hoja.matchAll(/\((.*)\) Tj/g)].map(([, t]) => t.replace(/\\([\\()])/g, '$1')),
  );
}

const jugadoresDe = (hoja: string[]) => hoja.filter((t) => t.startsWith('JUGADOR EJEMPLO'));

describe('core/documentos/planilla-jugadores', () => {
  it('una lista que entra en una hoja lleva los datos del partido y el resultado juntos', () => {
    const hojas = textosPorHoja(generarPlanillaJugadores(3, 'Equipo Local', true, lista(49)));
    expect(hojas.length).toBe(1);
    expect(hojas[0].includes('FECHA 3')).toBe(true);
    expect(hojas[0].includes('RESULTADO DEL PARTIDO')).toBe(true);
    expect(jugadoresDe(hojas[0]).length).toBe(49);
    expect(hojas[0].some((t) => t.startsWith('Hoja '))).toBe(false);
  });

  it('con varias hojas, los datos van solo en la primera y el resultado solo en la última', () => {
    for (const cantidad of [50, 51, 65, 105, 106, 180]) {
      const hojas = textosPorHoja(generarPlanillaJugadores(3, 'Equipo Local', true, lista(cantidad)));
      expect(hojas.length > 1, `${cantidad} jugadores`).toBe(true);
      hojas.forEach((hoja, i) => {
        const esPrimera = i === 0;
        const esUltima = i === hojas.length - 1;
        for (const dato of ['FECHA 3', 'EQUIPO LOCAL', 'CANCHA', 'FIRMA DEL DELEGADO']) {
          expect(hoja.includes(dato), dato).toBe(esPrimera);
        }
        expect(hoja.includes('RESULTADO DEL PARTIDO')).toBe(esUltima);
        expect(hoja.includes('FIRMA DEL JUGADOR'), 'cada hoja repite el encabezado de la tabla').toBe(true);
        expect(hoja.includes(`Hoja ${i + 1} de ${hojas.length}`)).toBe(true);
        expect(jugadoresDe(hoja).length >= 5, 'ninguna hoja queda casi vacía').toBe(true);
      });
      // No se pierde ni se repite nadie.
      expect(hojas.flatMap(jugadoresDe)).toEqual(lista(cantidad).map((j) => `JUGADOR EJEMPLO ${j.numero}`));
    }
  });

  it('todo entra en la hoja y al final queda lugar para firmar', () => {
    for (let cantidad = 0; cantidad <= 200; cantidad++) {
      const crudo = latin1(generarPlanillaJugadores(1, 'Equipo', false, lista(cantidad)));
      const hojas = crudo.split('endstream').slice(0, -1);
      hojas.forEach((hoja, i) => {
        const bordes = [...hoja.matchAll(/^[\d.-]+ ([\d.-]+) [\d.-]+ [\d.-]+ re S$/gm)].map((b) => Number(b[1]));
        // Debajo del último borde: 10 mm de margen y, en la última hoja, 25 mm más para las firmas.
        const libreMm = (Math.min(...bordes) * 25.4) / 72;
        expect(
          libreMm >= (i === hojas.length - 1 ? 34.9 : 9.9),
          `${cantidad} jugadores, hoja ${i + 1}: ${libreMm} mm`,
        ).toBe(true);
      });
    }
  });

  it('el equipo va en su lado y el del rival queda en blanco', () => {
    const xDelEquipo = (esLocal: boolean) => {
      const crudo = latin1(generarPlanillaJugadores(1, 'Deportivo Ejemplo', esLocal, []));
      return Number(crudo.match(/Tf ([\d.]+) [\d.]+ Td \(DEPORTIVO EJEMPLO\)/)?.[1]);
    };
    const mitad = (216 / 25.4) * 36;
    expect(xDelEquipo(true) < mitad).toBe(true);
    expect(xDelEquipo(false) > mitad).toBe(true);
  });

  it('ordena por número, respeta los saltos y no modifica la lista recibida', () => {
    const jugadores = [
      { numero: 7, nombre: 'Ana', apellido: 'Núñez' },
      { numero: 2, nombre: 'Iván (h)', apellido: 'Kovač' },
    ];
    const [hoja] = textosPorHoja(generarPlanillaJugadores(1, 'Equipo', true, jugadores));
    const i = hoja.indexOf('FIRMA DEL JUGADOR');
    expect(hoja.slice(i + 1, i + 5)).toEqual(['2', 'IVÁN (H) KOVAC', '7', 'ANA NÚÑEZ']);
    expect(jugadores.map((j) => j.numero)).toEqual([7, 2]);
  });

  it('la tabla de posiciones del PDF apunta a cada objeto', () => {
    const crudo = latin1(generarPlanillaJugadores(1, 'Ñandú (B)', true, lista(65)));
    expect(crudo.startsWith('%PDF-1.4')).toBe(true);
    const inicio = Number(crudo.match(/startxref\n(\d+)/)?.[1]);
    expect(crudo.startsWith('xref', inicio)).toBe(true);
    [...crudo.slice(inicio).matchAll(/^(\d{10}) 00000 n/gm)].forEach(([, posicion], i) => {
      expect(crudo.startsWith(`${i + 1} 0 obj`, Number(posicion))).toBe(true);
    });
  });

  it('rechaza un número de fecha que no es entero', () => {
    expect(() => generarPlanillaJugadores(1.5, 'Equipo', true, [])).toThrow(TypeError);
    expect(() => generarPlanillaJugadores('3' as unknown as number, 'Equipo', true, [])).toThrow(TypeError);
  });
});
