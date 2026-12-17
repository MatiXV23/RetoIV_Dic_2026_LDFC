/**
 * Lo mínimo para dibujar formularios en PDF: texto de un renglón, celdas con borde y el logo.
 * Lo comparten los documentos de esta carpeta. Sin DOM ni dependencias: funciona en el navegador y en Node.
 *
 * Medidas en milímetros desde la esquina superior izquierda (se pasan a puntos PDF al dibujar); letra en puntos.
 * Los colores son RGB de 0 a 1, como los espera PDF: "1 0.4 0".
 */

const PUNTOS_POR_MM = 72 / 25.4;

/** Hoja oficio, como los formularios en papel de la liga. */
export const HOJA = { ancho: 216, alto: 356 } as const;

const LETRA = 9.5;

// Anchos de cada letra (milésimas del tamaño) para los caracteres 32 a 126. Son los de las fuentes estándar de PDF.
const ANCHOS_HELVETICA: readonly number[] = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556,
  556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
const ANCHOS_HELVETICA_NEGRITA: readonly number[] = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611,
  611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];

export type AlineacionTexto = 'izquierda' | 'centro' | 'derecha';

export interface OpcionesTexto {
  alinear?: AlineacionTexto;
  /** Tamaño en puntos; se achica si el texto no entra. */
  letra?: number;
  negrita?: boolean;
  /** Final del texto que va subrayado (por ejemplo, el nombre del equipo). */
  subrayado?: string;
}

export interface Celda extends OpcionesTexto {
  ancho: number;
  texto?: string;
  fondo?: string;
}

export interface Lienzo {
  texto(contenido: string, x: number, y: number, ancho: number, alto: number, opciones?: OpcionesTexto): void;
  fila(x: number, y: number, alto: number, celdas: readonly Celda[]): void;
  poligono(puntos: readonly (readonly [number, number])[], color: string): void;
  circulo(cx: number, cy: number, r: number, color: string): void;
  contenido(): string;
}

/** Junta las instrucciones de dibujo de una hoja. */
export function crearLienzo(): Lienzo {
  const px = (mm: number): string => (mm * PUNTOS_POR_MM).toFixed(2);
  // En PDF el eje vertical crece hacia arriba.
  const py = (mm: number): string => ((HOJA.alto - mm) * PUNTOS_POR_MM).toFixed(2);
  const instrucciones: string[] = [`${px(0.25)} w`];

  /**
   * Texto de un renglón, centrado en alto dentro de la caja.
   */
  function texto(
    contenido: string,
    x: number,
    y: number,
    ancho: number,
    alto: number,
    { alinear = 'izquierda', letra = LETRA, negrita = false, subrayado = '' }: OpcionesTexto = {},
  ): void {
    const anchoNatural = (medir(contenido, negrita) * letra) / PUNTOS_POR_MM;
    const ajuste = Math.min(1, ancho / anchoNatural);
    const sobra = ancho - anchoNatural * ajuste;
    const inicio = x + (alinear === 'centro' ? sobra / 2 : alinear === 'derecha' ? sobra : 0);
    // 0,72 es el alto de las mayúsculas de Helvetica.
    const base = y + alto / 2 + (0.72 * letra * ajuste) / PUNTOS_POR_MM / 2;
    instrucciones.push(
      `BT /${negrita ? 'F2' : 'F1'} ${(letra * ajuste).toFixed(2)} Tf ${px(inicio)} ${py(base)} Td (${aWinAnsi(contenido)}) Tj ET`,
    );
    if (subrayado) {
      const fin = inicio + anchoNatural * ajuste;
      const desde = fin - (medir(subrayado, negrita) * letra * ajuste) / PUNTOS_POR_MM;
      instrucciones.push(`${px(desde)} ${py(base + 0.5)} m ${px(fin)} ${py(base + 0.5)} l S`);
    }
  }

  return {
    texto,

    /**
     * Fila de celdas con borde.
     */
    fila(x: number, y: number, alto: number, celdas: readonly Celda[]): void {
      const aire = 1.2;
      for (const { ancho, texto: contenido, fondo, ...opciones } of celdas) {
        const caja = `${px(x)} ${py(y + alto)} ${px(ancho)} ${px(alto)} re`;
        instrucciones.push(fondo ? `q ${fondo} rg ${caja} B Q` : `${caja} S`);
        if (contenido) texto(contenido, x + aire, y, ancho - 2 * aire, alto, opciones);
        x += ancho;
      }
    },

    poligono(puntos: readonly (readonly [number, number])[], color: string): void {
      const trazo = puntos.map(([x, y], i) => `${px(x)} ${py(y)} ${i ? 'l' : 'm'}`).join(' ');
      instrucciones.push(`q ${color} rg ${trazo} h f Q`);
    },

    circulo(cx: number, cy: number, r: number, color: string): void {
      const k = r * 0.5523; // aproxima un cuarto de círculo con una curva de Bézier
      const p = (dx: number, dy: number): string => `${px(cx + dx)} ${py(cy + dy)}`;
      instrucciones.push(
        `q ${color} rg ${p(r, 0)} m ${p(r, k)} ${p(k, r)} ${p(0, r)} c ${p(-k, r)} ${p(-r, k)} ${p(-r, 0)} c ` +
          `${p(-r, -k)} ${p(-k, -r)} ${p(0, -r)} c ${p(k, -r)} ${p(r, -k)} ${p(r, 0)} c f Q`,
      );
    },

    contenido: (): string => instrucciones.join('\n'),
  };
}

