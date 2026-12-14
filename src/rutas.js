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
 * @property {boolean} [porTemporada]  muestra la temporada elegida en Temporada, no siempre la actual
 * @property {string} permiso  acción de `puede(...)` necesaria para entrar
 * @property {string} [permisoMenu]  si para aparecer en el menú hace falta otra acción (por ejemplo, solo el cuerpo neutral)
 * @property {() => Promise<{ render: (contenedor: HTMLElement, params: Record<string, string>) => unknown }>} cargar
 */

/** @type {Ruta[]} */
export const rutas = [
  // El inicio incluye el fixture, con acciones distintas según el rol.
  { patron: "inicio", porTemporada: true, titulo: "Inicio", icono: "inicio", menu: true, permiso: "ver:inicio", cargar: () => import("./features/inicio/inicio.js") },
  { patron: "fixture", porTemporada: true, titulo: "Fixture", seccion: "inicio", permiso: "ver:fixture", cargar: () => import("./features/inicio/inicio.js") },
  // Listas de buena fe: la habilitación y las sanciones se ven en la misma lista, por equipo.
  // El delegado ve "Mi equipo" (solo el suyo) y "Rivales" (la información pública de los demás).
  { patron: "lista-buena-fe", porTemporada: true, titulo: "Listas de buena fe", tituloDelegado: "Mi equipo", tituloCorto: "Listas", icono: "lista", menu: true, permiso: "ver:lista-buena-fe", cargar: () => import("./features/lista-buena-fe/lista-buena-fe.js") },
  { patron: "rivales", porTemporada: true, titulo: "Rivales", icono: "equipos", menu: true, permiso: "ver:rivales", cargar: () => import("./features/lista-buena-fe/lista-buena-fe.js") },
  // Habilitaciones (consulta por fecha) no va en el menú: la habilitación se ve en las listas.
  { patron: "habilitaciones", titulo: "Habilitaciones", seccion: "inicio", permiso: "ver:habilitaciones", cargar: () => import("./features/habilitaciones/habilitaciones.js") },
  { patron: "tabla", porTemporada: true, titulo: "Tabla y goleadores", tituloCorto: "Tabla", icono: "tabla", menu: true, permiso: "ver:tabla", cargar: () => import("./features/tabla/tabla.js") },
  // Pases: fuera del menú por ahora (pedido del 04/12/2026). La ruta sigue funcionando.
  { patron: "pases", titulo: "Pases", icono: "pase", permiso: "ver:pases", cargar: () => import("./features/pases/pases.js") },
  // Cuentas del delegado: se entra desde "Mi equipo" (el menú del delegado queda en 5 ítems).
  { patron: "cuentas", titulo: "Cuentas", seccion: "lista-buena-fe", permiso: "ver:cuentas", cargar: () => import("./features/contabilidad/cuentas.js") },
  { patron: "contabilidad", titulo: "Pagos", icono: "dinero", menu: true, permiso: "ver:contabilidad", cargar: () => import("./features/contabilidad/contabilidad.js") },
  // Historial de sanciones: solo el cuerpo neutral. Las acciones siguen en la ficha del jugador y en Equipos.
  { patron: "sanciones", titulo: "Sanciones", icono: "tarjeta", menu: true, permiso: "ver:historial-sanciones", cargar: () => import("./features/sanciones/sanciones.js") },
  { patron: "temporada", titulo: "Temporada", icono: "ajustes", menu: true, permiso: "ver:temporada", permisoMenu: "gestionar:temporada", cargar: () => import("./features/temporada/temporada.js") },
  { patron: "equipos", porTemporada: true, titulo: "Equipos y canchas", icono: "equipos", menu: true, permiso: "ver:equipos", cargar: () => import("./features/equipos/equipos.js") },
  { patron: "usuarios", titulo: "Usuarios", icono: "usuarios", menu: true, permiso: "ver:usuarios", cargar: () => import("./features/usuarios/usuarios.js") },
  // Estatuto y reglamento en PDF, para todos.
  { patron: "documentos", titulo: "Documentos", tituloCorto: "Docs", icono: "documento", menu: true, permiso: "ver:documentos", cargar: () => import("./features/documentos/documentos.js") },
  // Noticias: fuera del MVP. Todos las leen; el cuerpo neutral además las publica. Es la misma pantalla que la del sitio público.
  { patron: "noticias", titulo: "Noticias", icono: "noticia", menu: true, permiso: "ver:noticias", cargar: () => import("./features/publico/noticias.js") },
  { patron: "noticias/:id", titulo: "Noticias", seccion: "noticias", permiso: "ver:noticias", cargar: () => import("./features/publico/noticias.js") },
  { patron: "partidos/:id", titulo: "Legajo del partido", seccion: "fixture", permiso: "ver:partidos", cargar: () => import("./features/partidos/legajo.js") },
  { patron: "jugadores/:id", titulo: "Jugador", permiso: "ver:jugadores", cargar: () => import("./features/jugadores/jugador.js") },
];

/**
 * Sitio público: lo que se ve sin sesión. No usa permisos. Acá no va nada de listas, habilitaciones, sanciones ni deudas.
 * @typedef {Pick<Ruta, 'patron' | 'titulo' | 'seccion' | 'cargar'> & { menu?: string }} RutaPublica  `menu`: texto en el menú
 */

/** @type {RutaPublica[]} */
export const rutasPublicas = [
  { patron: "publico", titulo: "Fixture y resultados", menu: "Partidos", cargar: () => import("./features/publico/partidos.js") },
  { patron: "publico/tabla", titulo: "Tabla y goleadores", menu: "Tabla", cargar: () => import("./features/publico/tabla.js") },
  // De ejemplo: las noticias no entran en el MVP.
  { patron: "publico/noticias", titulo: "Noticias", menu: "Noticias", cargar: () => import("./features/publico/noticias.js") },
  { patron: "publico/noticias/:id", titulo: "Noticias", seccion: "publico/noticias", cargar: () => import("./features/publico/noticias.js") },
];

export const HASH_INICIO = "#/inicio";
export const HASH_PUBLICO = "#/publico";
/** Sin sesión muestra el login; con sesión lleva al inicio. */
export const HASH_ENTRAR = "#/entrar";
