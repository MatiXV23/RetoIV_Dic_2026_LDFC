/**
 * Metadatos de rutas de la app y del sitio público: una única fuente de verdad para
 * el menú lateral, la barra inferior móvil, los títulos de página y los permisos.
 */

import { equipoDelUsuario } from '../core/auth/permisos';
import type { Usuario } from '../core/domain/modelos';
import type { NombreIcono } from '../shared/ui';

export interface RutaAppMeta {
  patron: string;
  titulo: string;
  tituloDelegado?: string;
  tituloCorto?: string;
  icono?: NombreIcono;
  menu?: boolean;
  seccion?: string;
  porTemporada?: boolean;
  permiso: string;
  permisoMenu?: string;
}

export interface RutaPublicaMeta {
  patron: string;
  titulo: string;
  seccion?: string;
  menu?: string;
}

export const NOMBRE_APP = 'Fútbol Comercial';

export const RUTAS_APP: RutaAppMeta[] = [
  { patron: 'inicio', porTemporada: true, titulo: 'Inicio', icono: 'inicio', menu: true, permiso: 'ver:inicio' },
  { patron: 'fixture', porTemporada: true, titulo: 'Fixture', seccion: 'inicio', permiso: 'ver:fixture' },
  { patron: 'lista-buena-fe', porTemporada: true, titulo: 'Listas de buena fe', tituloDelegado: 'Mi equipo', tituloCorto: 'Listas', icono: 'lista', menu: true, permiso: 'ver:lista-buena-fe' },
  { patron: 'rivales', porTemporada: true, titulo: 'Rivales', icono: 'equipos', menu: true, permiso: 'ver:rivales' },
  { patron: 'habilitaciones', titulo: 'Habilitaciones', seccion: 'inicio', permiso: 'ver:habilitaciones' },
  { patron: 'tabla', porTemporada: true, titulo: 'Tabla y goleadores', tituloCorto: 'Tabla', icono: 'tabla', menu: true, permiso: 'ver:tabla' },
  { patron: 'pases', titulo: 'Pases', icono: 'pase', permiso: 'ver:pases' },
  { patron: 'cuentas', titulo: 'Cuentas', seccion: 'lista-buena-fe', permiso: 'ver:cuentas' },
  { patron: 'contabilidad', titulo: 'Pagos', icono: 'dinero', menu: true, permiso: 'ver:contabilidad' },
  { patron: 'sanciones', titulo: 'Sanciones', icono: 'tarjeta', menu: true, permiso: 'ver:historial-sanciones' },
  { patron: 'temporada', titulo: 'Temporada', icono: 'ajustes', menu: true, permiso: 'ver:temporada', permisoMenu: 'gestionar:temporada' },
  { patron: 'equipos', porTemporada: true, titulo: 'Equipos y canchas', icono: 'equipos', menu: true, permiso: 'ver:equipos' },
  { patron: 'usuarios', titulo: 'Usuarios', icono: 'usuarios', menu: true, permiso: 'ver:usuarios' },
  { patron: 'documentos', titulo: 'Documentos', tituloCorto: 'Docs', icono: 'documento', menu: true, permiso: 'ver:documentos' },
  { patron: 'noticias', titulo: 'Noticias', icono: 'noticia', menu: true, permiso: 'ver:noticias' },
  { patron: 'noticias/:id', titulo: 'Noticias', seccion: 'noticias', permiso: 'ver:noticias' },
  { patron: 'partidos/:id', titulo: 'Legajo del partido', seccion: 'fixture', permiso: 'ver:partidos' },
  { patron: 'jugadores/:id', titulo: 'Jugador', permiso: 'ver:jugadores' },
];

export const RUTAS_PUBLICAS: RutaPublicaMeta[] = [
  { patron: 'publico', titulo: 'Fixture y resultados', menu: 'Partidos' },
  { patron: 'publico/tabla', titulo: 'Tabla y goleadores', menu: 'Tabla' },
  { patron: 'publico/noticias', titulo: 'Noticias', menu: 'Noticias' },
  { patron: 'publico/noticias/:id', titulo: 'Noticias', seccion: 'publico/noticias' },
];

export function tituloDeRuta(ruta: RutaAppMeta, usuario: Usuario | null): string {
  return equipoDelUsuario(usuario) && ruta.tituloDelegado ? ruta.tituloDelegado : ruta.titulo;
}

export function tituloCortoDeRuta(ruta: RutaAppMeta, usuario: Usuario | null): string {
  return equipoDelUsuario(usuario) && ruta.tituloDelegado
    ? ruta.tituloDelegado
    : (ruta.tituloCorto ?? ruta.titulo);
}

export function buscarMetaRutaApp(url: string): RutaAppMeta | undefined {
  const segmentos = url.replace(/^\/?/, '').split('?')[0].split('/').filter(Boolean);
  return RUTAS_APP.find((r) => {
    const partes = r.patron.split('/');
    if (partes.length !== segmentos.length) return false;
    return partes.every((p, i) => p.startsWith(':') || p === segmentos[i]);
  });
}

export function buscarMetaRutaPublica(url: string): RutaPublicaMeta | undefined {
  const segmentos = url.replace(/^\/?/, '').split('?')[0].split('/').filter(Boolean);
  return RUTAS_PUBLICAS.find((r) => {
    const partes = r.patron.split('/');
    if (partes.length !== segmentos.length) return false;
    return partes.every((p, i) => p.startsWith(':') || p === segmentos[i]);
  });
}
