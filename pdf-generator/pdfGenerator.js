/**
 * Genera en PDF los formularios en blanco de un partido de la Liga Salteña de Fútbol Comercial:
 *
 * - `generarPlanillaJugadores`: la lista de buena fe de un equipo, para firmar. Si no entra en una hoja, sigue en otra:
 *   los datos del partido van solo en la primera, y el resultado y el espacio para firmar, solo en la última.
 * - `generarFormularioArbitral`: el formulario de los jueces, siempre en una hoja.
 *
 * Sin dependencias ni DOM: funciona igual en el navegador y en Node. Las dos devuelven el PDF como `Uint8Array`.
 */

/** Hoja oficio en milímetros, como los formularios en papel de la liga. */
const HOJA = { ancho: 216, alto: 356 };

// ======================================================================
// Planilla de jugadores
// ======================================================================

/**
 * Lo que la planilla necesita de cada jugador. `numero_lbf` es el número de la lista de buena fe, no el de la camiseta. Las inscripciones de la base ya traen `numero_lbf`, `nombre` y `apellido`.
 * @typedef {Object} JugadorPlanilla
 * @property {number} numero_lbf
 * @property {string} nombre
 * @property {string} apellido
 */

// Medidas en milímetros; los tamaños de letra, en puntos.
const MARGEN_PLANILLA = { x: 20, arriba: 11, abajo: 10 };
const ANCHO_PLANILLA = HOJA.ancho - 2 * MARGEN_PLANILLA.x;

const LETRA_JUGADOR = 8.8;
const FILA_DATOS = 5.2;
const FILA_RESULTADO = 5.6;

/** Dónde empieza la tabla de jugadores en la primera hoja, debajo de los datos del partido. */
const INICIO_TABLA = MARGEN_PLANILLA.arriba + 23 + FILA_DATOS + 3 + 6 * FILA_DATOS + 3;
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
 * @param {number} num_fecha  número de la fecha (entero)
 * @param {string} nombre_equipo
 * @param {boolean} es_local  true: locatario; false: visitante. El nombre del rival queda en blanco.
 * @param {JugadorPlanilla[]} jugadores  se imprimen ordenados por número
 * @returns {Uint8Array} el archivo PDF
 */
export function generarPlanillaJugadores(num_fecha, nombre_equipo, es_local, jugadores) {
  return armarPdf(
    hojasPlanillaJugadores(num_fecha, nombre_equipo, es_local, jugadores),
    `Planilla de jugadores - ${nombre_equipo} - Fecha ${num_fecha}`,
  );
}

/**
 * Dibuja las hojas de la planilla.
 * @param {number} num_fecha
 * @param {string} nombre_equipo
 * @param {boolean} es_local
 * @param {JugadorPlanilla[]} jugadores
 * @returns {string[]}
 */
function hojasPlanillaJugadores(num_fecha, nombre_equipo, es_local, jugadores) {
  if (!Number.isInteger(num_fecha)) throw new TypeError("num_fecha tiene que ser un número entero.");

  const ordenados = [...jugadores].sort((a, b) => a.numero_lbf - b.numero_lbf);
  const { altoFila, cantidades } = repartirEnHojas(ordenados.length);

  let desde = 0;
  return cantidades.map((cantidad, i) => {
    const lienzo = crearLienzo();
    const esPrimera = i === 0;
    const esUltima = i === cantidades.length - 1;

    if (esPrimera) dibujarDatosPartido(lienzo, num_fecha, nombre_equipo, es_local);
    const finTabla = dibujarJugadores(
      lienzo,
      esPrimera ? INICIO_TABLA : MARGEN_PLANILLA.arriba,
      altoFila,
      ordenados.slice(desde, desde + cantidad),
    );
    if (esUltima) dibujarResultado(lienzo, finTabla);
    if (cantidades.length > 1) {
      lienzo.texto(`Hoja ${i + 1} de ${cantidades.length}`, MARGEN_PLANILLA.x, HOJA.alto - 8, ANCHO_PLANILLA, 4, { alinear: "derecha", letra: 8 });
    }

    desde += cantidad;
    return lienzo.contenido();
  });
}

