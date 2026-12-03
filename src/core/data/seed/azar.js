/**
 * Azar con semilla fija para que el seed sea siempre igual (IDs y datos estables).
 * Solo para generar datos ficticios.
 */

/**
 * Generador mulberry32.
 * @param {number} semilla
 * @returns {() => number} número entre 0 (incluido) y 1 (excluido)
 */
export function crearAzar(semilla) {
  let a = semilla >>> 0;
  const azar = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /** @param {number} min @param {number} max  ambos incluidos */
  const entero = (min, max) => min + Math.floor(azar() * (max - min + 1));
  /** @template T @param {T[]} lista @returns {T} */
  const elegir = (lista) => lista[Math.floor(azar() * lista.length)];
  /** @template T @param {T[]} lista @returns {T[]} copia mezclada */
  const mezclar = (lista) => {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(azar() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  };
  /** @param {number} p */
  const probabilidad = (p) => azar() < p;

  return { azar, entero, elegir, mezclar, probabilidad };
}

/**
 * Suma días a una fecha `aaaa-mm-dd`.
 * @param {string} iso
 * @param {number} dias
 * @returns {string}
 */
export function sumarDias(iso, dias) {
  const [a, m, d] = iso.split("-").map(Number);
  const fecha = new Date(Date.UTC(a, m - 1, d + dias));
  return fecha.toISOString().slice(0, 10);
}

/**
 * Número con ceros a la izquierda: `pad(7, 3)` → `007`.
 * @param {number} n
 * @param {number} largo
 */
export function pad(n, largo) {
  return String(n).padStart(largo, "0");
}
