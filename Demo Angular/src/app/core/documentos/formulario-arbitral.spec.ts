import { generarFormularioArbitral } from './formulario-arbitral';

const latin1 = (bytes: Uint8Array): string => {
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
  return out;
};

const crudo = (...args: Parameters<typeof generarFormularioArbitral>) => latin1(generarFormularioArbitral(...args));
const textos = (pdf: string) => [...pdf.matchAll(/\((.*)\) Tj/g)].map(([, t]) => t.replace(/\\([\\()])/g, '$1'));
const veces = (lista: string[], texto: string) => lista.filter((t) => t === texto).length;

describe('core/documentos/formulario-arbitral', () => {
  it('imprime la fecha, la rueda y los dos equipos en una sola hoja', () => {
    const pdf = crudo(10, 'Segunda rueda', 'Equipo Uno', 'Equipo Dos');
    expect([...pdf.matchAll(/\/Type \/Page /g)].length).toBe(1);
    const impresos = textos(pdf);
    expect(veces(impresos, '10')).toBe(1);
    expect(veces(impresos, 'SEGUNDA RUEDA')).toBe(1);
    // Cada equipo va en el resultado y en el encabezado de goles y de amarillas.
    for (const [lado, equipo] of [
      ['LOCATARIO', 'EQUIPO UNO'],
      ['VISITANTE', 'EQUIPO DOS'],
    ]) {
      expect(impresos[impresos.indexOf(lado) + 1]).toBe(equipo);
      expect(veces(impresos, `${lado}: ${equipo}`)).toBe(2);
    }
  });

  it('todo entra en la hoja, con 25 mm libres al pie para firmar', () => {
    const pdf = crudo(1, 'Liguilla', 'Equipo Uno', 'Equipo Dos');
    const cajas = [...pdf.matchAll(/([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+) re [SB]/g)].map((c) =>
      c.slice(1).map(Number),
    );
    const mm = (puntos: number) => (puntos * 25.4) / 72;
    expect(mm(Math.min(...cajas.map(([, y]) => y))) >= 25).toBe(true);
    expect(mm(Math.min(...cajas.map(([x]) => x))) >= 12.9).toBe(true);
    expect(mm(Math.max(...cajas.map(([x, , ancho]) => x + ancho))) <= 216 - 12.9).toBe(true);
  });

  it('la tabla de posiciones del PDF apunta a cada objeto', () => {
    const pdf = crudo(1, 'Liguilla', 'Ñandú (B)', 'Equipo Dos');
    const inicio = Number(pdf.match(/startxref\n(\d+)/)?.[1]);
    expect(pdf.startsWith('xref', inicio)).toBe(true);
    [...pdf.slice(inicio).matchAll(/^(\d{10}) 00000 n/gm)].forEach(([, posicion], i) => {
      expect(pdf.startsWith(`${i + 1} 0 obj`, Number(posicion))).toBe(true);
    });
  });

  it('rechaza un número de fecha que no es entero', () => {
    expect(() => generarFormularioArbitral(NaN, 'Liguilla', 'Equipo Uno', 'Equipo Dos')).toThrow(TypeError);
  });
});
