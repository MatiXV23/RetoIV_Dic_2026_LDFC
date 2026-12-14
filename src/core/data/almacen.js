/**
 * Almacén de la demo: todas las colecciones en memoria, persistidas en localStorage.
 * La primera vez (o al reiniciar la demo) se cargan los datos ficticios de `seed/`.
 *
 * Solo lo usan los repositorios de `core/data`. Las pantallas nunca leen esto ni localStorage directo.
 * Todo devuelve Promesas: cuando haya backend, cambia solo esta capa.
 *
 * Nada se borra: no hay `eliminar`. Los registros se anulan con `anular`.
 */

// v11: los movimientos tienen rubro (de qué es el cobro o el pago), para el resumen por rubro.
// Cambiar la versión regenera los datos de la demo.
const PREFIJO = "lsfc-demo:datos:";
const CLAVE = `${PREFIJO}v11`;

/**
 * @typedef {'temporadas' | 'torneos' | 'fechas' | 'canchas' | 'equipos' | 'equiposTemporada' | 'usuarios'
 *   | 'jugadores' | 'inscripciones' | 'pases' | 'partidos' | 'planillas' | 'formularios' | 'sanciones'
 *   | 'cargos' | 'movimientos' | 'cotizaciones' | 'noticias'} Coleccion
 */

/** @type {Record<string, any[]> | null} */
let datos = null;
/** @type {Promise<Record<string, any[]>> | null} */
let cargando = null;
let version = 0;

/** @returns {Promise<Record<string, any[]>>} */
async function cargar() {
  if (datos) return datos;
  cargando ??= (async () => {
    const guardado = leerGuardado();
    if (guardado) return guardado;
    const { generarSeed } = await import("./seed/index.js");
    const nuevo = generarSeed();
    // Los datos de versiones viejas de la demo ya no se leen y ocupan lugar.
    for (const clave of Object.keys(localStorage)) {
      if (clave.startsWith(PREFIJO) && clave !== CLAVE) localStorage.removeItem(clave);
    }
    persistir(nuevo);
    return nuevo;
  })();
  datos = await cargando;
  cargando = null;
  return datos;
}

function leerGuardado() {
  try {
    const texto = localStorage.getItem(CLAVE);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

/** @param {Record<string, any[]>} d */
function persistir(d) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(d));
  } catch (error) {
    console.warn("No se pudo guardar en localStorage; los cambios duran hasta recargar.", error);
  }
}

function cambio() {
  version++;
  if (datos) persistir(datos);
}

/**
 * Número que cambia cada vez que cambian los datos. Sirve para invalidar cálculos cacheados.
 * @returns {number}
 */
export function versionDatos() {
  return version;
}

/**
 * Todos los registros de una colección (copias: modificarlas no cambia nada).
 * @param {Coleccion} coleccion
 * @returns {Promise<any[]>}
 */
export async function listar(coleccion) {
  const d = await cargar();
  return structuredClone(d[coleccion] ?? []);
}

/**
 * @param {Coleccion} coleccion
 * @param {string} id
 * @returns {Promise<any | null>}
 */
export async function obtener(coleccion, id) {
  const d = await cargar();
  const item = (d[coleccion] ?? []).find((x) => x.id === id);
  return item ? structuredClone(item) : null;
}

/**
 * Agrega un registro al final. Si no trae id, se le asigna uno nuevo.
 * @template T
 * @param {Coleccion} coleccion
 * @param {T & { id?: string }} item
 * @returns {Promise<T & { id: string }>}
 */
export async function crear(coleccion, item) {
  const d = await cargar();
  const nuevo = { ...structuredClone(item), id: item.id ?? crypto.randomUUID() };
  (d[coleccion] ??= []).push(nuevo);
  cambio();
  return structuredClone(nuevo);
}

/**
 * Agrega varios registros guardando una sola vez (por ejemplo, todos los partidos de una rueda).
 * @param {Coleccion} coleccion
 * @param {object[]} items
 * @returns {Promise<any[]>} con su id
 */
export async function crearVarios(coleccion, items) {
  const d = await cargar();
  const nuevos = items.map((item) => ({ ...structuredClone(item), id: crypto.randomUUID() }));
  (d[coleccion] ??= []).push(...nuevos);
  cambio();
  return structuredClone(nuevos);
}

/**
 * Cambia campos de un registro.
 * @param {Coleccion} coleccion
 * @param {string} id
 * @param {Record<string, unknown>} cambios
 * @returns {Promise<any>}
 */
export async function actualizar(coleccion, id, cambios) {
  const d = await cargar();
  const item = (d[coleccion] ?? []).find((x) => x.id === id);
  if (!item) throw new Error(`No existe ${coleccion}/${id}`);
  Object.assign(item, structuredClone(cambios), { id });
  cambio();
  return structuredClone(item);
}

/**
 * Anula un registro (nada se borra): queda en el historial con motivo, responsable y fecha.
 * @param {Coleccion} coleccion
 * @param {string} id
 * @param {{ motivo: string, responsable: string }} anulacion
 */
export async function anular(coleccion, id, { motivo, responsable }) {
  return actualizar(coleccion, id, { anulacion: { motivo, responsable, fecha: new Date().toISOString() } });
}

/**
 * Vuelve a los datos ficticios originales. Borra solo los datos de la demo de este navegador.
 * @returns {Promise<void>}
 */
export async function reiniciarDemo() {
  localStorage.removeItem(CLAVE);
  datos = null;
  version++;
  await cargar();
}
