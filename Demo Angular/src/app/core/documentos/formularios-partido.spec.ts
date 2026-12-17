import { generarFormularioArbitral } from './formulario-arbitral';
import { generarFormulariosPartido } from './formularios-partido';
import { generarPlanillaJugadores } from './planilla-jugadores';

const latin1 = (bytes: Uint8Array): string => {
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
  return out;
};

const lista = (cantidad: number, apellido: string) =>
  Array.from({ length: cantidad }, (_, i) => ({ numero: i + 1, nombre: 'Jugador', apellido }));
const hojas = (pdf: Uint8Array) =>
  [...latin1(pdf).matchAll(/stream\n([\s\S]*?)\nendstream/g)].map(([, hoja]) => hoja);

describe('core/documentos/formularios-partido', () => {
  it('junta el formulario arbitral y las dos planillas, iguales a los sueltos', () => {
    const locales = lista(65, 'Uno');
    const visitantes = lista(30, 'Dos');
    const juntos = hojas(generarFormulariosPartido(10, 'Liguilla', 'Equipo Uno', locales, 'Equipo Dos', visitantes));
    expect(juntos.length).toBe(1 + 2 + 1);
    expect(juntos).toEqual([
      ...hojas(generarFormularioArbitral(10, 'Liguilla', 'Equipo Uno', 'Equipo Dos')),
      ...hojas(generarPlanillaJugadores(10, 'Equipo Uno', true, locales)),
      ...hojas(generarPlanillaJugadores(10, 'Equipo Dos', false, visitantes)),
    ]);
  });
});
