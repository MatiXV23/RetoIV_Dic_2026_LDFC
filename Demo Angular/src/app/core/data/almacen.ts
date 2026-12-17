/**
 * Almacén de la demo: todas las colecciones en memoria, persistidas en localStorage.
 * La primera vez (o al reiniciar la demo) se cargan los datos ficticios de `seed/`.
 *
 * Solo lo usan los repositorios de `core/data`. Las pantallas nunca leen esto ni localStorage directo.
 * Todo devuelve Promesas: cuando haya backend, cambia solo esta capa.
 *
 * Nada se borra: no hay `eliminar`. Los registros se anulan con `anular`.
 */

import { signal } from '@angular/core';
import type {
  Cancha,
  Cargo,
  Cotizacion,
  Equipo,
  EquipoTemporada,
  Fecha,
  FormularioArbitral,
  Inscripcion,
  Jugador,
  Movimiento,
  Noticia,
  Partido,
  Pase,
  PlanillaPartido,
  Sancion,
  Temporada,
  Torneo,
  Usuario,
} from '../domain/modelos';

const PREFIJO = 'lsfc-demo:datos:';
const CLAVE = `${PREFIJO}v11`;

export interface Colecciones {
  temporadas: Temporada[];
  torneos: Torneo[];
  fechas: Fecha[];
  canchas: Cancha[];
  equipos: Equipo[];
  equiposTemporada: EquipoTemporada[];
  usuarios: Usuario[];
  jugadores: Jugador[];
  inscripciones: Inscripcion[];
  pases: Pase[];
  partidos: Partido[];
  planillas: PlanillaPartido[];
  formularios: FormularioArbitral[];
  sanciones: Sancion[];
  cargos: Cargo[];
  movimientos: Movimiento[];
  cotizaciones: Cotizacion[];
  noticias: Noticia[];
}

export type Coleccion = keyof Colecciones;
export type RegistroDe<K extends Coleccion> = Colecciones[K][number];

let datos: Colecciones | null = null;
let cargando: Promise<Colecciones> | null = null;
let version = 0;

/** Señal reactiva que se incrementa ante cada escritura o reinicio de la demo. */
export const versionDatosSignal = signal(0);

function tieneLocalStorage(): boolean {
  try {
    return typeof localStorage !== 'undefined';
  } catch {
    return false;
  }
}

async function cargar(): Promise<Colecciones> {
  if (datos) return datos;
  cargando ??= (async () => {
    const guardado = leerGuardado();
    if (guardado) return guardado;
    const { generarSeed } = await import('./seed/index');
    const nuevo = generarSeed();
    if (tieneLocalStorage()) {
      for (const clave of Object.keys(localStorage)) {
        if (clave.startsWith(PREFIJO) && clave !== CLAVE) localStorage.removeItem(clave);
      }
    }
    persistir(nuevo);
    return nuevo;
  })();
  datos = await cargando;
  cargando = null;
  return datos;
}

function leerGuardado(): Colecciones | null {
  if (!tieneLocalStorage()) return null;
  try {
    const texto = localStorage.getItem(CLAVE);
    return texto ? (JSON.parse(texto) as Colecciones) : null;
  } catch {
    return null;
  }
}

function persistir(d: Colecciones): void {
  if (!tieneLocalStorage()) return;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(d));
  } catch (error) {
    console.warn('No se pudo guardar en localStorage; los cambios duran hasta recargar.', error);
  }
}

function cambio(): void {
  version++;
  versionDatosSignal.set(version);
  if (datos) persistir(datos);
}

/** Número que cambia cada vez que cambian los datos. Sirve para invalidar cálculos cacheados. */
export function versionDatos(): number {
  return version;
}

/** Todos los registros de una colección (copias: modificarlas no cambia nada). */
export async function listar<K extends Coleccion>(coleccion: K): Promise<Colecciones[K]> {
  const d = await cargar();
  return structuredClone(d[coleccion] ?? ([] as unknown as Colecciones[K]));
}

export async function obtener<K extends Coleccion>(
  coleccion: K,
  id: string,
): Promise<RegistroDe<K> | null> {
  const d = await cargar();
  const lista = (d[coleccion] ?? []) as RegistroDe<K>[];
  const item = lista.find((x) => x.id === id);
  return item ? structuredClone(item) : null;
}

/** Agrega un registro al final. Si no trae id, se le asigna uno nuevo. */
export async function crear<K extends Coleccion>(
  coleccion: K,
  item: Omit<RegistroDe<K>, 'id'> & { id?: string },
): Promise<RegistroDe<K>> {
  const d = await cargar();
  const nuevo = {
    ...structuredClone(item),
    id: item.id ?? crypto.randomUUID(),
  } as RegistroDe<K>;
  const lista = d[coleccion] as RegistroDe<K>[];
  lista.push(nuevo);
  cambio();
  return structuredClone(nuevo);
}

/** Cambia campos de un registro. */
export async function actualizar<K extends Coleccion>(
  coleccion: K,
  id: string,
  cambios: Partial<RegistroDe<K>>,
): Promise<RegistroDe<K>> {
  const d = await cargar();
  const lista = d[coleccion] as RegistroDe<K>[];
  const item = lista.find((x) => x.id === id);
  if (!item) throw new Error(`No existe ${coleccion}/${id}`);
  Object.assign(item, structuredClone(cambios), { id });
  cambio();
  return structuredClone(item);
}

/** Anula un registro (nada se borra): queda en el historial con motivo, responsable y fecha. */
export async function anular<K extends Coleccion>(
  coleccion: K,
  id: string,
  { motivo, responsable }: { motivo: string; responsable: string },
): Promise<RegistroDe<K>> {
  return actualizar(coleccion, id, {
    anulacion: { motivo, responsable, fecha: new Date().toISOString() },
  } as unknown as Partial<RegistroDe<K>>);
}

/** Vuelve a los datos ficticios originales. Borra solo los datos de la demo de este navegador. */
export async function reiniciarDemo(): Promise<void> {
  if (tieneLocalStorage()) localStorage.removeItem(CLAVE);
  datos = null;
  version++;
  versionDatosSignal.set(version);
  await cargar();
}
