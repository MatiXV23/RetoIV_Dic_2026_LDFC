/**
 * Documentos oficiales de la liga que se consultan desde la app.
 * Son archivos fijos: para sumar o actualizar uno, se guarda el PDF en `src/assets/documentos/` y se completa su
 * línea acá. No se suben desde la app (PLAN.md, 08/12/2026).
 */

/**
 * @typedef {Object} Documento
 * @property {string} id
 * @property {string} titulo
 * @property {string} descripcion
 * @property {string | null} vigencia  de cuándo es el texto. null si no se sabe
 * @property {string | null} archivo  ruta del PDF desde la raíz de la app. null si la liga todavía no lo entregó
 */

/** @type {Documento[]} */
const DOCUMENTOS = [
  {
    id: "estatuto",
    titulo: "Estatuto general",
    descripcion: "Afiliación de equipos, autoridades, asambleas, penas, multas y protestas.",
    vigencia: "Actualizado en agosto de 2025",
    archivo: "src/assets/documentos/estatuto-lsfc.pdf",
  },
  {
    id: "reglamento",
    titulo: "Reglamento general",
    descripcion: "Listas de buena fe, cupos, pases, habilitación, campeonatos y partidos.",
    vigencia: "Actualizado en marzo de 2026",
    archivo: "src/assets/documentos/reglamento-lsfc.pdf",
  },
];

/** @returns {Promise<Documento[]>} */
export async function listarDocumentos() {
  return structuredClone(DOCUMENTOS);
}
