import { digitoVerificador, esCedulaValida, normalizarCedula } from './cedula';

describe('core/domain/cedula', () => {
  it('normaliza cualquier formato a dígitos', () => {
    expect(normalizarCedula('1.234.567-2')).toBe('12345672');
    expect(normalizarCedula('1234567-2')).toBe('12345672');
    expect(normalizarCedula(' 12345672 ')).toBe('12345672');
  });

  it('calcula el dígito verificador', () => {
    expect(digitoVerificador('1234567')).toBe(2);
    expect(digitoVerificador('4567890')).toBe(5);
    // con menos de 7 dígitos se completa con ceros a la izquierda
    expect(digitoVerificador('987654')).toBe(digitoVerificador('0987654'));
  });

  it('valida la cédula con el dígito verificador', () => {
    expect(esCedulaValida('1.234.567-2')).toBe(true);
    expect(esCedulaValida('12345672')).toBe(true);
    expect(esCedulaValida('1.234.567-8')).toBe(false);
    expect(esCedulaValida('123')).toBe(false);
    expect(esCedulaValida('')).toBe(false);
  });
});
