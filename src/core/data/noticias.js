/**
 * Noticias DE EJEMPLO para el sitio público. La sección no entra en el MVP: no hay carga ni edición, y los textos
 * son inventados. Cuando se haga, esto se reemplaza por noticias cargadas por la liga (CU-11).
 */

/**
 * @typedef {Object} Noticia
 * @property {string} id
 * @property {string} fecha  `aaaa-mm-dd`
 * @property {string} categoria
 * @property {string} titulo
 * @property {string} resumen
 * @property {string[]} parrafos
 */

/** @type {Noticia[]} */
const NOTICIAS = [
  {
    id: "se-viene-la-liguilla",
    fecha: "2026-12-07",
    categoria: "Campeonato",
    titulo: "Se viene la Liguilla",
    resumen: "Seis equipos van a definir el último torneo del año.",
    parrafos: [
      "Cuando termine el Clausura empieza la etapa final de la temporada. Los seis clasificados se enfrentan todos contra todos, con tres partidos por fecha.",
      "Los días, los horarios y las canchas se publican en la sección Partidos a medida que se confirman.",
    ],
  },
  {
    id: "jornada-solidaria",
    fecha: "2026-12-02",
    categoria: "Comunidad",
    titulo: "Jornada solidaria en la próxima fecha",
    resumen: "Se reciben juguetes y alimentos no perecederos en todas las canchas.",
    parrafos: [
      "Durante la próxima fecha va a haber un punto de recepción en cada cancha. Se puede colaborar con juguetes en buen estado y alimentos no perecederos.",
      "Lo que se junte se entrega a organizaciones del barrio antes de fin de año.",
    ],
  },
  {
    id: "horarios-de-verano",
    fecha: "2026-11-24",
    categoria: "Partidos",
    titulo: "Por el calor, pausas de hidratación",
    resumen: "Los partidos de diciembre van a tener una pausa en cada tiempo.",
    parrafos: [
      "Con la llegada de las altas temperaturas, los partidos de diciembre suman una pausa de hidratación en cada tiempo.",
      "Recomendamos a quienes van a alentar que lleven agua, gorro y protector solar.",
    ],
  },
  {
    id: "cierre-de-temporada",
    fecha: "2026-11-16",
    categoria: "Institucional",
    titulo: "La fiesta de cierre ya se está organizando",
    resumen: "Equipos, árbitros e hinchas van a despedir juntos la temporada.",
    parrafos: [
      "La liga prepara el encuentro de fin de año, con la entrega de premios a los campeones de cada torneo.",
      "El lugar y la fecha se van a anunciar en esta sección.",
    ],
  },
];

/** @returns {Promise<Noticia[]>} de la más nueva a la más vieja */
export async function listarNoticias() {
  return [...NOTICIAS].sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/**
 * @param {string} id
 * @returns {Promise<Noticia | null>}
 */
export async function obtenerNoticia(id) {
  return NOTICIAS.find((n) => n.id === id) ?? null;
}
