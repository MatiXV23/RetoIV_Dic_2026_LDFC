/**
 * ZONA COMPARTIDA: qué entra en el MVP en cada pantalla, para el botón "MVP".
 * Sale de docs/historias-de-usuario.md: si cambia una historia, se cambia acá también.
 *
 * Cada pantalla tiene puntos. Un punto con `selector` se señala sobre la pantalla con su número; si el elemento no
 * está a la vista (otro rol, otra pestaña), el punto queda solo en la lista, con su `pista`.
 * - mvp: entra en el MVP.
 * - fuera: está en la demo, pero el MVP sale sin esto.
 * - expansion: lo que se recomienda sumar después del MVP (puede estar ya en la demo o no).
 */

/** @typedef {'mvp' | 'fuera' | 'expansion'} EstadoMvp */
/** @typedef {'cuerpo-neutral' | 'delegado' | 'publico'} Publico */

/**
 * @typedef {Object} PuntoMvp
 * @property {string} titulo
 * @property {EstadoMvp} estado
 * @property {string[]} historias  IDs de docs/historias-de-usuario.md
 * @property {string} texto
 * @property {string} [selector]  el elemento de la pantalla que explica
 * @property {string} [pista]  cómo verlo si no está a la vista
 * @property {Publico[]} [para]  si falta, para todos
 */

/**
 * @typedef {Object} PantallaMvp
 * @property {string} titulo
 * @property {string} resumen
 * @property {PuntoMvp[]} puntos
 */

export const URL_HISTORIAS = "https://github.com/MatiXV23/RetoIV_Dic_2026_LDFC/blob/main/docs/historias-de-usuario.md";

/** El buscador va arriba en todas las pantallas con sesión. @type {PuntoMvp} */
const BUSCADOR = {
  titulo: "Buscador de jugadores",
  estado: "mvp",
  historias: ["HAB-01"],
  texto: "Por nombre, número o cédula. Dice enseguida si el jugador está habilitado y, si no, por qué.",
  selector: ".l-header__buscador",
  para: ["cuerpo-neutral", "delegado"],
};

