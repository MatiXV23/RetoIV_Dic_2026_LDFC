/**
 * Validación de las fechas clave y los parámetros de una temporada.
 * Los valores en sí no se deciden acá: los carga el cuerpo neutral cada año (el reglamento cambia).
 */

/** @typedef {import('./modelos.js').Temporada} Temporada */
/** @typedef {import('./modelos.js').ParametrosTemporada} ParametrosTemporada */
/** @typedef {import('./modelos.js').Motivo} Motivo */

/**
 * Las fechas clave tienen que estar dentro de la temporada y en orden:
 * cierre de la lista de buena fe ≤ día de pases ≤ inicio de la Liguilla. TODO(C-08, C-09)
 * @param {Pick<Temporada, 'inicio' | 'fin' | 'cierreListaBuenaFe' | 'diaPases' | 'inicioLiguilla'>} t
 * @returns {Motivo[]}
 */
export function validarFechasClave(t) {
  /** @type {Motivo[]} */
  const errores = [];
  const claves = [t.inicio, t.fin, t.cierreListaBuenaFe, t.diaPases, t.inicioLiguilla];
  if (claves.some((f) => !f)) {
    errores.push({ codigo: "incompleto", texto: "Completá todas las fechas." });
    return errores;
  }
  if (t.fin <= t.inicio) {
    errores.push({ codigo: "fin-antes-de-inicio", texto: "El fin de la temporada tiene que ser después del inicio." });
  }
  if ([t.cierreListaBuenaFe, t.diaPases, t.inicioLiguilla].some((f) => f < t.inicio || f > t.fin)) {
    errores.push({ codigo: "fuera-de-temporada", texto: "Las fechas clave tienen que estar dentro de la temporada." });
  }
  if (t.diaPases < t.cierreListaBuenaFe) {
    errores.push({ codigo: "pases-antes-de-lista", texto: "El día de pases tiene que ser después del cierre de la lista de buena fe." });
  }
  if (t.inicioLiguilla < t.diaPases) {
    errores.push({ codigo: "liguilla-antes-de-pases", texto: "La Liguilla tiene que empezar después del día de pases." });
  }
  return errores;
}

/**
 * @param {Pick<Temporada, 'anio' | 'inicio' | 'fin' | 'cierreListaBuenaFe' | 'diaPases' | 'inicioLiguilla'>} t
 * @param {Pick<Temporada, 'anio'>[]} otras
 * @returns {Motivo[]}
 */
export function validarTemporadaNueva(t, otras) {
  if (!Number.isInteger(t.anio) || t.anio < 1980 || t.anio > 2100) return [{ codigo: "anio", texto: "Escribí el año con 4 números, por ejemplo 2027." }];
  if (otras.some((o) => o.anio === t.anio)) return [{ codigo: "repetida", texto: `La temporada ${t.anio} ya existe.` }];
  const errores = validarFechasClave(t);
  if (t.inicio && !t.inicio.startsWith(String(t.anio))) {
    errores.push({ codigo: "otro-anio", texto: `La temporada ${t.anio} tiene que empezar en ${t.anio}. Revisá las fechas.` });
  }
  return errores;
}

/** Parámetros que tienen que ser enteros mayores que cero. */
const ENTEROS_POSITIVOS = /** @type {const} */ ([
  ["amarillasPorFecha", "Amarillas para suspender"],
  ["amarillasPorFechaLiguilla", "Amarillas para suspender en la Liguilla"],
  ["fechasPorRoja", "Fechas por roja"],
  ["rojasPorMulta", "Expulsados para la multa"],
  ["rojasPorMultaLiguilla", "Expulsados para la multa en la Liguilla"],
  ["expulsadosParaObservacion", "Expulsados en un partido para quedar observado"],
  ["penaExternaMinima", "Partidos de pena externa"],
]);

/** Topes por equipo: enteros; con cero no se permite ninguno. */
const TOPES = /** @type {const} */ ([
  ["cuposPrimera", "Jugadores de Primera"],
  ["cuposPrimeraEquipoNuevo", "Primera adicional para un equipo nuevo"],
  ["cuposOriundo", "Oriundos"],
  ["cuposJuvenil", "Juveniles"],
  ["pasesEspecialesPorEquipo", "Pases por equipo el día de pases"],
]);

/** Parámetros que pueden ser cero pero no negativos. */
const NO_NEGATIVOS = /** @type {const} */ ([
  ["valorUm", "Valor de la UM"],
  ["valorUr", "Valor de la UR"],
  ["montoInscripcion", "Inscripción"],
  ["montoPase", "Pase entre temporadas"],
  ["montoPaseEspecial", "Pase del día de pases"],
  ["urEquipoNuevo", "UR de equipo nuevo"],
  ["umMultaRojas", "UM de la multa por rojas"],
  ["puntosVictoria", "Puntos por victoria"],
  ["puntosEmpate", "Puntos por empate"],
]);

/**
 * Valida los parámetros numéricos. Los montos de confirmación y derecho de protesta pueden quedar
 * sin definir (null). TODO(C-14)
 * @param {ParametrosTemporada} p
 * @returns {Motivo[]}
 */
export function validarParametros(p) {
  /** @type {Motivo[]} */
  const errores = [];
  for (const [clave, nombre] of ENTEROS_POSITIVOS) {
    const v = p[clave];
    if (!Number.isInteger(v) || v < 1) errores.push({ codigo: clave, texto: `${nombre}: tiene que ser un número entero mayor que 0.` });
  }
  for (const [clave, nombre] of TOPES) {
    const v = p[clave];
    if (!Number.isInteger(v) || v < 0) errores.push({ codigo: clave, texto: `${nombre}: tiene que ser un número entero mayor o igual a 0.` });
  }
  for (const [clave, nombre] of NO_NEGATIVOS) {
    const v = p[clave];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) errores.push({ codigo: clave, texto: `${nombre}: tiene que ser un número mayor o igual a 0.` });
  }
  for (const [clave, nombre] of /** @type {const} */ ([["montoConfirmacion", "Confirmación"], ["montoDerechoProtesta", "Derecho de protesta"]])) {
    const v = p[clave];
    if (v !== null && (typeof v !== "number" || !Number.isFinite(v) || v < 0)) {
      errores.push({ codigo: clave, texto: `${nombre}: dejalo vacío si no está definido, o poné un monto mayor o igual a 0.` });
    }
  }
  if (typeof p.rojaReiniciaAmarillas !== "boolean") {
    errores.push({ codigo: "rojaReiniciaAmarillas", texto: "Indicá si la roja vuelve a cero las amarillas." });
  }
  for (const multa of p.multas ?? []) {
    if (typeof multa.cantidad !== "number" || !Number.isFinite(multa.cantidad) || multa.cantidad < 0) {
      errores.push({ codigo: `multa-${multa.id}`, texto: `${multa.concepto}: tiene que ser un número mayor o igual a 0.` });
    }
  }
  if (p.puntosEmpate > p.puntosVictoria) {
    errores.push({ codigo: "puntos", texto: "El empate no puede dar más puntos que la victoria." });
  }
  return errores;
}
