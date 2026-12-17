/**
 * Reglas de las noticias (fuera del MVP, PUB-03). TypeScript puro: sin DOM ni almacenamiento.
 */

/** Categorías fijas, las mismas que usan las noticias de ejemplo. */
export const CATEGORIAS_NOTICIA: readonly string[] = ['Campeonato', 'Partidos', 'Comunidad', 'Institucional'];

export const LARGO_MAXIMO_TITULO = 120;
export const LARGO_MAXIMO_RESUMEN = 200;

export interface BorradorNoticia {
  titulo: string;
  categoria: string;
  resumen: string;
  /** El cuerpo; una línea en blanco separa los párrafos. */
  texto: string;
}

export interface ErrorNoticia {
  campo: keyof BorradorNoticia;
  texto: string;
}

/**
 * Separa el texto en párrafos: una línea en blanco es un párrafo nuevo. Saca los espacios de más.
 */
export function separarParrafos(texto: string): string[] {
  return texto
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/**
 * Qué le falta a una noticia para publicarse. Vacío si está lista.
 */
export function validarNoticia({ titulo, categoria, resumen, texto }: BorradorNoticia): ErrorNoticia[] {
  const errores: ErrorNoticia[] = [];
  const t = titulo.trim();
  const r = resumen.trim();
  if (!t) {
    errores.push({ campo: 'titulo', texto: 'Escribí el título.' });
  } else if (t.length > LARGO_MAXIMO_TITULO) {
    errores.push({ campo: 'titulo', texto: `El título puede tener hasta ${LARGO_MAXIMO_TITULO} caracteres.` });
  }
  if (!CATEGORIAS_NOTICIA.includes(categoria)) {
    errores.push({ campo: 'categoria', texto: 'Elegí la categoría.' });
  }
  if (!r) {
    errores.push({ campo: 'resumen', texto: 'Escribí el resumen: es lo que se ve en la lista.' });
  } else if (r.length > LARGO_MAXIMO_RESUMEN) {
    errores.push({ campo: 'resumen', texto: `El resumen puede tener hasta ${LARGO_MAXIMO_RESUMEN} caracteres.` });
  }
  if (!separarParrafos(texto).length) {
    errores.push({ campo: 'texto', texto: 'Escribí el texto de la noticia.' });
  }
  return errores;
}

/**
 * Ordena de la más nueva a la más vieja. El mismo día, primero la que se publicó después
 * (las publicadas van al final de `noticias`, así que se recorren al revés).
 */
export function ordenarNoticias<N extends { fecha: string }>(noticias: readonly N[]): N[] {
  return [...noticias].reverse().sort((a, b) => b.fecha.localeCompare(a.fecha));
}
