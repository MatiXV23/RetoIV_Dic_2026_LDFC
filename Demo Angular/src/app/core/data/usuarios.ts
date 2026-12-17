/** Repositorio de usuarios. */

import type { Usuario } from '../domain/modelos';
import { actualizar, crear, listar, obtener } from './almacen';

export function listarUsuarios(): Promise<Usuario[]> {
  return listar('usuarios');
}

export function obtenerUsuario(id: string): Promise<Usuario | null> {
  return obtener('usuarios', id);
}

/** Crea un usuario. Los usuarios los crea la liga (cuerpo neutral). */
export function crearUsuario(datos: Omit<Usuario, 'id'>): Promise<Usuario> {
  return crear('usuarios', datos);
}

export function actualizarUsuario(id: string, cambios: Partial<Omit<Usuario, 'id'>>): Promise<Usuario> {
  return actualizar('usuarios', id, cambios);
}
