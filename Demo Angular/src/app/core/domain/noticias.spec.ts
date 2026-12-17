import { ordenarNoticias, separarParrafos, validarNoticia } from './noticias';

const valida = {
  titulo: 'Se juega la final',
  categoria: 'Campeonato',
  resumen: 'El sábado en la cancha 1.',
  texto: 'Primer párrafo.\n\nSegundo párrafo.',
};

describe('core/domain/noticias', () => {
  it('una noticia completa no tiene errores', () => {
    expect(validarNoticia(valida)).toEqual([]);
  });

  it('pide título, categoría válida, resumen y texto', () => {
    const errores = validarNoticia({ titulo: '  ', categoria: 'Otra', resumen: '', texto: '\n\n  ' });
    expect(errores.map((e) => e.campo)).toEqual(['titulo', 'categoria', 'resumen', 'texto']);
  });

  it('limita el largo del título y del resumen', () => {
    const errores = validarNoticia({ ...valida, titulo: 'x'.repeat(121), resumen: 'y'.repeat(201) });
    expect(errores.map((e) => e.campo)).toEqual(['titulo', 'resumen']);
  });

  it('una línea en blanco separa los párrafos y se limpian los espacios', () => {
    expect(separarParrafos('  Uno\ncon salto  \n \n\nDos  ')).toEqual(['Uno con salto', 'Dos']);
  });

  it('ordena de la más nueva a la más vieja; el mismo día, la última publicada primero', () => {
    const orden = ordenarNoticias([
      { id: 'a', fecha: '2026-12-01' },
      { id: 'b', fecha: '2026-12-10' },
      { id: 'c', fecha: '2026-12-10' },
    ]);
    expect(orden.map((n) => n.id)).toEqual(['c', 'b', 'a']);
  });
});
