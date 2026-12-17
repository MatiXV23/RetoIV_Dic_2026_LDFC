/**
 * Reglas de los pases: cuándo se puede hacer uno y qué lo impide.
 *
 * - Entre temporadas: antes del inicio de la temporada de destino. TODO(C-08): ¿hay un plazo propio?
 *   Se paga el pase además de la inscripción (reglamento, art. 20).
 * - Durante la temporada: solo el día de pases, después del Apertura (reglamento, art. 20 bis). Pasan únicamente
 *   jugadores libres, hasta 3 por equipo, y el monto no se suma a la inscripción.
 * - Quien jugó en la liga oficial queda descartado por el resto de la temporada: no puede pasar a otro equipo.
 */

import { validarCupo, type CuposEquipo } from './cupos';
import { inscripcionActiva } from './inscripcion';
import type { Cupo, Inscripcion, Motivo, ParametrosTemporada, Temporada, TipoPase } from './modelos';

export interface PeriodoDePases {
  abierto: boolean;
  tipo: TipoPase | null;
  texto: string;
}

/** En pesos; si falta uno, vale el de la temporada. */
export interface MontosCobro {
  inscripcion?: number;
  pase?: number;
}

export interface CargoDePase {
  concepto: string;
  monto: number;
  origen: 'inscripcion' | 'pase';
}

export interface ListaAnteriorJugador {
  fecha: string;
  equipo_id: string;
}

export interface DatosValidarPase {
  /** La del equipo de destino. */
  temporada: Temporada;
  /** Día del pase. */
  fecha: string;
  jugador_id: string;
  /** EquipoTemporada de destino. */
  equipoDestinoId: string;
  /** Todas las de la temporada de destino. */
  inscripcionesTemporada: readonly Inscripcion[];
  /** En el equipo de destino; `null`: Libre. */
  cupo: Cupo | null;
  /** Lugares usados y topes del equipo de destino. */
  cupos: CuposEquipo;
  fecha_nacimiento?: string | null;
  /** Jugadores que el equipo de destino ya sumó el día de pases. */
  pasesEspeciales: number;
}

