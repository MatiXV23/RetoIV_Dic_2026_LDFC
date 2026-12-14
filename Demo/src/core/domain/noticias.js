/**
 * Reglas de las noticias (fuera del MVP, PUB-03). JavaScript puro: sin DOM ni almacenamiento.
 */

/** Categorías fijas, las mismas que usan las noticias de ejemplo. */
export const CATEGORIAS_NOTICIA = ["Campeonato", "Partidos", "Comunidad", "Institucional"];

export const LARGO_MAXIMO_TITULO = 120;
export const LARGO_MAXIMO_RESUMEN = 200;

/**
 * @typedef {Object} BorradorNoticia
 * @property {string} titulo
 * @property {string} categoria
 * @property {string} resumen
 * @property {string} texto  el cuerpo; una línea en blanco separa los párrafos
 */

/**
 * Separa el texto en párrafos: una línea en blanco es un párrafo nuevo. Saca los espacios de más.
 * @param {string} texto
 * @returns {string[]}
 */
export function separarParrafos(texto) {
  return texto
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/**
 * Qué le falta a una noticia para publicarse. Vacío si está lista.
 * @param {BorradorNoticia} borrador
 * @returns {{ campo: keyof BorradorNoticia, texto: string }[]}
 */
export function validarNoticia({ titulo, categoria, resumen, texto }) {
  /** @type {{ campo: keyof BorradorNoticia, texto: string }[]} */
  const errores = [];
  const t = titulo.trim();
  const r = resumen.trim();
  if (!t) errores.push({ campo: "titulo", texto: "Escribí el título." });
  else if (t.length > LARGO_MAXIMO_TITULO) errores.push({ campo: "titulo", texto: `El título puede tener hasta ${LARGO_MAXIMO_TITULO} caracteres.` });
  if (!CATEGORIAS_NOTICIA.includes(categoria)) errores.push({ campo: "categoria", texto: "Elegí la categoría." });
  if (!r) errores.push({ campo: "resumen", texto: "Escribí el resumen: es lo que se ve en la lista." });
  else if (r.length > LARGO_MAXIMO_RESUMEN) errores.push({ campo: "resumen", texto: `El resumen puede tener hasta ${LARGO_MAXIMO_RESUMEN} caracteres.` });
  if (!separarParrafos(texto).length) errores.push({ campo: "texto", texto: "Escribí el texto de la noticia." });
  return errores;
}

/**
 * Ordena de la más nueva a la más vieja. El mismo día, primero la que se publicó después
 * (las publicadas van al final de `noticias`, así que se recorren al revés).
 * @template {{ fecha: string }} N
 * @param {N[]} noticias  en el orden en que se publicaron
 * @returns {N[]}
 */
export function ordenarNoticias(noticias) {
  return [...noticias].reverse().sort((a, b) => b.fecha.localeCompare(a.fecha));
}
