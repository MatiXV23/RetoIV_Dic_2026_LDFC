/**
 * Validación de las fechas clave y los parámetros de una temporada.
 * Los valores en sí no se deciden acá: los carga el cuerpo neutral cada año (el reglamento cambia).
 */

import type { Motivo, ParametrosTemporada, Temporada } from './modelos';

export type FechasClaveTemporada = Pick<Temporada, 'inicio' | 'fin' | 'dia_pases' | 'inicio_liguilla'>;
export type DatosTemporadaNueva = Pick<Temporada, 'anio' | 'inicio' | 'fin' | 'dia_pases' | 'inicio_liguilla'>;

/**
 * Las fechas clave tienen que estar dentro de la temporada y en orden:
 * día de pases ≤ inicio de la Liguilla. TODO(C-08, C-09)
 */
export function validarFechasClave(t: FechasClaveTemporada): Motivo[] {
  const errores: Motivo[] = [];
  const claves = [t.inicio, t.fin, t.dia_pases, t.inicio_liguilla];
  if (claves.some((f) => !f)) {
    errores.push({ codigo: 'incompleto', texto: 'Completá todas las fechas.' });
    return errores;
  }
  if (t.fin <= t.inicio) {
    errores.push({
      codigo: 'fin-antes-de-inicio',
      texto: 'El fin de la temporada tiene que ser después del inicio.',
    });
  }
  if ([t.dia_pases, t.inicio_liguilla].some((f) => f < t.inicio || f > t.fin)) {
    errores.push({
      codigo: 'fuera-de-temporada',
      texto: 'Las fechas clave tienen que estar dentro de la temporada.',
    });
  }
  if (t.inicio_liguilla < t.dia_pases) {
    errores.push({
      codigo: 'liguilla-antes-de-pases',
      texto: 'La Liguilla tiene que empezar después del día de pases.',
    });
  }
  return errores;
}

export function validarTemporadaNueva(t: DatosTemporadaNueva, otras: readonly Pick<Temporada, 'anio'>[]): Motivo[] {
  if (!Number.isInteger(t.anio) || t.anio < 1980 || t.anio > 2100) {
    return [{ codigo: 'anio', texto: 'Escribí el año con 4 números, por ejemplo 2027.' }];
  }
  if (otras.some((o) => o.anio === t.anio)) {
    return [{ codigo: 'repetida', texto: `La temporada ${t.anio} ya existe.` }];
  }
  const errores = validarFechasClave(t);
  if (t.inicio && !t.inicio.startsWith(String(t.anio))) {
    errores.push({
      codigo: 'otro-anio',
      texto: `La temporada ${t.anio} tiene que empezar en ${t.anio}. Revisá las fechas.`,
    });
  }
  return errores;
}

/** Parámetros que tienen que ser enteros mayores que cero. */
const ENTEROS_POSITIVOS = [
  ['amarillas_por_fecha', 'Amarillas para suspender'],
  ['amarillas_por_fecha_liguilla', 'Amarillas para suspender en la Liguilla'],
  ['fechas_por_roja', 'Fechas por roja'],
  ['rojas_por_multa', 'Expulsados para la multa'],
  ['rojas_por_multa_liguilla', 'Expulsados para la multa en la Liguilla'],
  ['expulsados_para_observacion', 'Expulsados en un partido para quedar observado'],
  ['pena_externa_minima', 'Partidos de pena externa'],
] as const;

/** Topes por equipo: enteros; con cero no se permite ninguno. */
const TOPES = [
  ['cupos_primera', 'Jugadores de Primera'],
  ['cupos_primera_equipo_nuevo', 'Primera adicional para un equipo nuevo'],
  ['cupos_oriundo', 'Oriundos'],
  ['cupos_juvenil', 'Juveniles'],
  ['pases_especiales_por_equipo', 'Pases por equipo el día de pases'],
] as const;

/** Parámetros que pueden ser cero pero no negativos. */
const NO_NEGATIVOS = [
  ['monto_inscripcion', 'Inscripción'],
  ['monto_pase', 'Pase entre temporadas'],
  ['monto_pase_especial', 'Pase del día de pases'],
  ['ur_equipo_nuevo', 'UR de equipo nuevo'],
  ['um_multa_rojas', 'UM de la multa por rojas'],
  ['puntos_victoria', 'Puntos por victoria'],
  ['puntos_empate', 'Puntos por empate'],
] as const;

const OPCIONALES_NO_NEGATIVOS = [
  ['monto_confirmacion', 'Confirmación'],
  ['monto_derecho_protesta', 'Derecho de protesta'],
] as const;

/**
 * Valida los parámetros numéricos. Los montos de confirmación y derecho de protesta pueden quedar
 * sin definir (null). TODO(C-14)
 */
export function validarParametros(p: ParametrosTemporada): Motivo[] {
  const errores: Motivo[] = [];
  for (const [clave, nombre] of ENTEROS_POSITIVOS) {
    const v = p[clave];
    if (!Number.isInteger(v) || v < 1) {
      errores.push({ codigo: clave, texto: `${nombre}: tiene que ser un número entero mayor que 0.` });
    }
  }
  for (const [clave, nombre] of TOPES) {
    const v = p[clave];
    if (!Number.isInteger(v) || v < 0) {
      errores.push({ codigo: clave, texto: `${nombre}: tiene que ser un número entero mayor o igual a 0.` });
    }
  }
  for (const [clave, nombre] of NO_NEGATIVOS) {
    const v = p[clave];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
      errores.push({ codigo: clave, texto: `${nombre}: tiene que ser un número mayor o igual a 0.` });
    }
  }
  for (const [clave, nombre] of OPCIONALES_NO_NEGATIVOS) {
    const v = p[clave];
    if (v !== null && (typeof v !== 'number' || !Number.isFinite(v) || v < 0)) {
      errores.push({
        codigo: clave,
        texto: `${nombre}: dejalo vacío si no está definido, o poné un monto mayor o igual a 0.`,
      });
    }
  }
  if (typeof p.roja_reinicia_amarillas !== 'boolean') {
    errores.push({
      codigo: 'roja_reinicia_amarillas',
      texto: 'Indicá si la roja vuelve a cero las amarillas.',
    });
  }
  if (p.puntos_empate > p.puntos_victoria) {
    errores.push({ codigo: 'puntos', texto: 'El empate no puede dar más puntos que la victoria.' });
  }
  return errores;
}