/**
 * Decide cuántos jugadores van en cada hoja y el alto de las filas.
 * @param {number} total
 * @returns {{ altoFila: number, cantidades: number[] }}
 */
function repartirEnHojas(total) {
  const fin = HOJA.alto - MARGEN_PLANILLA.abajo;

  // ¿Entra todo en una hoja? (el + 1 es el encabezado de la tabla)
  const altoUnaHoja = (fin - INICIO_TABLA - ALTO_CIERRE) / (total + 1);
  if (altoUnaHoja >= FILA_MINIMA) return { altoFila: Math.min(FILA_MAXIMA, altoUnaHoja), cantidades: [total] };

  const entran = (/** @type {number} */ alto) => Math.floor(alto / FILA_VARIAS_HOJAS) - 1;
  const enPrimera = entran(fin - INICIO_TABLA);
  const enIntermedia = entran(fin - MARGEN_PLANILLA.arriba);
  const enUltima = entran(fin - MARGEN_PLANILLA.arriba - ALTO_CIERRE);

  const cantidades = [];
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

/**
 * @param {Lienzo} lienzo
 * @param {number} numFecha
 * @param {string} nombreEquipo
 * @param {boolean} esLocal
 */
function dibujarDatosPartido(lienzo, numFecha, nombreEquipo, esLocal) {
  const { x } = MARGEN_PLANILLA;
  let y = MARGEN_PLANILLA.arriba;

  dibujarLogo(lienzo, x + 11, y + 10, 10);
  lienzo.texto("LIGA SALTEÑA DE FÚTBOL COMERCIAL", x, y + 3.5, ANCHO_PLANILLA, 5, { alinear: "centro", letra: 11 });
  lienzo.texto("FORMULARIO DE PARTIDO", x, y + 13, ANCHO_PLANILLA, 5, { alinear: "centro", letra: 11 });
  lienzo.texto(`FECHA ${numFecha}`, x, y + 13, ANCHO_PLANILLA, 5, { alinear: "derecha", letra: 11 });
  y += 23;

  // Solo va impreso el equipo de esta planilla; el rival se escribe a mano.
  const equipo = nombreEquipo.toLocaleUpperCase("es-UY");
  const anchoLocal = ANCHO_PLANILLA * 0.49;
  const anchoVisitante = ANCHO_PLANILLA * 0.43;
  lienzo.fila(x, y, FILA_DATOS, [
    { ancho: anchoLocal * 0.42, texto: "LOCATARIO", alinear: "centro" },
    { ancho: anchoLocal * 0.58, texto: esLocal ? equipo : "", alinear: "centro" },
  ]);
  lienzo.fila(x + ANCHO_PLANILLA - anchoVisitante, y, FILA_DATOS, [
    { ancho: anchoVisitante * 0.6, texto: esLocal ? "" : equipo, alinear: "centro" },
    { ancho: anchoVisitante * 0.4, texto: "VISITANTE", alinear: "centro" },
  ]);
  y += FILA_DATOS + 3;

  const filas = [
    ["CAMPEONATO", "FIRMA del DT. TÉCNICO", "ACLARACIÓN DE FIRMA"],
    ["DÍA", "*", "*"],
    ["CANCHA", "FIRMA del AY. TÉCNICO", "ACLARACIÓN DE FIRMA"],
    ["FECHA", "*", "*"],
    ["HORA COMIENZO", "FIRMA DEL DELEGADO", "ACLARACIÓN DE FIRMA"],
    ["HORA FINALIZACIÓN", "*", "*"],
  ];
  for (const [dato, firma, aclaracion] of filas) {
    lienzo.fila(x, y, FILA_DATOS, [
      { ancho: ANCHO_PLANILLA * 0.235, texto: dato, alinear: "centro" },
      { ancho: ANCHO_PLANILLA * 0.255 },
      { ancho: ANCHO_PLANILLA * 0.255, texto: firma },
      { ancho: ANCHO_PLANILLA * 0.255, texto: aclaracion },
    ]);
    y += FILA_DATOS;
  }
}

/**
 * Encabezado de la tabla y un renglón por jugador.
 * @param {Lienzo} lienzo
 * @param {number} y
 * @param {number} altoFila
 * @param {JugadorPlanilla[]} jugadores
 * @returns {number} dónde termina la tabla
 */
function dibujarJugadores(lienzo, y, altoFila, jugadores) {
  const anchos = [0.085, 0.415, 0.085, 0.415].map((parte) => parte * ANCHO_PLANILLA);
  const letra = LETRA_JUGADOR;

  lienzo.fila(MARGEN_PLANILLA.x, y, altoFila, [
    { ancho: anchos[0], texto: "N° LBF", alinear: "centro", letra },
    { ancho: anchos[1], texto: "NOMBRE Y APELLIDO DEL JUGADOR", alinear: "centro", letra },
    { ancho: anchos[2], texto: "N°", alinear: "centro", letra },
    { ancho: anchos[3], texto: "FIRMA DEL JUGADOR", alinear: "centro", letra },
  ]);
  for (const { numero_lbf, nombre, apellido } of jugadores) {
    y += altoFila;
    lienzo.fila(MARGEN_PLANILLA.x, y, altoFila, [
      { ancho: anchos[0], texto: String(numero_lbf), alinear: "centro", letra },
      { ancho: anchos[1], texto: `${nombre} ${apellido}`.toLocaleUpperCase("es-UY"), letra },
      { ancho: anchos[2] },
      { ancho: anchos[3] },
    ]);
  }
  return y + altoFila;
}

/**
 * Resultado. Lo que queda de hoja debajo es el espacio para firmar.
 * @param {Lienzo} lienzo
 * @param {number} finTabla
 */
function dibujarResultado(lienzo, finTabla) {
  const sangria = 13;
  const ancho = (ANCHO_PLANILLA - sangria) * 0.46;
  const y = finTabla + 7;

  lienzo.texto("RESULTADO DEL PARTIDO", MARGEN_PLANILLA.x + sangria, finTabla + 2, ANCHO_PLANILLA, 4.5);
  for (const [equipo, x] of /** @type {[string, number][]} */ ([
    ["LOCATARIO", MARGEN_PLANILLA.x + sangria],
    ["VISITANTE", MARGEN_PLANILLA.x + ANCHO_PLANILLA - ancho],
  ])) {
    lienzo.fila(x, y, FILA_RESULTADO, [
      { ancho: ancho * 0.4, texto: equipo },
      { ancho: ancho * 0.6, texto: "(números)", alinear: "derecha", letra: 8 },
    ]);
    lienzo.fila(x + ancho * 0.4, y + FILA_RESULTADO, FILA_RESULTADO, [
      { ancho: ancho * 0.6, texto: "(letras)", alinear: "derecha", letra: 8 },
    ]);
  }
}

// ======================================================================
// Formulario arbitral
// ======================================================================

// Medidas en milímetros.
const MARGEN_ARBITRAL = { x: 13, arriba: 11 };
const ANCHO_ARBITRAL = HOJA.ancho - 2 * MARGEN_ARBITRAL.x;
const FILA = 6;
const FILA_JUEZ = 7;
const ALTO_OBSERVACIONES = 20;

const FILAS_GOLES = 5;
const FILAS_AMARILLAS = 10;
const FILAS_EXPULSADOS = 6;

// Colores del formulario en papel (RGB de 0 a 1).
const VERDE = "0.83 0.87 0.7";
const ARENA = "0.87 0.87 0.8";
const MENTA = "0.75 0.89 0.8";
const GRIS = "0.94 0.94 0.94";

/**
 * Genera el formulario arbitral de un partido.
 *
 * @param {number} num_fecha  número de la fecha (entero)
 * @param {string} rueda  por ejemplo "Segunda rueda" o "Liguilla"
 * @param {string} nombre_local
 * @param {string} nombre_visitante
 * @returns {Uint8Array} el archivo PDF
 */
export function generarFormularioArbitral(num_fecha, rueda, nombre_local, nombre_visitante) {
  return armarPdf(
    [hojaFormularioArbitral(num_fecha, rueda, nombre_local, nombre_visitante)],
    `Formulario arbitral - ${nombre_local} vs ${nombre_visitante} - Fecha ${num_fecha}`,
  );
}

/**
 * Dibuja la hoja del formulario.
 * @param {number} num_fecha
 * @param {string} rueda
 * @param {string} nombre_local
 * @param {string} nombre_visitante
 * @returns {string}
 */
function hojaFormularioArbitral(num_fecha, rueda, nombre_local, nombre_visitante) {
  if (!Number.isInteger(num_fecha)) throw new TypeError("num_fecha tiene que ser un número entero.");

  const lienzo = crearLienzo();
  const local = nombre_local.toLocaleUpperCase("es-UY");
  const visitante = nombre_visitante.toLocaleUpperCase("es-UY");
  const { x } = MARGEN_ARBITRAL;
  let y = MARGEN_ARBITRAL.arriba;

  /**
   * Dibuja una fila de la tabla y baja a la siguiente. El ancho de cada celda es una parte del total (de 0 a 1).
   * @param {Celda[]} celdas
   * @param {number} [alto]
   */
  const fila = (celdas, alto = FILA) => {
    lienzo.fila(x, y, alto, celdas.map((c) => ({ negrita: true, ...c, ancho: c.ancho * ANCHO_ARBITRAL })));
    y += alto;
  };
  /** @param {number} cantidad @param {number[]} anchos */
  const filasVacias = (cantidad, anchos) => {
    for (let i = 0; i < cantidad; i++) fila(anchos.map((ancho) => ({ ancho })));
  };
  /** @param {string} texto */
  const titulo = (texto) => {
    lienzo.texto(texto, x + 1, y + 3.5, ANCHO_ARBITRAL, 4, { negrita: true, letra: 10 });
    y += 8.5;
  };

  // ---------- Encabezado ----------
  dibujarLogo(lienzo, x + 12, y + 11, 11);
  lienzo.texto("LIGA SALTEÑA DE FÚTBOL COMERCIAL", x, y + 2, ANCHO_ARBITRAL, 6, { alinear: "centro", letra: 15, negrita: true });
  lienzo.texto("FORMULARIO ARBITRAL DEL PARTIDO", x, y + 12, ANCHO_ARBITRAL, 6, { alinear: "centro", letra: 13, negrita: true });
  y += 25;

  // ---------- Datos del partido ----------
  // La fecha ocupa las tres filas, a la derecha.
  const xFecha = x + 0.687 * ANCHO_ARBITRAL;
  lienzo.fila(xFecha, y, 3 * FILA, [
    { ancho: 0.098 * ANCHO_ARBITRAL, fondo: VERDE },
    { ancho: 0.215 * ANCHO_ARBITRAL, texto: String(num_fecha), alinear: "centro", letra: 26, negrita: true },
  ]);
  lienzo.texto("FECHA", xFecha + 1.2, y + 1, 0.098 * ANCHO_ARBITRAL - 2.4, FILA, { negrita: true });
  lienzo.texto("TORNEO", xFecha + 1.2, y + FILA, 0.098 * ANCHO_ARBITRAL - 2.4, FILA, { negrita: true });
  fila([
    { ancho: 0.126, texto: "DÍA", fondo: VERDE },
    { ancho: 0.188 },
    { ancho: 0.137, texto: "RUEDA", fondo: VERDE },
    { ancho: 0.236, texto: rueda.toLocaleUpperCase("es-UY") },
  ]);
  fila([{ ancho: 0.126, texto: "CANCHA", fondo: VERDE }, { ancho: 0.561 }]);
  fila([
    { ancho: 0.126, texto: "COMIENZO", fondo: VERDE },
    { ancho: 0.188 },
    { ancho: 0.137, texto: "FINALIZACIÓN", fondo: VERDE },
    { ancho: 0.236 },
  ]);

  // ---------- Resultado ----------
  titulo("RESULTADO DEL PARTIDO:");
  fila([
    { ancho: 0.451, texto: "EQUIPOS", alinear: "centro", fondo: ARENA },
    { ancho: 0.235, texto: "GOLES EN NÚMEROS", alinear: "centro", fondo: ARENA },
    { ancho: 0.314, texto: "EN LETRAS", alinear: "centro", fondo: ARENA },
  ]);
  for (const [lado, equipo] of [["LOCATARIO", local], ["VISITANTE", visitante]]) {
    fila([
      { ancho: 0.126, texto: lado, fondo: VERDE },
      { ancho: 0.325, texto: equipo, alinear: "centro", subrayado: equipo },
      { ancho: 0.235, texto: "(        )", alinear: "centro" },
      { ancho: 0.314 },
    ]);
  }

  // ---------- Goles y amarillas: una mitad para cada equipo ----------
  const mitad = [0.05, 0.395, 0.055];
  /** @param {string} fondo */
  const encabezadoEquipos = (fondo) =>
    fila([
      { ancho: 0.5, texto: `LOCATARIO: ${local}`, alinear: "centro", subrayado: local, fondo },
      { ancho: 0.5, texto: `VISITANTE: ${visitante}`, alinear: "centro", subrayado: visitante, fondo },
    ]);
  /** @param {string} nombre @param {string} [fondo] */
  const encabezadoColumnas = (nombre, fondo) => {
    const columnas = ["N°", nombre, "LBF"].map((texto, i) => ({ ancho: mitad[i], texto, alinear: /** @type {const} */ ("centro"), fondo }));
    fila([...columnas, ...columnas]);
  };

  titulo("GOLES CONVERTIDOS POR:");
  encabezadoEquipos(MENTA);
  encabezadoColumnas("NOMBRE", MENTA);
  filasVacias(FILAS_GOLES, [...mitad, ...mitad]);

  titulo("TARJETAS AMARILLAS (Nro. y Nombre):");
  encabezadoEquipos(GRIS);
  encabezadoColumnas("Nombre");
  filasVacias(FILAS_AMARILLAS, [...mitad, ...mitad]);

  // ---------- Expulsados y observaciones ----------
  titulo("EXPULSADOS");
  const anchosExpulsados = [0.05, 0.265, 0.055, 0.18, 0.45];
  fila(["N°", "Nombre y Apellido", "LBF", "Equipo", "Causal"].map((texto, i) => ({ ancho: anchosExpulsados[i], texto, fondo: VERDE })));
  filasVacias(FILAS_EXPULSADOS, anchosExpulsados);

  titulo("OBSERVACIONES");
  fila([{ ancho: 1 }], ALTO_OBSERVACIONES);

  // ---------- Jueces ----------
  y += 5;
  fila([
    { ancho: 0.175, texto: "JUECES", fondo: VERDE },
    { ancho: 0.495, texto: "NOMBRE", fondo: VERDE },
    { ancho: 0.33, texto: "FIRMA", fondo: VERDE },
  ]);
  for (const juez of ["JUEZ CENTRAL", "PRIMER LÍNEA", "SEGUNDO LÍNEA"]) {
    fila([{ ancho: 0.175, texto: juez, fondo: VERDE }, { ancho: 0.495 }, { ancho: 0.33 }], FILA_JUEZ);
  }

  return lienzo.contenido();
}

// ======================================================================
// Dibujo en PDF (interno)
// ======================================================================

// Medidas en milímetros desde la esquina superior izquierda (se pasan a puntos PDF al dibujar); letra en puntos.
// Los colores son RGB de 0 a 1, como los espera PDF: "1 0.4 0".

const PUNTOS_POR_MM = 72 / 25.4;

const LETRA = 9.5;

// Anchos de cada letra (milésimas del tamaño) para los caracteres 32 a 126. Son los de las fuentes estándar de PDF.
const ANCHOS_HELVETICA = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556,
  556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
const ANCHOS_HELVETICA_NEGRITA = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556,
  556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611,
  611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];

