/**
 * Azar con semilla fija para que el seed sea siempre igual (IDs y datos estables).
 * Solo para generar datos ficticios.
 */

export { sumarDias } from '../../domain/fixture';

export interface GeneradorAzar {
  azar: () => number;
  entero: (min: number, max: number) => number;
  elegir: <T>(lista: readonly T[]) => T;
  mezclar: <T>(lista: readonly T[]) => T[];
  probabilidad: (p: number) => boolean;
}

/**
 * Generador mulberry32.
 * @param semilla
 * @returns funciones de azar determinísticas
 */
export function crearAzar(semilla: number): GeneradorAzar {
  let a = semilla >>> 0;
  const azar = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const entero = (min: number, max: number): number => min + Math.floor(azar() * (max - min + 1));
  const elegir = <T>(lista: readonly T[]): T => lista[Math.floor(azar() * lista.length)];
  const mezclar = <T>(lista: readonly T[]): T[] => {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = Math.floor(azar() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  };
  const probabilidad = (p: number): boolean => azar() < p;

  return { azar, entero, elegir, mezclar, probabilidad };
}

/**
 * Número con ceros a la izquierda: `pad(7, 3)` → `007`.
 */
export function pad(n: number, largo: number): string {
  return String(n).padStart(largo, '0');
}