function fechaCorta(iso: string): string {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

/**
 * Qué tipo de pase se puede hacer en una fecha, o null si el período de pases está cerrado.
 * @param temporada la temporada del equipo de destino
 * @param fecha `aaaa-mm-dd`
 */
export function tipoDePase(temporada: Temporada, fecha: string): TipoPase | null {
  if (fecha < temporada.inicio) return 'entre-temporadas'; // TODO(C-08): ¿desde cuándo?
  if (fecha === temporada.dia_pases) return 'dia-de-pases';
  return null;
}

/**
 * Estado del período de pases en una fecha, para mostrarlo en pantalla.
 */
export function periodoDePases(temporada: Temporada, fecha: string): PeriodoDePases {
  const tipo = tipoDePase(temporada, fecha);
  if (tipo === 'entre-temporadas') {
    return { abierto: true, tipo, texto: `Período entre temporadas: hasta el ${fechaCorta(temporada.inicio)}.` };
  }
  if (tipo === 'dia-de-pases') return { abierto: true, tipo, texto: 'Hoy es el día de pases.' };
  if (fecha < temporada.dia_pases) {
    return { abierto: false, tipo, texto: `El día de pases es el ${fechaCorta(temporada.dia_pases)}.` };
  }
  return {
    abierto: false,
    tipo,
    texto: `El día de pases fue el ${fechaCorta(temporada.dia_pases)}. El próximo período es entre temporadas.`,
  };
}

/**
 * Lo que se cobra por un pase, un renglón por cargo. Los montos de la temporada son la sugerencia; el cuerpo
 * neutral puede fijar otros al registrar el pase. Un monto de 0 no genera cargo.
 * @param montos los que fijó el cuerpo neutral
 */
export function cargosDePase(
  tipo: TipoPase,
  p: ParametrosTemporada,
  montos: MontosCobro = {},
): CargoDePase[] {
  const cargos: CargoDePase[] =
    tipo === 'dia-de-pases'
      ? [{ concepto: 'Pase', monto: montos.pase ?? p.monto_pase_especial, origen: 'pase' }]
      : [
          { concepto: 'Inscripción', monto: montos.inscripcion ?? p.monto_inscripcion, origen: 'inscripcion' },
          { concepto: 'Pase', monto: montos.pase ?? p.monto_pase, origen: 'pase' },
        ];
  return cargos.filter((c) => c.monto > 0);
}

/**
 * Valida los montos que fija el cuerpo neutral al inscribir o registrar un pase: 0 o más (0 = no se cobra).
 */
export function validarMontosCobro(montos: MontosCobro): Motivo[] {
  const errores: Motivo[] = [];
  const campos = [
    ['inscripcion', 'de la inscripción'],
    ['pase', 'del pase'],
  ] as const;
  for (const [clave, que] of campos) {
    const valor = montos[clave];
    if (valor !== undefined && (!Number.isFinite(valor) || valor < 0)) {
      errores.push({
        codigo: `monto-${clave}`,
        texto: `Revisá el monto ${que}: escribí 0 o más, por ejemplo 450.`,
      });
    }
  }
  return errores;
}

/**
 * Si un jugador se inscribe en condición de pase: la temporada anterior terminó en la lista de otro equipo
 * (reglamento, art. 20).
 * @param listasAnteriores sus inscripciones no anuladas de la temporada anterior
 * @param equipoId donde se inscribe
 */
export function enCondicionDePase(listasAnteriores: readonly ListaAnteriorJugador[], equipoId: string): boolean {
  const ultima = [...listasAnteriores].sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  return !!ultima && ultima.equipo_id !== equipoId;
}

/**
 * Valida un pase. Devuelve los errores (vacío si se puede hacer).
 */
export function validarPase({
  temporada,
  fecha,
  jugador_id: jugadorId,
  equipoDestinoId,
  inscripcionesTemporada,
  cupo,
  cupos,
  fecha_nacimiento: fechaNacimiento = null,
  pasesEspeciales,
}: DatosValidarPase): Motivo[] {
  const errores: Motivo[] = [];
  const periodo = periodoDePases(temporada, fecha);
  if (!periodo.abierto) {
    errores.push({ codigo: 'fuera-de-periodo', texto: `No es período de pases. ${periodo.texto}` });
  }

  const actual = inscripcionActiva(inscripcionesTemporada, jugadorId, fecha);
  if (actual && actual.equipo_temporada_id === equipoDestinoId) {
    errores.push({ codigo: 'mismo-equipo', texto: 'El jugador ya está en la lista de buena fe de ese equipo.' });
  }
  if (periodo.tipo === 'dia-de-pases' && !actual) {
    errores.push({
      codigo: 'sin-inscripcion',
      texto: 'No está en ninguna lista de buena fe esta temporada. Inscribilo desde la lista de buena fe.',
    });
  }
  if (actual?.descartado_desde && actual.descartado_desde <= fecha) {
    errores.push({
      codigo: 'descartado',
      texto: 'Está descartado por jugar en la liga oficial: no puede cambiar de equipo esta temporada.',
    });
  }
  if (periodo.tipo === 'dia-de-pases') {
    if (cupo || actual?.cupo) {
      errores.push({
        codigo: 'no-libre',
        texto:
          'El día de pases solo pueden cambiar de equipo los jugadores libres, sin cupo de Primera, Oriundo ni Juvenil.',
      });
    }
    const tope = temporada.parametros.pases_especiales_por_equipo;
    if (pasesEspeciales >= tope) {
      errores.push({
        codigo: 'tope-pases',
        texto: `El equipo ya sumó ${tope} jugadores el día de pases, que es el máximo.`,
      });
    }
  } else {
    errores.push(...validarCupo({ cupo, cupos, fecha_nacimiento: fechaNacimiento, anio: temporada.anio }));
  }
  return errores;
}
