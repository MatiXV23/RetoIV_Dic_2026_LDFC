/**
 * Cruces del fixture por posición sorteada.
 *
 * TODO(C-02): falta la plantilla de cruces que usa la liga. Mientras tanto se usa una plantilla
 * estándar de todos contra todos (método del círculo). Cuando llegue la real, se reemplaza esta función
 * por una tabla fija y el resto de la app no cambia.
 */

/**
 * Genera las fechas de una rueda de todos contra todos.
 * Cada fecha es una lista de cruces `[posicionLocal, posicionVisitante]`.
 * Con un número impar de equipos, en cada fecha uno queda libre (no aparece).
 * @param {number} cantidadEquipos
 * @returns {[number, number][][]}
 */
export function generarCruces(cantidadEquipos) {
  const posiciones = Array.from({ length: cantidadEquipos }, (_, i) => i + 1);
  if (cantidadEquipos % 2 === 1) posiciones.push(0); // 0 = libre
  const n = posiciones.length;
  const fechas = [];
  let ronda = [...posiciones];

  for (let f = 0; f < n - 1; f++) {
    /** @type {[number, number][]} */
    const cruces = [];
    for (let i = 0; i < n / 2; i++) {
      const a = ronda[i];
      const b = ronda[n - 1 - i];
      if (a === 0 || b === 0) continue;
      // Se alterna la localía para que nadie sea local todas las fechas.
      cruces.push(f % 2 === 0 ? [a, b] : [b, a]);
    }
    fechas.push(cruces);
    // El primero queda fijo; el resto rota.
    ronda = [ronda[0], ronda[n - 1], ...ronda.slice(1, n - 1)];
  }
  return fechas;
}

/**
 * La segunda rueda repite los cruces con la localía invertida.
 * @param {[number, number][][]} cruces
 * @returns {[number, number][][]}
 */
export function invertirLocalia(cruces) {
  return cruces.map((fecha) => fecha.map(([local, visitante]) => /** @type {[number, number]} */ ([visitante, local])));
}

/**
 * Suma días a una fecha `aaaa-mm-dd`.
 * @param {string} iso
 * @param {number} dias
 * @returns {string}
 */
export function sumarDias(iso, dias) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}
