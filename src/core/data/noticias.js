/**
 * Noticias del sitio público. La sección no entra en el MVP (PUB-03).
 * La demo trae noticias DE EJEMPLO, con textos inventados. El cuerpo neutral puede publicar más desde la app:
 * esas se guardan en el almacén y se ven en la app y en el sitio público.
 */

import { crear, listar, obtener } from "./almacen.js";
import { hoyIso } from "../formato.js";
import { ordenarNoticias, separarParrafos, validarNoticia } from "../domain/noticias.js";

/** @typedef {import('../domain/modelos.js').Noticia} Noticia */

/** @type {Omit<Noticia, "usuario_id" | "ejemplo">[]} */
const EJEMPLOS = [
  {
    id: "se-viene-la-liguilla",
    fecha: "2026-12-07",
    categoria: "Campeonato",
    titulo: "Se viene la Liguilla",
    resumen: "Seis equipos van a definir el último torneo del año.",
    imagen: { src: "src/assets/noticias/liguilla.svg", alt: "Ilustración de una copa naranja sobre una cancha de noche" },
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
    imagen: { src: "src/assets/noticias/jornada-solidaria.svg", alt: "Ilustración de cajas de regalo, una pelota y un corazón" },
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
    imagen: { src: "src/assets/noticias/hidratacion.svg", alt: "Ilustración de un sol fuerte sobre la cancha y una botella de agua" },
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
    imagen: { src: "src/assets/noticias/cierre-de-temporada.svg", alt: "Ilustración de dos medallas y estrellas sobre fondo naranja" },
    parrafos: [
      "La liga prepara el encuentro de fin de año, con la entrega de premios a los campeones de cada torneo.",
      "El lugar y la fecha se van a anunciar en esta sección.",
    ],
  },
];

/** @type {Noticia[]} */
const NOTICIAS_DE_EJEMPLO = EJEMPLOS.map((n) => ({ ...n, usuario_id: null, ejemplo: true }));

/** @returns {Promise<Noticia[]>} de la más nueva a la más vieja */
export async function listarNoticias() {
  const publicadas = /** @type {Noticia[]} */ (await listar("noticias"));
  // Las de ejemplo se publicaron antes que todas las de la demo.
  return ordenarNoticias([...NOTICIAS_DE_EJEMPLO, ...publicadas]);
}

/**
 * @param {string} id
 * @returns {Promise<Noticia | null>}
 */
export async function obtenerNoticia(id) {
  return NOTICIAS_DE_EJEMPLO.find((n) => n.id === id) ?? (await obtener("noticias", id));
}

/**
 * Publica una noticia con la fecha de hoy. Solo el cuerpo neutral (`publicar:noticias`, lo controla la pantalla).
 * @param {import('../domain/noticias.js').BorradorNoticia} borrador
 * @param {string} usuarioId  quién la publica
 * @returns {Promise<Noticia>}
 */
export function publicarNoticia(borrador, usuarioId) {
  const errores = validarNoticia(borrador);
  if (errores.length) return Promise.reject(new Error(errores.map((e) => e.texto).join(" ")));
  return crear("noticias", {
    fecha: hoyIso(),
    categoria: borrador.categoria,
    titulo: borrador.titulo.trim(),
    resumen: borrador.resumen.trim(),
    parrafos: separarParrafos(borrador.texto),
    usuario_id: usuarioId,
  });
}
