/**
 * Sesión SIMULADA: en la demo se elige un usuario de una lista, sin contraseña.
 * Cuando haya backend, esto se reemplaza por autenticación real.
 */

import { computed, Injectable, signal } from '@angular/core';
import { obtenerUsuario } from '../data/usuarios';
import type { Usuario } from '../domain/modelos';

const CLAVE = 'lsfc-demo:sesion';

function tieneLocalStorage(): boolean {
  try {
    return typeof localStorage !== 'undefined';
  } catch {
    return false;
  }
}

const usuarioSignal = signal<Usuario | null>(null);

/** Recupera la sesión guardada, si hay. */
export async function restaurarSesion(): Promise<Usuario | null> {
  const id = tieneLocalStorage() ? localStorage.getItem(CLAVE) : null;
  const encontrado = id ? await obtenerUsuario(id) : null;
  usuarioSignal.set(encontrado);
  if (!encontrado && tieneLocalStorage()) localStorage.removeItem(CLAVE);
  return encontrado;
}

export async function iniciarSesion(usuarioId: string): Promise<Usuario | null> {
  const encontrado = await obtenerUsuario(usuarioId);
  usuarioSignal.set(encontrado);
  if (encontrado && tieneLocalStorage()) localStorage.setItem(CLAVE, usuarioId);
  return encontrado;
}

export function cerrarSesion(): void {
  usuarioSignal.set(null);
  if (tieneLocalStorage()) localStorage.removeItem(CLAVE);
}

export function usuarioActual(): Usuario | null {
  return usuarioSignal();
}

@Injectable({ providedIn: 'root' })
export class SesionService {
  readonly usuario = usuarioSignal;
  readonly autenticado = computed(() => this.usuario() !== null);

  restaurarSesion(): Promise<Usuario | null> {
    return restaurarSesion();
  }

  iniciarSesion(usuarioId: string): Promise<Usuario | null> {
    return iniciarSesion(usuarioId);
  }

  cerrarSesion(): void {
    cerrarSesion();
  }

  usuarioActual(): Usuario | null {
    return usuarioActual();
  }
}
