/** Repositorio de canchas. */

import type { Cancha } from '../domain/modelos';
import { actualizar, crear, listar } from './almacen';

export function listarCanchas(): Promise<Cancha[]> {
  return listar('canchas');
}

export function crearCancha(nombre: string): Promise<Cancha> {
  return crear('canchas', { nombre: nombre.trim() });
}

export function renombrarCancha(id: string, nombre: string): Promise<Cancha> {
  return actualizar('canchas', id, { nombre: nombre.trim() });
}