/** @type {Record<string, PantallaMvp>} */
export const PANTALLAS = {
  inicio: {
    titulo: "Inicio y fixture",
    resumen: "El fixture con la próxima fecha primero. Desde acá se llega al legajo de cada partido.",
    puntos: [
      { titulo: "Las ruedas de la temporada", estado: "mvp", historias: ["FIX-03"], texto: "Apertura, Clausura y Liguilla, con la rueda en curso elegida al entrar.", selector: ".f-inicio__controles" },
      { titulo: "La próxima fecha, primero", estado: "mvp", historias: ["FIX-03"], texto: "Abierta y destacada; las demás quedan plegadas.", selector: ".ui-plegable--destacado" },
      { titulo: "Tocá un partido para ver su legajo", estado: "mvp", historias: ["LEG-01"], texto: "Todo lo del partido en una pantalla: alertas, planillas y formulario arbitral.", selector: ".ui-plegable--destacado .ui-partido__cuerpo--link" },
      { titulo: "Programar o suspender", estado: "mvp", historias: ["FIX-02"], texto: "Cancha, día y hora de cada partido, desde los tres puntos.", selector: ".ui-plegable--destacado .ui-partido__accion", para: ["cuerpo-neutral"] },
      BUSCADOR,
      { titulo: "Avisar choques de cancha", estado: "expansion", historias: ["FIX-02"], texto: "Avisar si dos partidos caen en la misma cancha, día y hora.", para: ["cuerpo-neutral"] },
      { titulo: "Destacar el partido de tu equipo", estado: "expansion", historias: ["FIX-03"], texto: "Que el delegado encuentre su partido sin buscarlo.", para: ["delegado"] },
      { titulo: "Aviso por WhatsApp o correo", estado: "fuera", historias: ["FIX-06"], texto: "Cuando cambia la programación de un partido. No está en la demo." },
      { titulo: "Sorteo en la app", estado: "fuera", historias: ["FIX-07"], texto: "El sorteo de posiciones y el semanal de cancha se siguen haciendo a mano. No está en la demo." },
    ],
  },

  "lista-buena-fe": {
    titulo: "Listas de buena fe",
    resumen: "La lista anual de cada equipo, con la habilitación y la sanción de cada jugador.",
    puntos: [
      { titulo: "Cuentas del equipo", estado: "mvp", historias: ["PAG-06", "PAG-07"], texto: "Lo que debe el equipo, lo que ya pagó y el resumen de la caja de la liga por rubro.", selector: ".f-lista-buena-fe__cuentas", para: ["delegado"], pista: "Aparece en «Mi equipo»." },
      { titulo: "Un equipo o todos", estado: "mvp", historias: ["LBF-05"], texto: "El cuerpo neutral ve la lista de un equipo o de todos juntos.", selector: ".f-lista-buena-fe__equipo", para: ["cuerpo-neutral"] },
      { titulo: "Habilitación y sanción de cada jugador", estado: "mvp", historias: ["LBF-05", "HAB-02"], texto: "Se calcula sola para el próximo partido del equipo, con el motivo si no está habilitado.", selector: ".f-lista-buena-fe__lista" },
      { titulo: "Inscribir jugador", estado: "mvp", historias: ["LBF-01"], texto: "Nombre, cédula, número y cupo. La cuota de inscripción queda como cargo.", selector: ".l-pagina__acciones", pista: "El delegado lo ve en «Mi equipo»." },
      { titulo: "Documentos para validar", estado: "mvp", historias: ["LBF-03", "LBF-04"], texto: "El delegado avisa qué entregó; el cuerpo neutral valida cédula, foto y firma.", selector: ".f-lista-buena-fe__validacion", pista: "Elegí un equipo para verlo." },
      { titulo: "Buscar, filtrar y ordenar", estado: "expansion", historias: ["LBF-05"], texto: "Está en la demo, pero el MVP puede salir con la lista sola.", selector: ".f-lista-buena-fe__filtros" },
      { titulo: "Validar la lista entera", estado: "expansion", historias: ["LBF-04"], texto: "Validar todo de una vez y avisar quién quedó habilitado. Está en la demo.", para: ["cuerpo-neutral"] },
      { titulo: "Bajar la planilla desde la lista", estado: "expansion", historias: ["LEG-05"], texto: "El delegado baja su planilla para firmar sin entrar al partido. Está en la demo.", selector: '[data-accion="descargar-planilla"]', para: ["delegado"] },
      { titulo: "Cupos, pena externa y plazo", estado: "fuera", historias: ["LBF-02"], texto: "La demo los controla al inscribir; en el MVP los revisa el cuerpo neutral." },
      { titulo: "Descartados, bajas y carné", estado: "fuera", historias: ["LBF-06", "LBF-07", "LBF-08"], texto: "Marcar descartado está en la demo; la baja con arancel y el carné, no." },
    ],
  },

  rivales: {
    titulo: "Rivales",
    resumen: "Lo que el delegado puede ver de los otros equipos.",
    puntos: [
      { titulo: "Arranca por el próximo rival", estado: "mvp", historias: ["ACC-02"], texto: "Se puede elegir cualquier otro equipo.", selector: ".f-lista-buena-fe__equipo" },
      { titulo: "Solo lo público", estado: "mvp", historias: ["ACC-02"], texto: "Nombre, número, habilitación y sanción. Sin cédula ni el motivo de no habilitado.", selector: ".f-lista-buena-fe__lista" },
      { titulo: "Buscar y filtrar", estado: "expansion", historias: ["LBF-05"], texto: "Comodidad que el MVP puede dejar para después.", selector: ".f-lista-buena-fe__filtros" },
    ],
  },

  cuentas: {
    titulo: "Cuentas del equipo",
    resumen: "La transparencia en dinero que pidieron los delegados (PE-2).",
    puntos: [
      { titulo: "Mi equipo o la liga", estado: "mvp", historias: ["PAG-06", "PAG-07"], texto: "Dos vistas en la misma pantalla, para no sumar ítems al menú del delegado.", selector: ".f-cuentas .ui-segmentos" },
      { titulo: "Lo que debe y lo que pagó", estado: "mvp", historias: ["PAG-06"], texto: "Cada cargo del equipo y de sus jugadores, con sus pagos. Lo pendiente cuenta para la habilitación.", selector: ".f-cuentas__balance", pista: "Elegí «Mi equipo»." },
      { titulo: "La caja de la liga por rubro", estado: "mvp", historias: ["PAG-07"], texto: "Totales de cobros y pagos por rubro y período, sin el detalle de cada asiento. El nivel de detalle lo define la Liga (C-21).", selector: ".f-cuentas__grupos", pista: "Elegí «La liga» arriba." },
      { titulo: "Recibo numerado", estado: "fuera", historias: ["PAG-08"], texto: "El recibo de cada cobro. No está en la demo." },
      { titulo: "Pagar en línea", estado: "fuera", historias: ["PAG-10"], texto: "No está en la demo." },
    ],
  },

  tabla: {
    titulo: "Tabla y goleadores",
    resumen: "Se calculan solas con los formularios arbitrales.",
    puntos: [
      { titulo: "Temporada o cada rueda", estado: "mvp", historias: ["TAB-01"], texto: "La tabla de la temporada entera o de cada rueda.", selector: ".l-main .ui-segmentos" },
      { titulo: "Posiciones", estado: "mvp", historias: ["TAB-01"], texto: "Posición, escudo, equipo, PJ, DIF y PTS, como en las piezas de la liga.", selector: ".l-pagina__seccion:has(.ui-lista-tabla--compacta)" },
      { titulo: "Goleadores", estado: "mvp", historias: ["TAB-02"], texto: "Salen de los goles del formulario arbitral.", selector: ".l-pagina__seccion:has(.ui-lista-tabla--compacta) + .l-pagina__seccion" },
      { titulo: "PG, PE, PP, GF y GC en escritorio", estado: "expansion", historias: ["TAB-01"], texto: "Columnas extra que ya muestra la demo en pantallas anchas." },
      { titulo: "Desempates del reglamento", estado: "fuera", historias: ["TAB-03"], texto: "La demo ordena por diferencia de gol y goles a favor. Falta confirmar el orden oficial (C-27).", selector: ".f-tabla__nota" },
      { titulo: "Tabla de fair play", estado: "fuera", historias: ["TAB-04"], texto: "Las tarjetas de cada equipo. Está en la demo, con un orden provisorio.", selector: ".f-tabla__fair-play", pista: "Está debajo de los goleadores." },
      { titulo: "Liguilla automática", estado: "fuera", historias: ["TAB-05"], texto: "Armar la Liguilla con los clasificados. No está en la demo." },
    ],
  },

  contabilidad: {
    titulo: "Pagos",
    resumen: "La caja de la liga y lo que deben los equipos. Solo el cuerpo neutral.",
    puntos: [
      { titulo: "Registrar cobro y pago", estado: "mvp", historias: ["PAG-02", "PAG-03"], texto: "Cada movimiento con fecha, responsable, concepto, rubro y monto. Cobrar un cargo actualiza la habilitación.", selector: ".l-pagina__acciones" },
      { titulo: "Movimientos o cargos", estado: "mvp", historias: ["PAG-01"], texto: "Los cargos salen solos de inscripciones, pases y multas; también se cargan a mano.", selector: ".l-main .ui-segmentos" },
      { titulo: "Totales", estado: "mvp", historias: ["PAG-03"], texto: "Cobros, pagos y saldo de caja, o lo que falta cobrar.", selector: ".f-contabilidad__balance" },
      { titulo: "Cada movimiento, con su rubro", estado: "mvp", historias: ["PAG-03", "PAG-05"], texto: "Tocá uno para ver el detalle o borrarlo si se cargó por error.", selector: ".l-main .ui-lista-tabla" },
      { titulo: "Anular en vez de borrar", estado: "expansion", historias: ["PAG-05", "HIS-01"], texto: "La demo anula con motivo, quién y cuándo. En el MVP alcanza con borrar." },
      { titulo: "Cobros parciales", estado: "expansion", historias: ["PAG-02"], texto: "Pagar un cargo en partes. Está en la demo." },
      { titulo: "Recibo y balance exportable", estado: "fuera", historias: ["PAG-08", "PAG-09"], texto: "Recibo numerado y balance anual en PDF o Excel. No están en la demo." },
    ],
  },

  sanciones: {
    titulo: "Sanciones",
    resumen: "El historial de sanciones, para responder rápido al Tribunal de Penas.",
    puntos: [
      { titulo: "Todas, por equipo o por jugador", estado: "mvp", historias: ["SAN-07"], texto: "Las sanciones de la temporada con su jugador o equipo.", selector: ".l-main .ui-segmentos" },
      { titulo: "Estado de cada sanción", estado: "mvp", historias: ["SAN-03", "SAN-07"], texto: "Vigente o cumplida: las fechas se descuentan solas a medida que el equipo juega.", selector: ".l-main .ui-lista-tabla" },
      { titulo: "Todas las temporadas y más filtros", estado: "expansion", historias: ["SAN-07"], texto: "Filtrar por tipo, estado y temporada. Está en la demo.", selector: ".f-sanciones__mas-filtros" },
      { titulo: "La suspensión sigue al jugador", estado: "fuera", historias: ["SAN-04"], texto: "Que pase a la temporada siguiente y a su nuevo equipo. Importa recién desde la segunda temporada." },
    ],
  },

  temporada: {
    titulo: "Temporada",
    resumen: "Cómo se arma la temporada, a mano, como se decide cada año.",
    puntos: [
      { titulo: "Crear una temporada", estado: "mvp", historias: ["FIX-01"], texto: "Con o sin los equipos de la anterior.", selector: '[data-accion="crear-temporada"]' },
      { titulo: "Temporada que estás viendo", estado: "mvp", historias: ["FIX-05"], texto: "Elegís qué temporada ver; las anteriores se consultan sin poder modificarlas.", selector: ".f-temporada__elegir .ui-campo" },
      { titulo: "Ruedas, fechas y partidos", estado: "mvp", historias: ["FIX-01"], texto: "Se cargan a mano: el formato cambia cada año.", selector: ".f-temporada > .l-pagina__seccion" },
      { titulo: "Fechas clave", estado: "fuera", historias: ["FIX-04"], texto: "Día de pases e inicio de la Liguilla, el último día para inscribir.", selector: ".f-temporada > .l-pagina__seccion + .l-pagina__seccion" },
      { titulo: "Valores de la UM y la UR", estado: "mvp", historias: ["PAG-04"], texto: "Cada cobro usa el valor vigente ese día.", selector: ".f-temporada > details.ui-plegable" },
      { titulo: "Anular en vez de quitar", estado: "expansion", historias: ["FIX-01"], texto: "Que lo quitado quede anulado y no se pueda quitar lo que ya tiene partidos jugados." },
      { titulo: "Reglamento de cada temporada", estado: "fuera", historias: ["HIS-05"], texto: "Saber qué versión del reglamento rige cada año. No está en la demo." },
    ],
  },

  equipos: {
    titulo: "Equipos y canchas",
    resumen: "Quién juega la temporada y dónde.",
    puntos: [
      { titulo: "Equipos de la temporada", estado: "mvp", historias: ["EQU-01"], texto: "Alta y edición de cada equipo, con su delegado.", selector: ".l-main .l-pagina__seccion" },
      { titulo: "Dar de baja un equipo", estado: "expansion", historias: ["EQU-01"], texto: "Durante la temporada, con el motivo y conservando sus partidos (C-28). Está en los tres puntos." },
      { titulo: "Multar o sancionar al cuerpo técnico", estado: "mvp", historias: ["SAN-05"], texto: "Desde los tres puntos de cada equipo.", selector: '[data-accion="opciones-equipo"]' },
      { titulo: "Canchas", estado: "mvp", historias: ["EQU-02"], texto: "Para programar los partidos en ellas.", selector: ".l-main .l-pagina__seccion + .l-pagina__seccion" },
      { titulo: "Ingreso de un equipo nuevo", estado: "fuera", historias: ["EQU-03"], texto: "Con su pago y la aprobación de la asamblea." },
    ],
  },

  usuarios: {
    titulo: "Usuarios",
    resumen: "Quién entra a la app.",
    puntos: [
      { titulo: "Crear usuario", estado: "mvp", historias: ["ACC-04"], texto: "Del cuerpo neutral o delegado de un equipo.", selector: ".l-pagina__acciones" },
      { titulo: "Cuerpo neutral y delegados", estado: "mvp", historias: ["ACC-04"], texto: "Cada rol ve solo lo que le corresponde.", selector: ".l-main .l-pagina__seccion" },
      { titulo: "Entrar con contraseña", estado: "mvp", historias: ["ACC-01"], texto: "En la demo el acceso es simulado: se elige el rol sin contraseña." },
      { titulo: "Editar y quitar el acceso", estado: "expansion", historias: ["ACC-04"], texto: "A quien deja el cargo, conservando lo que cargó." },
      { titulo: "Copias de respaldo", estado: "fuera", historias: ["ACC-05"], texto: "Copias automáticas de los datos. No está en la demo." },
    ],
  },

  documentos: {
    titulo: "Documentos",
    resumen: "El estatuto y el reglamento.",
    puntos: [
      { titulo: "Estatuto y reglamento", estado: "fuera", historias: ["HIS-03"], texto: "Verlos y descargarlos sin pedirlos. Útil, pero el MVP sale sin esto.", selector: ".f-documentos__lista" },
    ],
  },

  noticias: {
    titulo: "Noticias",
    resumen: "Toda la sección queda fuera del MVP. Está en la demo para mostrar cómo quedaría.",
    puntos: [
      { titulo: "Leer las noticias desde la app", estado: "fuera", historias: ["PUB-03"], texto: "Todos los que entran las ven en el menú, las mismas que en el sitio público.", selector: ".f-publico__noticias" },
      { titulo: "Publicar noticias", estado: "fuera", historias: ["PUB-03"], texto: "Solo el cuerpo neutral: título, categoría, resumen y texto. Se ve enseguida en la app y en el sitio público.", selector: '.f-publico__lista [data-accion="publicar"]', para: ["cuerpo-neutral"] },
      { titulo: "Una imagen por noticia", estado: "expansion", historias: ["PUB-03"], texto: "Adicional a las noticias. En la demo solo las de ejemplo traen una ilustración; al publicar todavía no se sube una imagen.", selector: ".f-publico__noticia-imagen" },
    ],
  },

  partidos: {
    titulo: "Legajo del partido",
    resumen: "Todo lo de un partido en una pantalla. Resuelve el problema de encontrar los papeles (PE-3).",
    puntos: [
      { titulo: "Alertas arriba", estado: "mvp", historias: ["HAB-03", "HAB-05"], texto: "Los no habilitados de cada equipo con su motivo, y si un equipo entero no puede jugar por deuda.", selector: ".f-partidos__alertas", pista: "En un partido suspendido no hay alertas." },
      { titulo: "Resultado y programación", estado: "mvp", historias: ["LEG-01"], texto: "El resultado sale del formulario arbitral.", selector: ".f-partidos__partido" },
      { titulo: "Formularios en PDF", estado: "mvp", historias: ["LEG-05"], texto: "El formulario arbitral y las dos planillas, con los jugadores ya escritos.", selector: '[data-accion="descargar-formularios"]', pista: "Aparece en los partidos que todavía no se jugaron." },
      { titulo: "Planillas de jugadores", estado: "mvp", historias: ["LEG-02", "LEG-06"], texto: "El delegado marca quién firmó desde el celular y ve la del rival.", selector: ".f-partidos__planillas" },
      { titulo: "Aviso al marcar un no habilitado", estado: "expansion", historias: ["LEG-02"], texto: "Avisa en el momento si firmó alguien que no podía jugar. Está en la demo." },
      { titulo: "Formulario arbitral", estado: "mvp", historias: ["LEG-03", "SAN-01"], texto: "Terna, goles y tarjetas. Al guardar, sugiere las suspensiones y la multa para revisar.", selector: ".l-main .l-pagina__seccion:last-of-type", para: ["cuerpo-neutral", "delegado"] },
      { titulo: "Corregir el formulario", estado: "mvp", historias: ["LEG-04"], texto: "Recalcula el resultado, la tabla, los goleadores y las sanciones. Guarda la versión anterior.", selector: '[data-accion="corregir-formulario"]', para: ["cuerpo-neutral"], pista: "Aparece cuando el partido ya tiene formulario." },
      { titulo: "Motivo de la corrección", estado: "expansion", historias: ["LEG-04"], texto: "Pedir por qué se corrigió el formulario." },
      { titulo: "Goles solo de los que firmaron", estado: "expansion", historias: ["LEG-03"], texto: "Elegir goles y tarjetas entre los que firmaron la planilla. Está en la demo." },
      { titulo: "Protestas", estado: "fuera", historias: ["PRO-01", "PRO-02", "PRO-03", "PRO-04", "PRO-05"], texto: "Todo el expediente queda fuera del MVP. El legajo y la habilitación de ese día dan lo necesario para resolverla." },
    ],
  },

  jugadores: {
    titulo: "Ficha del jugador",
    resumen: "Lo primero que se ve es si está habilitado.",
    puntos: [
      { titulo: "¿Está habilitado?", estado: "mvp", historias: ["HAB-01", "HAB-02"], texto: "Para su próximo partido, con el motivo si no lo está.", selector: ".l-main .ui-alerta" },
      { titulo: "¿Y estaba habilitado aquel día?", estado: "mvp", historias: ["HAB-04"], texto: "La habilitación en cualquier día pasado, para una protesta.", selector: ".f-jugadores__consulta" },
      { titulo: "Sancionar o cargar el fallo", estado: "mvp", historias: ["SAN-02", "SAN-06"], texto: "Con las fechas y el artículo. Una sanción cargada por error se borra.", selector: ".f-jugadores__encabezado .l-pagina__acciones", para: ["cuerpo-neutral"] },
      { titulo: "Datos personales", estado: "mvp", historias: ["ACC-02"], texto: "Los ven su equipo y el cuerpo neutral; los rivales, no.", selector: ".f-jugadores__datos" },
      { titulo: "Su historia", estado: "mvp", historias: ["HIS-02"], texto: "Inscripciones, partidos jugados y sanciones.", selector: ".f-jugadores__historial" },
      { titulo: "Cargos y todas las temporadas", estado: "expansion", historias: ["HIS-02"], texto: "Sumar sus deudas y las temporadas anteriores. Está en la demo." },
      { titulo: "Suspensión con una amarilla más", estado: "fuera", historias: ["HAB-06"], texto: "El aviso de «en capilla». Está en la demo." },
    ],
  },

  habilitaciones: {
    titulo: "Habilitaciones",
    resumen: "La habilitación de todos para una fecha.",
    puntos: [
      { titulo: "Equipos que no pueden jugar", estado: "mvp", historias: ["HAB-05"], texto: "Por deuda del equipo, con el motivo.", selector: "[data-alertas]" },
      { titulo: "Notificaciones", estado: "fuera", historias: ["HAB-07"], texto: "Avisar al delegado cuando un jugador queda no habilitado. No está en la demo." },
    ],
  },

  pases: {
    titulo: "Pases",
    resumen: "Todo lo de pases queda fuera del MVP: en la primera temporada no hay de dónde pasar.",
    puntos: [
      { titulo: "Registrar y anular pases", estado: "fuera", historias: ["PAS-01", "PAS-02", "PAS-03"], texto: "Con el período, el tope por equipo y el historial. Está en la demo.", selector: ".l-main section" },
      { titulo: "Solicitud del delegado", estado: "fuera", historias: ["PAS-04"], texto: "Pedir el pase desde la app." },
      { titulo: "Consulta a OFI o COMET", estado: "fuera", historias: ["PAS-05"], texto: "Ver si jugó o tiene penas en la liga oficial. No está en la demo." },
    ],
  },

  publico: {
    titulo: "Sitio público",
    resumen: "Lo que ve cualquiera sin entrar. Todo el sitio público queda fuera del MVP.",
    puntos: [
      { titulo: "Entrar", estado: "mvp", historias: ["ACC-01"], texto: "Sin sesión solo se ve el sitio público. En la demo se elige el rol sin contraseña.", selector: ".l-publico__entrar" },
      { titulo: "Fixture y resultados", estado: "fuera", historias: ["PUB-01"], texto: "Para seguir el campeonato sin entrar.", selector: ".f-publico:not(.f-publico__tabla) .f-publico__destacadas", pista: "Elegí «Partidos» en el menú del sitio." },
      { titulo: "Tabla y goleadores", estado: "fuera", historias: ["PUB-02"], texto: "Cómo va cada equipo, sin entrar. Está en la demo.", selector: ".f-publico__tabla", pista: "Elegí «Tabla» en el menú del sitio." },
      { titulo: "Noticias", estado: "fuera", historias: ["PUB-03"], texto: "Las de ejemplo y las que publica el cuerpo neutral desde la app.", selector: ".f-publico__noticias", pista: "Elegí «Noticias» en el menú del sitio." },
      { titulo: "Una imagen por noticia", estado: "expansion", historias: ["PUB-03"], texto: "Adicional a las noticias. En la demo son ilustraciones de ejemplo.", selector: ".f-publico__noticia-imagen", pista: "Elegí «Noticias» en el menú del sitio." },
      { titulo: "Ficha de cada club", estado: "fuera", historias: ["PUB-04"], texto: "Escudo y redes de cada equipo. No está en la demo." },
    ],
  },

  entrar: {
    titulo: "Entrar",
    resumen: "El único momento de marca: fondo naranja con el logo.",
    puntos: [
      { titulo: "Entrar con usuario y contraseña", estado: "mvp", historias: ["ACC-01"], texto: "En la demo es simulado: se elige el rol y el usuario, sin contraseña.", selector: ".f-login__tarjeta" },
      { titulo: "Recuperar la contraseña", estado: "expansion", historias: ["ACC-01"], texto: "Por correo." },
      { titulo: "El mismo menú en el celular", estado: "mvp", historias: ["ACC-06"], texto: "La app se usa desde la cancha: todo funciona en 375 px." },
    ],
  },
};

/**
 * La clave de la pantalla según la ruta: `#/partidos/par-1` → `partidos`, `#/publico/noticias` → `publico`.
 * @param {string} hash
 * @returns {string}
 */
export function clavePantalla(hash) {
  const [primera = "inicio"] = hash.replace(/^#\/?/, "").split(/[/?]/);
  if (primera === "fixture") return "inicio";
  return primera || "inicio";
}