/**
 * @typedef {Object} OpcionesTexto
 * @property {'izquierda' | 'centro' | 'derecha'} [alinear]
 * @property {number} [letra]  tamaño en puntos; se achica si el texto no entra
 * @property {boolean} [negrita]
 * @property {string} [subrayado]  final del texto que va subrayado (por ejemplo, el nombre del equipo)
 */

/** @typedef {OpcionesTexto & { ancho: number, texto?: string, fondo?: string }} Celda */

/** @typedef {ReturnType<typeof crearLienzo>} Lienzo */

/** Junta las instrucciones de dibujo de una hoja. */
function crearLienzo() {
  const px = (/** @type {number} */ mm) => (mm * PUNTOS_POR_MM).toFixed(2);
  // En PDF el eje vertical crece hacia arriba.
  const py = (/** @type {number} */ mm) => ((HOJA.alto - mm) * PUNTOS_POR_MM).toFixed(2);
  /** @type {string[]} */
  const instrucciones = [`${px(0.25)} w`];

  /**
   * Texto de un renglón, centrado en alto dentro de la caja.
   * @param {string} contenido
   * @param {number} x
   * @param {number} y
   * @param {number} ancho
   * @param {number} alto
   * @param {OpcionesTexto} [opciones]
   */
  function texto(contenido, x, y, ancho, alto, { alinear = "izquierda", letra = LETRA, negrita = false, subrayado = "" } = {}) {
    const anchoNatural = (medir(contenido, negrita) * letra) / PUNTOS_POR_MM;
    const ajuste = Math.min(1, ancho / anchoNatural);
    const sobra = ancho - anchoNatural * ajuste;
    const inicio = x + (alinear === "centro" ? sobra / 2 : alinear === "derecha" ? sobra : 0);
    // 0,72 es el alto de las mayúsculas de Helvetica.
    const base = y + alto / 2 + (0.72 * letra * ajuste) / PUNTOS_POR_MM / 2;
    instrucciones.push(
      `BT /${negrita ? "F2" : "F1"} ${(letra * ajuste).toFixed(2)} Tf ${px(inicio)} ${py(base)} Td (${aWinAnsi(contenido)}) Tj ET`,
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
     * @param {number} x
     * @param {number} y
     * @param {number} alto
     * @param {Celda[]} celdas
     */
    fila(x, y, alto, celdas) {
      const aire = 1.2;
      for (const { ancho, texto: contenido, fondo, ...opciones } of celdas) {
        const caja = `${px(x)} ${py(y + alto)} ${px(ancho)} ${px(alto)} re`;
        instrucciones.push(fondo ? `q ${fondo} rg ${caja} B Q` : `${caja} S`);
        if (contenido) texto(contenido, x + aire, y, ancho - 2 * aire, alto, opciones);
        x += ancho;
      }
    },

    /** @param {number[][]} puntos @param {string} color */
    poligono(puntos, color) {
      const trazo = puntos.map(([x, y], i) => `${px(x)} ${py(y)} ${i ? "l" : "m"}`).join(" ");
      instrucciones.push(`q ${color} rg ${trazo} h f Q`);
    },

    /** @param {number} cx @param {number} cy @param {number} r @param {string} color */
    circulo(cx, cy, r, color) {
      const k = r * 0.5523; // aproxima un cuarto de círculo con una curva de Bézier
      const p = (/** @type {number} */ dx, /** @type {number} */ dy) => `${px(cx + dx)} ${py(cy + dy)}`;
      instrucciones.push(
        `q ${color} rg ${p(r, 0)} m ${p(r, k)} ${p(k, r)} ${p(0, r)} c ${p(-k, r)} ${p(-r, k)} ${p(-r, 0)} c ` +
          `${p(-r, -k)} ${p(-k, -r)} ${p(0, -r)} c ${p(k, -r)} ${p(r, -k)} ${p(r, 0)} c f Q`,
      );
    },

    contenido: () => instrucciones.join("\n"),
  };
}

/**
 * Logo provisorio de la liga: círculo naranja con el molinete blanco de 7 aspas.
 * @param {Lienzo} lienzo
 * @param {number} cx
 * @param {number} cy
 * @param {number} radio
 */
function dibujarLogo(lienzo, cx, cy, radio) {
  // Las 3 franjas de la primera aspa, con el círculo de radio 150.
  const franjas = [
    [[7.33, 7.26], [91.79, 39.68], [86.82, 49.62], [11.6, 20.75]],
    [[15.06, 31.66], [81.93, 57.33], [74.75, 66.42], [19.33, 45.15]],
    [[22.79, 56.06], [67.93, 73.39], [58.03, 81.44], [27.06, 69.55]],
  ];
  const escala = radio / 150;

  lienzo.circulo(cx, cy, radio, "1 0.4 0");
  for (let aspa = 0; aspa < 7; aspa++) {
    const giro = (aspa * 2 * Math.PI) / 7;
    const [cos, sen] = [Math.cos(giro), Math.sin(giro)];
    for (const franja of franjas) {
      lienzo.poligono(
        franja.map(([px, py]) => [cx + (px * cos - py * sen) * escala, cy + (px * sen + py * cos) * escala]),
        "1 1 1",
      );
    }
  }
}

/**
 * Ancho del texto para un tamaño de letra de 1 punto. Las letras con tilde miden como su letra base.
 * @param {string} texto
 * @param {boolean} negrita
 * @returns {number}
 */
function medir(texto, negrita) {
  const anchos = negrita ? ANCHOS_HELVETICA_NEGRITA : ANCHOS_HELVETICA;
  let total = 0;
  for (const c of texto.normalize("NFD").replace(/\p{M}/gu, "")) {
    total += anchos[c.charCodeAt(0) - 32] ?? 556;
  }
  return total / 1000;
}

/**
 * Pasa el texto a la codificación de la fuente y escapa los caracteres especiales de PDF.
 * Una letra que la fuente no tiene (por ejemplo `č`) pierde el signo; si no hay equivalente, queda `?`.
 * @param {string} texto
 * @returns {string} un carácter por byte
 */
function aWinAnsi(texto) {
  const representable = /^[\x20-\x7e\xa0-\xff]$/;
  return [...texto.normalize("NFC")]
    .map((c) => {
      if (representable.test(c)) return c;
      const base = c.normalize("NFD")[0];
      return representable.test(base) ? base : "?";
    })
    .join("")
    .replace(/[\\()]/g, "\\$&");
}

/**
 * Arma el archivo PDF: catálogo, hojas, fuentes y tabla de posiciones.
 * @param {string[]} hojas  instrucciones de dibujo de cada hoja (`lienzo.contenido()`)
 * @param {string} titulo
 * @returns {Uint8Array}
 */
function armarPdf(hojas, titulo) {
  const idHoja = (/** @type {number} */ i) => 6 + i * 2;
  const medida = `${(HOJA.ancho * PUNTOS_POR_MM).toFixed(2)} ${(HOJA.alto * PUNTOS_POR_MM).toFixed(2)}`;
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R /Lang (es-UY) /ViewerPreferences << /DisplayDocTitle true >> >>",
    `<< /Type /Pages /Count ${hojas.length} /Kids [${hojas.map((_, i) => `${idHoja(i)} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    `<< /Title (${aWinAnsi(titulo)}) >>`,
    ...hojas.flatMap((contenido, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${medida}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${idHoja(i) + 1} 0 R >>`,
      `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`,
    ]),
  ];

  // Cada carácter es un byte, así que las posiciones se cuentan con `length`.
  let pdf = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
  const posiciones = objetos.map((objeto, i) => {
    const posicion = pdf.length;
    pdf += `${i + 1} 0 obj\n${objeto}\nendobj\n`;
    return posicion;
  });
  const inicioTabla = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  pdf += posiciones.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${inicioTabla}\n%%EOF\n`;

  return Uint8Array.from(pdf, (c) => c.charCodeAt(0));
}
