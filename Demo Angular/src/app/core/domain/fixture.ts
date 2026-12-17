/** Utilidades de fechas del fixture. */

/**
 * Suma días a una fecha `aaaa-mm-dd`.
 */
export function sumarDias(iso: string, dias: number): string {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}
