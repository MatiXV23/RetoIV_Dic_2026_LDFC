/**
 * Cruces de todos contra todos (método del círculo), solo para fabricar el fixture ficticio del seed.
 * La app no arma cruces: el cuerpo neutral los sortea fuera del sistema y carga cada fecha y partido a mano.
 */

import { sumarDias } from "../../domain/fixture.js";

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
 * Fechas de una rueda de todos contra todos, con los equipos en el orden dado y una fecha por semana.
 * @param {string[]} equiposEnOrden  ids de EquipoTemporada; el primero ocupa el lugar 1 de los cruces
 * @param {string} primerDia  día de la fecha 1
 * @returns {{ numero: number, dia: string, partidos: { local_id: string, visitante_id: string }[] }[]}
 */
export function fechasTodosContraTodos(equiposEnOrden, primerDia) {
  return generarCruces(equiposEnOrden.length).map((partidos, i) => ({
    numero: i + 1,
    dia: sumarDias(primerDia, i * 7),
    partidos: partidos.map(([local, visitante]) => ({ local_id: equiposEnOrden[local - 1], visitante_id: equiposEnOrden[visitante - 1] })),
  }));
}
