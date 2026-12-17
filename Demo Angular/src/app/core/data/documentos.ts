/**
 * Documentos oficiales de la liga que se consultan desde la app.
 * Son archivos fijos: para sumar o actualizar uno, se guarda el PDF en `assets/documentos/` y se completa su
 * línea acá. No se suben desde la app.
 */

export interface Documento {
  id: string;
  titulo: string;
  descripcion: string;
  /** De cuándo es el texto. null si no se sabe. */
  vigencia: string | null;
  /** Ruta del PDF desde la raíz de la app. null si la liga todavía no lo entregó. */
  archivo: string | null;
}

const DOCUMENTOS: Documento[] = [
  {
    id: 'estatuto',
    titulo: 'Estatuto general',
    descripcion: 'Afiliación de equipos, autoridades, asambleas, penas, multas y protestas.',
    vigencia: 'Actualizado en agosto de 2025',
    archivo: 'assets/documentos/estatuto-lsfc.pdf',
  },
  {
    id: 'reglamento',
    titulo: 'Reglamento general',
    descripcion: 'Listas de buena fe, cupos, pases, habilitación, campeonatos y partidos.',
    vigencia: 'Actualizado en marzo de 2026',
    archivo: 'assets/documentos/reglamento-lsfc.pdf',
  },
];

export async function listarDocumentos(): Promise<Documento[]> {
  return structuredClone(DOCUMENTOS);
}
