/**
 * Reglas de los pases: cuándo se puede hacer uno y qué lo impide.
 *
 * - Entre temporadas: antes del inicio de la temporada de destino. TODO(C-08): ¿hay un plazo propio?
 *   Se paga el pase además de la inscripción (reglamento, art. 20).
 * - Durante la temporada: solo el día de pases, después del Apertura (reglamento, art. 20 bis). Pasan únicamente
 *   jugadores libres, hasta 3 por equipo, y el monto no se suma a la inscripción.
 * - Quien jugó en la liga oficial queda descartado por el resto de la temporada: no puede pasar a otro equipo.
 */

import { validarCupo } from "./cupos.js";
import { inscripcionActiva } from "./inscripcion.js";

/** @typedef {import('./modelos.js').Temporada} Temporada */
/** @typedef {import('./modelos.js').Inscripcion} Inscripcion */
/** @typedef {import('./modelos.js').TipoPase} TipoPase */
/** @typedef {import('./modelos.js').Motivo} Motivo */

/** @param {string} iso */
function fechaCorta(iso) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

/**
 * Qué tipo de pase se puede hacer en una fecha, o null si el período de pases está cerrado.
 * @param {Temporada} temporada  la temporada del equipo de destino
 * @param {string} fecha  `aaaa-mm-dd`
 * @returns {TipoPase | null}
 */
export function tipoDePase(temporada, fecha) {
  if (fecha < temporada.inicio) return "entre-temporadas"; // TODO(C-08): ¿desde cuándo?
  if (fecha === temporada.diaPases) return "dia-de-pases";
  return null;
}

/**
 * Estado del período de pases en una fecha, para mostrarlo en pantalla.
 * @param {Temporada} temporada
 * @param {string} fecha
 * @returns {{ abierto: boolean, tipo: TipoPase | null, texto: string }}
 */
export function periodoDePases(temporada, fecha) {
  const tipo = tipoDePase(temporada, fecha);
  if (tipo === "entre-temporadas") {
    return { abierto: true, tipo, texto: `Período entre temporadas: hasta el ${fechaCorta(temporada.inicio)}.` };
  }
  if (tipo === "dia-de-pases") return { abierto: true, tipo, texto: "Hoy es el día de pases." };
  if (fecha < temporada.diaPases) {
    return { abierto: false, tipo, texto: `El día de pases es el ${fechaCorta(temporada.diaPases)}.` };
  }
  return {
    abierto: false,
    tipo,
    texto: `El día de pases fue el ${fechaCorta(temporada.diaPases)}. El próximo período es entre temporadas.`,
  };
}

/**
 * Lo que se cobra por un pase, un renglón por cargo.
 * @param {TipoPase} tipo
 * @param {import('./modelos.js').ParametrosTemporada} p
 * @returns {{ concepto: string, monto: number, origen: 'inscripcion' | 'pase' }[]}
 */
export function cargosDePase(tipo, p) {
  if (tipo === "dia-de-pases") return [{ concepto: "Pase", monto: p.montoPaseEspecial, origen: "pase" }];
  return [
    { concepto: "Inscripción", monto: p.montoInscripcion, origen: "inscripcion" },
    { concepto: "Pase", monto: p.montoPase, origen: "pase" },
  ];
}

/**
 * Si un jugador se inscribe en condición de pase: la temporada anterior terminó en la lista de otro equipo
 * (reglamento, art. 20).
 * @param {{ fecha: string, equipoId: string }[]} listasAnteriores  sus inscripciones no anuladas de la temporada anterior
 * @param {string} equipoId  donde se inscribe
 * @returns {boolean}
 */
export function enCondicionDePase(listasAnteriores, equipoId) {
  const ultima = [...listasAnteriores].sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  return !!ultima && ultima.equipoId !== equipoId;
}

/**
 * Valida un pase. Devuelve los errores (vacío si se puede hacer).
 *
 * @param {Object} datos
 * @param {Temporada} datos.temporada  la del equipo de destino
 * @param {string} datos.fecha  día del pase
 * @param {string} datos.jugadorId
 * @param {string} datos.equipoDestinoId  EquipoTemporada de destino
 * @param {Inscripcion[]} datos.inscripcionesTemporada  todas las de la temporada de destino
 * @param {import('./modelos.js').Cupo | null} datos.cupo  en el equipo de destino; null: Libre
 * @param {import('./cupos.js').CuposEquipo} datos.cupos  lugares usados y topes del equipo de destino
 * @param {string | null} [datos.fechaNacimiento]
 * @param {number} datos.pasesEspeciales  jugadores que el equipo de destino ya sumó el día de pases
 * @returns {Motivo[]}
 */
export function validarPase({ temporada, fecha, jugadorId, equipoDestinoId, inscripcionesTemporada, cupo, cupos, fechaNacimiento = null, pasesEspeciales }) {
  /** @type {Motivo[]} */
  const errores = [];
  const periodo = periodoDePases(temporada, fecha);
  if (!periodo.abierto) errores.push({ codigo: "fuera-de-periodo", texto: `No es período de pases. ${periodo.texto}` });

  const actual = inscripcionActiva(inscripcionesTemporada, jugadorId, fecha);
  if (actual && actual.equipoTemporadaId === equipoDestinoId) {
    errores.push({ codigo: "mismo-equipo", texto: "El jugador ya está en la lista de buena fe de ese equipo." });
  }
  if (periodo.tipo === "dia-de-pases" && !actual) {
    errores.push({
      codigo: "sin-inscripcion",
      texto: "No está en ninguna lista de buena fe esta temporada. Inscribilo desde la lista de buena fe.",
    });
  }
  if (actual?.descartadoDesde && actual.descartadoDesde <= fecha) {
    errores.push({
      codigo: "descartado",
      texto: "Está descartado por jugar en la liga oficial: no puede cambiar de equipo esta temporada.",
    });
  }
  if (periodo.tipo === "dia-de-pases") {
    if (cupo || actual?.cupo) {
      errores.push({ codigo: "no-libre", texto: "El día de pases solo pueden cambiar de equipo los jugadores libres, sin cupo de Primera, Oriundo ni Juvenil." });
    }
    const tope = temporada.parametros.pasesEspecialesPorEquipo;
    if (pasesEspeciales >= tope) {
      errores.push({ codigo: "tope-pases", texto: `El equipo ya sumó ${tope} jugadores el día de pases, que es el máximo.` });
    }
  } else {
    errores.push(...validarCupo({ cupo, cupos, fechaNacimiento, anio: temporada.anio }));
  }
  return errores;
}
