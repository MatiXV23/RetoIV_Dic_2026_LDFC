/**
 * Seed: jugadores FICTICIOS (la persona; se mantiene entre temporadas).
 * Nombres combinados al azar y cédulas inventadas con dígito verificador válido.
 * Unos 40 quedan sin inscribir en 2026: sirven para probar "buscar por cédula y reutilizar".
 */

import { digitoVerificador } from '../../domain/cedula';
import type { Jugador } from '../../domain/modelos';
import { crearAzar, pad, sumarDias } from './azar';
import { APELLIDOS, NOMBRES } from './nombres';

export const CANTIDAD_JUGADORES = 700;

const { entero, elegir } = crearAzar(1);
const usadas = new Set<string>();

function cedulaFicticia(): string {
  let base: string;
  do base = String(entero(3_000_000, 6_999_999));
  while (usadas.has(base));
  usadas.add(base);
  return base + digitoVerificador(base);
}

export const jugadores: Jugador[] = Array.from({ length: CANTIDAD_JUGADORES }, (_, i) => ({
  id: `jug-${pad(i + 1, 4)}`,
  cedula: cedulaFicticia(),
  nombre: elegir(NOMBRES),
  apellido: `${elegir(APELLIDOS)} ${elegir(APELLIDOS)}`,
  // Entre 16 y 42 años al inicio de la temporada 2026.
  fecha_nacimiento: sumarDias('1984-01-01', entero(0, 26 * 365)),
}));
