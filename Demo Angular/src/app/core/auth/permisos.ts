/**
 * Permisos centralizados. Ninguna pantalla compara strings de rol: todas preguntan `puede(...)`.
 * La matriz de permisos por rol está en docs/02-mvp.md (Roles y permisos).
 */

import type { Usuario } from '../domain/modelos';

export const ROL_CUERPO_NEUTRAL = 'cuerpo-neutral' as const;
export const ROL_DELEGADO = 'delegado' as const;

const PARA_TODOS = new Set<string>([
  'ver:inicio',
  'ver:fixture',
  'ver:partidos',
  'ver:tabla',
  'ver:sanciones',
  'ver:habilitaciones',
  'ver:jugadores',
  'ver:lista-buena-fe',
  'ver:pases',
  'ver:temporada',
  'ver:documentos',
  'ver:noticias',
  'reiniciar:demo',
]);

const SOLO_CUERPO_NEUTRAL = new Set<string>([
  'ver:equipos',
  'ver:usuarios',
  'ver:movimientos',
  'ver:contabilidad',
  'ver:historial-sanciones',
  'gestionar:temporada',
  'gestionar:fixture',
  'gestionar:equipos',
  'gestionar:usuarios',
  'gestionar:sanciones',
  'gestionar:contabilidad',
  'gestionar:pases',
  'cargar:formulario-arbitral',
  'validar:inscripcion',
  'validar:lista-buena-fe',
  'publicar:noticias',
]);

const SOBRE_SU_EQUIPO = new Set<string>([
  'inscribir:jugador',
  'cargar:planilla',
  'ver:datos-personales',
  'ver:deuda',
]);

const SOLO_DELEGADOS = new Set<string>(['ver:rivales', 'ver:cuentas']);

const SOLO_DELEGADO_DEL_EQUIPO = new Set<string>([
  'solicitar:pase',
  'presentar:documentacion',
]);

export function puede(
  usuario: Usuario | null,
  accion: string,
  recurso: { equipo_id?: string | null } = {},
): boolean {
  if (!usuario) return false;
  const esCuerpoNeutral = usuario.rol === ROL_CUERPO_NEUTRAL;
  const esSuEquipo =
    usuario.rol === ROL_DELEGADO && !!recurso.equipo_id && recurso.equipo_id === usuario.equipo_id;

  if (PARA_TODOS.has(accion)) return true;
  if (SOLO_CUERPO_NEUTRAL.has(accion)) return esCuerpoNeutral;
  if (SOBRE_SU_EQUIPO.has(accion)) return esCuerpoNeutral || esSuEquipo;
  if (SOLO_DELEGADO_DEL_EQUIPO.has(accion)) return esSuEquipo;
  if (SOLO_DELEGADOS.has(accion)) return usuario.rol === ROL_DELEGADO;

  console.warn(`Permiso desconocido: ${accion}`);
  return false;
}

export function nombreRol(usuario: Usuario): string {
  return usuario.rol === ROL_CUERPO_NEUTRAL ? 'Cuerpo neutral' : 'Delegado';
}

export function equipoDelUsuario(usuario: Usuario | null): string | null {
  return usuario?.rol === ROL_DELEGADO ? usuario.equipo_id : null;
}

export function agruparPorRol(usuarios: Usuario[]): {
  cuerpoNeutral: Usuario[];
  delegados: Usuario[];
} {
  return {
    cuerpoNeutral: usuarios.filter((u) => u.rol === ROL_CUERPO_NEUTRAL),
    delegados: usuarios.filter((u) => u.rol === ROL_DELEGADO),
  };
}