/**
 * Isotipo provisorio (C-24): círculo naranja con el molinete blanco de 7 aspas.
 * Es la misma geometría que `docs/branding/provisorio/isotipo-circular.svg`.
 */
export function dibujarLogo(lienzo: Lienzo, cx: number, cy: number, radio: number): void {
  // Las 3 franjas de la primera aspa, con el círculo de radio 150.
  const franjas: readonly (readonly (readonly [number, number])[])[] = [
    [
      [7.33, 7.26],
      [91.79, 39.68],
      [86.82, 49.62],
      [11.6, 20.75],
    ],
    [
      [15.06, 31.66],
      [81.93, 57.33],
      [74.75, 66.42],
      [19.33, 45.15],
    ],
    [
      [22.79, 56.06],
      [67.93, 73.39],
      [58.03, 81.44],
      [27.06, 69.55],
    ],
  ];
  const escala = radio / 150;

  lienzo.circulo(cx, cy, radio, '1 0.4 0');
  for (let aspa = 0; aspa < 7; aspa++) {
    const giro = (aspa * 2 * Math.PI) / 7;
    const [cos, sen] = [Math.cos(giro), Math.sin(giro)];
    for (const franja of franjas) {
      lienzo.poligono(
        franja.map(([px, py]): [number, number] => [cx + (px * cos - py * sen) * escala, cy + (px * sen + py * cos) * escala]),
        '1 1 1',
      );
    }
  }
}

/**
 * Ancho del texto para un tamaño de letra de 1 punto. Las letras con tilde miden como su letra base.
 */
function medir(texto: string, negrita: boolean): number {
  const anchos = negrita ? ANCHOS_HELVETICA_NEGRITA : ANCHOS_HELVETICA;
  let total = 0;
  for (const c of texto.normalize('NFD').replace(/\p{M}/gu, '')) {
    total += anchos[c.charCodeAt(0) - 32] ?? 556;
  }
  return total / 1000;
}

/**
 * Pasa el texto a la codificación de la fuente y escapa los caracteres especiales de PDF.
 * Una letra que la fuente no tiene (por ejemplo `č`) pierde el signo; si no hay equivalente, queda `?`.
 * @returns un carácter por byte
 */
function aWinAnsi(texto: string): string {
  const representable = /^[\x20-\x7e\xa0-\xff]$/;
  return [...texto.normalize('NFC')]
    .map((c) => {
      if (representable.test(c)) return c;
      const base = c.normalize('NFD')[0] ?? '?';
      return representable.test(base) ? base : '?';
    })
    .join('')
    .replace(/[\\()]/g, '\\$&');
}

/**
 * Arma el archivo PDF: catálogo, hojas, fuentes y tabla de posiciones.
 * @param hojas instrucciones de dibujo de cada hoja (`lienzo.contenido()`)
 */
export function armarPdf(hojas: readonly string[], titulo: string): Uint8Array {
  const idHoja = (i: number): number => 6 + i * 2;
  const medida = `${(HOJA.ancho * PUNTOS_POR_MM).toFixed(2)} ${(HOJA.alto * PUNTOS_POR_MM).toFixed(2)}`;
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (es-UY) /ViewerPreferences << /DisplayDocTitle true >> >>',
    `<< /Type /Pages /Count ${hojas.length} /Kids [${hojas.map((_, i) => `${idHoja(i)} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Title (${aWinAnsi(titulo)}) >>`,
    ...hojas.flatMap((contenido, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${medida}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${idHoja(i) + 1} 0 R >>`,
      `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`,
    ]),
  ];

  // Cada carácter es un byte, así que las posiciones se cuentan con `length`.
  let pdf = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const posiciones = objetos.map((objeto, i) => {
    const posicion = pdf.length;
    pdf += `${i + 1} 0 obj\n${objeto}\nendobj\n`;
    return posicion;
  });
  const inicioTabla = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  pdf += posiciones.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${inicioTabla}\n%%EOF\n`;

  return Uint8Array.from(pdf, (c) => c.charCodeAt(0));
}
