/**
 * Formulario arbitral del partido en PDF, para completar a mano en la cancha.
 *
 * No usa DOM ni dependencias: funciona igual en el navegador y en Node. Lo único que importa es `pdf`, de esta carpeta.
 * Imprime la rueda, la fecha y los equipos; el resto queda en blanco. Siempre es una sola hoja, con las mismas
 * filas que el formulario en papel de la liga. Debajo de los jueces queda espacio libre para firmar.
 */

import { HOJA, armarPdf, crearLienzo, dibujarLogo, type Celda } from './pdf';

// Medidas en milímetros.
const MARGEN = { x: 13, arriba: 11 } as const;
const ANCHO = HOJA.ancho - 2 * MARGEN.x;
const FILA = 6;
const FILA_JUEZ = 7;
const ALTO_OBSERVACIONES = 20;

const FILAS_GOLES = 5;
const FILAS_AMARILLAS = 10;
const FILAS_EXPULSADOS = 6;

// Colores del formulario en papel (RGB de 0 a 1).
const VERDE = '0.83 0.87 0.7';
const ARENA = '0.87 0.87 0.8';
const MENTA = '0.75 0.89 0.8';
const GRIS = '0.94 0.94 0.94';

/**
 * Genera el formulario arbitral de un partido.
 *
 * @param num_fecha número de la fecha (entero)
 * @param rueda por ejemplo "Clausura" o "Liguilla"
 * @returns el archivo PDF
 */
export function generarFormularioArbitral(
  num_fecha: number,
  rueda: string,
  nombre_local: string,
  nombre_visitante: string,
): Uint8Array {
  return armarPdf(
    [hojaFormularioArbitral(num_fecha, rueda, nombre_local, nombre_visitante)],
    `Formulario arbitral - ${nombre_local} vs ${nombre_visitante} - Fecha ${num_fecha}`,
  );
}

/**
 * La hoja del formulario ya dibujada, para armar un PDF con ella o juntarla con otros formularios.
 * Recibe lo mismo que `generarFormularioArbitral`.
 */
