/** Reglas del alta y la edición de equipos. */

import type { Equipo, Motivo } from './modelos';

export interface DatosEquipo {
  nombre: string;
  iniciales: string;
}

/**
 * @param otros los demás equipos de la liga, de cualquier temporada
 */
export function validarEquipo({ nombre, iniciales }: DatosEquipo, otros: readonly Pick<Equipo, 'nombre'>[]): Motivo[] {
  const errores: Motivo[] = [];
  const comparable = (texto: string): string =>
    texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();
  if (!nombre.trim()) {
    errores.push({ codigo: 'sin-nombre', texto: 'Escribí el nombre del equipo.' });
  } else if (otros.some((e) => comparable(e.nombre) === comparable(nombre))) {
    errores.push({
      codigo: 'repetido',
      texto: `Ya hay un equipo que se llama "${nombre.trim()}". Usá otro nombre.`,
    });
  }
  if (!iniciales.trim()) {
    errores.push({ codigo: 'sin-iniciales', texto: 'Escribí las iniciales, hasta 4 letras.' });
  }
  return errores;
}
