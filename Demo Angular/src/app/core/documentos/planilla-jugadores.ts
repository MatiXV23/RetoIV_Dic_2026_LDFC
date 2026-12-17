/**
 * Planilla de jugadores del partido en PDF: la lista de buena fe de un equipo, para firmar en la cancha.
 *
 * No usa DOM ni dependencias: funciona igual en el navegador y en Node. Lo único que importa es `pdf`, de esta carpeta.
 * Imprime solo lo que se sabe antes del partido; lo demás queda en blanco para completar a mano.
 *
 * - Primera hoja: arriba, los datos del partido y las firmas del cuerpo técnico y del delegado.
 * - Última hoja: al final, el resultado y el espacio libre para firmar.
 * - Si la lista no entra en una hoja, sigue en las que haga falta y se repite solo el encabezado de la tabla.
 */

import { HOJA, armarPdf, crearLienzo, dibujarLogo, type Lienzo } from './pdf';

/**
 * Lo que la planilla necesita de cada jugador. El número es el de la lista de buena fe: en el modelo está en la
 * `Inscripcion`, no en el `Jugador`.
 */
export interface JugadorPlanilla {
  numero: number;
  nombre: string;
  apellido: string;
}

// Medidas en milímetros; los tamaños de letra, en puntos.
const MARGEN = { x: 20, arriba: 11, abajo: 10 } as const;
const ANCHO = HOJA.ancho - 2 * MARGEN.x;

const LETRA_JUGADOR = 8.8;
const FILA_DATOS = 5.2;
const FILA_RESULTADO = 5.6;

/** Dónde empieza la tabla de jugadores en la primera hoja, debajo de los datos del partido. */
const INICIO_TABLA = MARGEN.arriba + 23 + FILA_DATOS + 3 + 6 * FILA_DATOS + 3;
/** Lo que ocupan el resultado y el espacio para firmar, al final de la última hoja. */
const ALTO_CIERRE = 7 + 2 * FILA_RESULTADO + 25;

// Alto de las filas de jugadores. Si la lista entra en una hoja, se ajusta entre el mínimo y el máximo.
const FILA_MINIMA = 4.5;
const FILA_MAXIMA = 5.6;
const FILA_VARIAS_HOJAS = 5.2;
/** Para que la última hoja nunca quede solo con el resultado. */
const JUGADORES_MINIMOS_ULTIMA = 5;

/**
 * Genera la planilla de jugadores de un equipo para un partido.
 *
 * @param num_fecha número de la fecha (entero)
 * @param es_local true: locatario; false: visitante. El nombre del rival queda en blanco.
 * @param jugadores se imprimen ordenados por número
 * @returns el archivo PDF
 */
export function generarPlanillaJugadores(
  num_fecha: number,
  nombre_equipo: string,
  es_local: boolean,
  jugadores: readonly JugadorPlanilla[],
): Uint8Array {
  return armarPdf(
    hojasPlanillaJugadores(num_fecha, nombre_equipo, es_local, jugadores),
    `Planilla de jugadores - ${nombre_equipo} - Fecha ${num_fecha}`,
  );
}

/**
 * Las hojas de la planilla ya dibujadas, para armar un PDF con ellas o juntarlas con otros formularios.
 * Recibe lo mismo que `generarPlanillaJugadores`.
 */
export function hojasPlanillaJugadores(
  num_fecha: number,
  nombre_equipo: string,
  es_local: boolean,
  jugadores: readonly JugadorPlanilla[],
): string[] {
  if (!Number.isInteger(num_fecha)) throw new TypeError('num_fecha tiene que ser un número entero.');

  const ordenados = [...jugadores].sort((a, b) => a.numero - b.numero);
  const { altoFila, cantidades } = repartirEnHojas(ordenados.length);

  let desde = 0;
  return cantidades.map((cantidad, i) => {
    const lienzo = crearLienzo();
    const esPrimera = i === 0;
    const esUltima = i === cantidades.length - 1;

    if (esPrimera) dibujarDatosPartido(lienzo, num_fecha, nombre_equipo, es_local);
    const finTabla = dibujarJugadores(
      lienzo,
      esPrimera ? INICIO_TABLA : MARGEN.arriba,
      altoFila,
      ordenados.slice(desde, desde + cantidad),
    );
    if (esUltima) dibujarResultado(lienzo, finTabla);
    if (cantidades.length > 1) {
      lienzo.texto(`Hoja ${i + 1} de ${cantidades.length}`, MARGEN.x, HOJA.alto - 8, ANCHO, 4, {
        alinear: 'derecha',
        letra: 8,
      });
    }

    desde += cantidad;
    return lienzo.contenido();
  });
}

/**
 * Decide cuántos jugadores van en cada hoja y el alto de las filas.
 */
function repartirEnHojas(total: number): { altoFila: number; cantidades: number[] } {
  const fin = HOJA.alto - MARGEN.abajo;

  // ¿Entra todo en una hoja? (el + 1 es el encabezado de la tabla)
  const altoUnaHoja = (fin - INICIO_TABLA - ALTO_CIERRE) / (total + 1);
  if (altoUnaHoja >= FILA_MINIMA) return { altoFila: Math.min(FILA_MAXIMA, altoUnaHoja), cantidades: [total] };

  const entran = (alto: number): number => Math.floor(alto / FILA_VARIAS_HOJAS) - 1;
  const enPrimera = entran(fin - INICIO_TABLA);
  const enIntermedia = entran(fin - MARGEN.arriba);
  const enUltima = entran(fin - MARGEN.arriba - ALTO_CIERRE);

  const cantidades: number[] = [];
  let restan = total;
  while (cantidades.length === 0 || restan > enUltima) {
    const capacidad = cantidades.length === 0 ? enPrimera : enIntermedia;
    const cantidad = Math.min(capacidad, restan - JUGADORES_MINIMOS_ULTIMA);
    cantidades.push(cantidad);
    restan -= cantidad;
  }
  cantidades.push(restan);
  return { altoFila: FILA_VARIAS_HOJAS, cantidades };
}

