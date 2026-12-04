/**
 * Cédula de identidad uruguaya: normalización y dígito verificador.
 * Acepta `12345678`, `1.234.567-8` o `1234567-8` (Postel).
 */

const PESOS = [2, 9, 8, 7, 6, 3, 4];

/**
 * Deja solo los dígitos.
 * @param {string} texto
 * @returns {string}
 */
export function normalizarCedula(texto) {
  return String(texto ?? "").replace(/\D/g, "");
}

/**
 * Calcula el dígito verificador de la parte base (hasta 7 dígitos).
 * @param {string} base  sin el verificador
 * @returns {number}
 */
export function digitoVerificador(base) {
  const digitos = normalizarCedula(base).padStart(7, "0").split("").map(Number);
  const suma = digitos.reduce((total, d, i) => total + d * PESOS[i], 0);
  return (10 - (suma % 10)) % 10;
}

/**
 * Una cédula es válida si tiene 7 u 8 dígitos (con el verificador) y el verificador coincide.
 * @param {string} texto
 * @returns {boolean}
 */
export function esCedulaValida(texto) {
  const digitos = normalizarCedula(texto);
  if (digitos.length < 7 || digitos.length > 8) return false;
  const base = digitos.slice(0, -1);
  return digitoVerificador(base) === Number(digitos.slice(-1));
}
