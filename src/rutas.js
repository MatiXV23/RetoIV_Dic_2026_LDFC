/**
 * ZONA COMPARTIDA: una línea por feature. Se agregan, no se reordenan.
 * El orden de las que tienen `menu: true` es el orden del menú; en mobile, las 4 primeras van en la
 * barra inferior y el resto en "Más".
 */

/**
 * @typedef {Object} Ruta
 * @property {string} patron  por ejemplo `partidos/:id`
 * @property {string} titulo
 * @property {string} [tituloDelegado]  si el delegado lo ve con otro nombre
 * @property {string} [tituloCorto]  para la barra inferior de mobile, si el título no entra
 * @property {import('./shared/ui/icono.js').NombreIcono} [icono]
 * @property {boolean} [menu]  aparece en el menú
 * @property {string} [seccion]  patrón del ítem del menú que se marca como activo (para rutas de detalle)
 * @property {string} permiso  acción de `puede(...)` necesaria para entrar
 * @property {() => Promise<{ render: (contenedor: HTMLElement, params: Record<string, string>) => unknown }>} cargar
 */

/** @type {Ruta[]} */
export const rutas = [
  { patron: "inicio", titulo: "Inicio", icono: "inicio", menu: true, permiso: "ver:inicio", cargar: () => import("./features/inicio/inicio.js") },
  { patron: "fixture", titulo: "Fixture", icono: "calendario", menu: true, permiso: "ver:fixture", cargar: () => import("./features/fixture/fixture.js") },
  { patron: "lista-buena-fe", titulo: "Lista de buena fe", tituloDelegado: "Mi equipo", tituloCorto: "Lista", icono: "lista", menu: true, permiso: "ver:lista-buena-fe", cargar: () => import("./features/lista-buena-fe/lista-buena-fe.js") },
  { patron: "habilitaciones", titulo: "Habilitaciones", tituloCorto: "Habilitados", icono: "check-circulo", menu: true, permiso: "ver:habilitaciones", cargar: () => import("./features/habilitaciones/habilitaciones.js") },
  { patron: "tabla", titulo: "Tabla y goleadores", icono: "tabla", menu: true, permiso: "ver:tabla", cargar: () => import("./features/tabla/tabla.js") },
  { patron: "sanciones", titulo: "Sanciones", icono: "tarjeta", menu: true, permiso: "ver:sanciones", cargar: () => import("./features/sanciones/sanciones.js") },
  { patron: "pases", titulo: "Pases", icono: "pase", menu: true, permiso: "ver:pases", cargar: () => import("./features/pases/pases.js") },
  { patron: "contabilidad", titulo: "Contabilidad", tituloDelegado: "Deuda", icono: "dinero", menu: true, permiso: "ver:contabilidad", cargar: () => import("./features/contabilidad/contabilidad.js") },
  { patron: "temporada", titulo: "Temporada", icono: "ajustes", menu: true, permiso: "ver:temporada", cargar: () => import("./features/temporada/temporada.js") },
  { patron: "equipos", titulo: "Equipos y canchas", icono: "equipos", menu: true, permiso: "ver:equipos", cargar: () => import("./features/equipos/equipos.js") },
  { patron: "usuarios", titulo: "Usuarios", icono: "usuarios", menu: true, permiso: "ver:usuarios", cargar: () => import("./features/usuarios/usuarios.js") },
  { patron: "partidos/:id", titulo: "Legajo del partido", seccion: "fixture", permiso: "ver:partidos", cargar: () => import("./features/partidos/legajo.js") },
  { patron: "jugadores/:id", titulo: "Jugador", permiso: "ver:jugadores", cargar: () => import("./features/jugadores/jugador.js") },
];

export const HASH_INICIO = "#/inicio";