// ---------- Partes de la planilla ----------

function dibujarDatosPartido(lienzo: Lienzo, numFecha: number, nombreEquipo: string, esLocal: boolean): void {
  const { x } = MARGEN;
  let y: number = MARGEN.arriba;

  dibujarLogo(lienzo, x + 11, y + 10, 10);
  lienzo.texto('LIGA SALTEÑA DE FÚTBOL COMERCIAL', x, y + 3.5, ANCHO, 5, { alinear: 'centro', letra: 11 });
  lienzo.texto('FORMULARIO DE PARTIDO', x, y + 13, ANCHO, 5, { alinear: 'centro', letra: 11 });
  lienzo.texto(`FECHA ${numFecha}`, x, y + 13, ANCHO, 5, { alinear: 'derecha', letra: 11 });
  y += 23;

  // Solo va impreso el equipo de esta planilla; el rival se escribe a mano.
  const equipo = nombreEquipo.toLocaleUpperCase('es-UY');
  const anchoLocal = ANCHO * 0.49;
  const anchoVisitante = ANCHO * 0.43;
  lienzo.fila(x, y, FILA_DATOS, [
    { ancho: anchoLocal * 0.42, texto: 'LOCATARIO', alinear: 'centro' },
    { ancho: anchoLocal * 0.58, texto: esLocal ? equipo : '', alinear: 'centro' },
  ]);
  lienzo.fila(x + ANCHO - anchoVisitante, y, FILA_DATOS, [
    { ancho: anchoVisitante * 0.6, texto: esLocal ? '' : equipo, alinear: 'centro' },
    { ancho: anchoVisitante * 0.4, texto: 'VISITANTE', alinear: 'centro' },
  ]);
  y += FILA_DATOS + 3;

  const filas: readonly (readonly [string, string, string])[] = [
    ['CAMPEONATO', 'FIRMA del DT. TÉCNICO', 'ACLARACIÓN DE FIRMA'],
    ['DÍA', '*', '*'],
    ['CANCHA', 'FIRMA del AY. TÉCNICO', 'ACLARACIÓN DE FIRMA'],
    ['FECHA', '*', '*'],
    ['HORA COMIENZO', 'FIRMA DEL DELEGADO', 'ACLARACIÓN DE FIRMA'],
    ['HORA FINALIZACIÓN', '*', '*'],
  ];
  for (const [dato, firma, aclaracion] of filas) {
    lienzo.fila(x, y, FILA_DATOS, [
      { ancho: ANCHO * 0.235, texto: dato, alinear: 'centro' },
      { ancho: ANCHO * 0.255 },
      { ancho: ANCHO * 0.255, texto: firma },
      { ancho: ANCHO * 0.255, texto: aclaracion },
    ]);
    y += FILA_DATOS;
  }
}

/**
 * Encabezado de la tabla y un renglón por jugador.
 * @returns dónde termina la tabla
 */
function dibujarJugadores(
  lienzo: Lienzo,
  y: number,
  altoFila: number,
  jugadores: readonly JugadorPlanilla[],
): number {
  const anchos = [0.085, 0.415, 0.085, 0.415].map((parte) => parte * ANCHO);
  const letra = LETRA_JUGADOR;

  lienzo.fila(MARGEN.x, y, altoFila, [
    { ancho: anchos[0], texto: 'N° LBF', alinear: 'centro', letra },
    { ancho: anchos[1], texto: 'NOMBRE Y APELLIDO DEL JUGADOR', alinear: 'centro', letra },
    { ancho: anchos[2], texto: 'N°', alinear: 'centro', letra },
    { ancho: anchos[3], texto: 'FIRMA DEL JUGADOR', alinear: 'centro', letra },
  ]);
  for (const { numero, nombre, apellido } of jugadores) {
    y += altoFila;
    lienzo.fila(MARGEN.x, y, altoFila, [
      { ancho: anchos[0], texto: String(numero), alinear: 'centro', letra },
      { ancho: anchos[1], texto: `${nombre} ${apellido}`.toLocaleUpperCase('es-UY'), letra },
      { ancho: anchos[2] },
      { ancho: anchos[3] },
    ]);
  }
  return y + altoFila;
}

/**
 * Resultado. Lo que queda de hoja debajo es el espacio para firmar.
 */
function dibujarResultado(lienzo: Lienzo, finTabla: number): void {
  const sangria = 13;
  const ancho = (ANCHO - sangria) * 0.46;
  const y = finTabla + 7;

  lienzo.texto('RESULTADO DEL PARTIDO', MARGEN.x + sangria, finTabla + 2, ANCHO, 4.5);
  const lados: readonly (readonly [string, number])[] = [
    ['LOCATARIO', MARGEN.x + sangria],
    ['VISITANTE', MARGEN.x + ANCHO - ancho],
  ];
  for (const [equipo, x] of lados) {
    lienzo.fila(x, y, FILA_RESULTADO, [
      { ancho: ancho * 0.4, texto: equipo },
      { ancho: ancho * 0.6, texto: '(números)', alinear: 'derecha', letra: 8 },
    ]);
    lienzo.fila(x + ancho * 0.4, y + FILA_RESULTADO, FILA_RESULTADO, [
      { ancho: ancho * 0.6, texto: '(letras)', alinear: 'derecha', letra: 8 },
    ]);
  }
}