export function hojaFormularioArbitral(
  num_fecha: number,
  rueda: string,
  nombre_local: string,
  nombre_visitante: string,
): string {
  if (!Number.isInteger(num_fecha)) throw new TypeError('num_fecha tiene que ser un número entero.');

  const lienzo = crearLienzo();
  const local = nombre_local.toLocaleUpperCase('es-UY');
  const visitante = nombre_visitante.toLocaleUpperCase('es-UY');
  const { x } = MARGEN;
  let y: number = MARGEN.arriba;

  /**
   * Dibuja una fila de la tabla y baja a la siguiente. El ancho de cada celda es una parte del total (de 0 a 1).
   */
  const fila = (celdas: readonly Celda[], alto = FILA): void => {
    lienzo.fila(
      x,
      y,
      alto,
      celdas.map((c) => ({ negrita: true, ...c, ancho: c.ancho * ANCHO })),
    );
    y += alto;
  };
  const filasVacias = (cantidad: number, anchos: readonly number[]): void => {
    for (let i = 0; i < cantidad; i++) fila(anchos.map((ancho) => ({ ancho })));
  };
  const titulo = (texto: string): void => {
    lienzo.texto(texto, x + 1, y + 3.5, ANCHO, 4, { negrita: true, letra: 10 });
    y += 8.5;
  };

  // ---------- Encabezado ----------
  dibujarLogo(lienzo, x + 12, y + 11, 11);
  lienzo.texto('LIGA SALTEÑA DE FÚTBOL COMERCIAL', x, y + 2, ANCHO, 6, { alinear: 'centro', letra: 15, negrita: true });
  lienzo.texto('FORMULARIO ARBITRAL DEL PARTIDO', x, y + 12, ANCHO, 6, { alinear: 'centro', letra: 13, negrita: true });
  y += 25;

  // ---------- Datos del partido ----------
  // La fecha ocupa las tres filas, a la derecha.
  const xFecha = x + 0.687 * ANCHO;
  lienzo.fila(xFecha, y, 3 * FILA, [
    { ancho: 0.098 * ANCHO, fondo: VERDE },
    { ancho: 0.215 * ANCHO, texto: String(num_fecha), alinear: 'centro', letra: 26, negrita: true },
  ]);
  lienzo.texto('FECHA', xFecha + 1.2, y + 1, 0.098 * ANCHO - 2.4, FILA, { negrita: true });
  lienzo.texto('TORNEO', xFecha + 1.2, y + FILA, 0.098 * ANCHO - 2.4, FILA, { negrita: true });
  fila([
    { ancho: 0.126, texto: 'DÍA', fondo: VERDE },
    { ancho: 0.188 },
    { ancho: 0.137, texto: 'RUEDA', fondo: VERDE },
    { ancho: 0.236, texto: rueda.toLocaleUpperCase('es-UY') },
  ]);
  fila([{ ancho: 0.126, texto: 'CANCHA', fondo: VERDE }, { ancho: 0.561 }]);
  fila([
    { ancho: 0.126, texto: 'COMIENZO', fondo: VERDE },
    { ancho: 0.188 },
    { ancho: 0.137, texto: 'FINALIZACIÓN', fondo: VERDE },
    { ancho: 0.236 },
  ]);

  // ---------- Resultado ----------
  titulo('RESULTADO DEL PARTIDO:');
  fila([
    { ancho: 0.451, texto: 'EQUIPOS', alinear: 'centro', fondo: ARENA },
    { ancho: 0.235, texto: 'GOLES EN NÚMEROS', alinear: 'centro', fondo: ARENA },
    { ancho: 0.314, texto: 'EN LETRAS', alinear: 'centro', fondo: ARENA },
  ]);
  const lados: readonly (readonly [string, string])[] = [
    ['LOCATARIO', local],
    ['VISITANTE', visitante],
  ];
  for (const [lado, equipo] of lados) {
    fila([
      { ancho: 0.126, texto: lado, fondo: VERDE },
      { ancho: 0.325, texto: equipo, alinear: 'centro', subrayado: equipo },
      { ancho: 0.235, texto: '(        )', alinear: 'centro' },
      { ancho: 0.314 },
    ]);
  }

  // ---------- Goles y amarillas: una mitad para cada equipo ----------
  const mitad = [0.05, 0.395, 0.055] as const;
  const encabezadoEquipos = (fondo: string): void =>
    fila([
      { ancho: 0.5, texto: `LOCATARIO: ${local}`, alinear: 'centro', subrayado: local, fondo },
      { ancho: 0.5, texto: `VISITANTE: ${visitante}`, alinear: 'centro', subrayado: visitante, fondo },
    ]);
  const encabezadoColumnas = (nombre: string, fondo?: string): void => {
    const columnas: Celda[] = ['N°', nombre, 'LBF'].map((texto, i) => ({
      ancho: mitad[i],
      texto,
      alinear: 'centro',
      ...(fondo ? { fondo } : {}),
    }));
    fila([...columnas, ...columnas]);
  };

  titulo('GOLES CONVERTIDOS POR:');
  encabezadoEquipos(MENTA);
  encabezadoColumnas('NOMBRE', MENTA);
  filasVacias(FILAS_GOLES, [...mitad, ...mitad]);

  titulo('TARJETAS AMARILLAS (Nro. y Nombre):');
  encabezadoEquipos(GRIS);
  encabezadoColumnas('Nombre');
  filasVacias(FILAS_AMARILLAS, [...mitad, ...mitad]);

  // ---------- Expulsados y observaciones ----------
  titulo('EXPULSADOS');
  const anchosExpulsados = [0.05, 0.265, 0.055, 0.18, 0.45] as const;
  fila(
    ['N°', 'Nombre y Apellido', 'LBF', 'Equipo', 'Causal'].map((texto, i) => ({
      ancho: anchosExpulsados[i],
      texto,
      fondo: VERDE,
    })),
  );
  filasVacias(FILAS_EXPULSADOS, anchosExpulsados);

  titulo('OBSERVACIONES');
  fila([{ ancho: 1 }], ALTO_OBSERVACIONES);

  // ---------- Jueces ----------
  y += 5;
  fila([
    { ancho: 0.175, texto: 'JUECES', fondo: VERDE },
    { ancho: 0.495, texto: 'NOMBRE', fondo: VERDE },
    { ancho: 0.33, texto: 'FIRMA', fondo: VERDE },
  ]);
  for (const juez of ['JUEZ CENTRAL', 'PRIMER LÍNEA', 'SEGUNDO LÍNEA']) {
    fila([{ ancho: 0.175, texto: juez, fondo: VERDE }, { ancho: 0.495 }, { ancho: 0.33 }], FILA_JUEZ);
  }

  return lienzo.contenido();
}
