/**
 * Reglas de sanciones: cumplimiento fecha a fecha, estado y sanciones automáticas
 * (por roja, por acumulación de amarillas y multa al equipo por expulsados acumulados).
 * Fuente: estatuto de la LSFC, capítulo VI (art. 70 a 72). Los números salen de los parámetros de la temporada.
 */

/** @typedef {import('./modelos.js').Sancion} Sancion */
/** @typedef {import('./modelos.js').EstadoSancion} EstadoSancion */
/** @typedef {import('./modelos.js').Partido} Partido */
/** @typedef {import('./modelos.js').EventoPartido} EventoPartido */
/** @typedef {import('./modelos.js').Temporada} Temporada */
/** @typedef {import('./modelos.js').Motivo} Motivo */

/**
 * Motivos frecuentes en los fallos del Tribunal de Penas (planilla de control 2026). Son sugerencias para
 * los formularios: se puede escribir otro.
 */
export const MOTIVOS_FRECUENTES = Object.freeze([
  "Doble amonestación",
  "Agresión",
  "Agresión a un juez",
  "Juego brusco grave",
  "Conducta violenta",
  "Insultos al árbitro",
  "Insultos a un rival",
  "Protestar un fallo arbitral",
  "Juego desleal",
  "Evitar una ocasión de gol",
]);

/** Integrantes del cuerpo técnico y delegados que se pueden suspender (estatuto, art. 71). */
export const ROLES_SANCIONABLES = Object.freeze({ tecnico: "Director técnico", ayudante: "Ayudante técnico", delegado: "Delegado" });

/**
 * Fechas de suspensión ya cumplidas antes de una fecha.
 * TODO(C-12): se descuenta una fecha por cada partido JUGADO por el equipo después del partido que
 * originó la sanción y antes de la fecha consultada. Una fecha libre o un partido suspendido no cuentan.
 * @param {Sancion} sancion
 * @param {Partido[]} partidosEquipo  partidos del equipo para el que se calcula
 * @param {string} fecha  `aaaa-mm-dd`
 * @returns {number}
 */
export function fechasCumplidas(sancion, partidosEquipo, fecha) {
  const jugados = partidosEquipo.filter(
    (p) => p.estado === "jugado" && p.dia !== null && p.dia > sancion.fecha && p.dia < fecha,
  ).length;
  return Math.min(jugados, sancion.fechas);
}

/**
 * Fechas de suspensión que le quedan para jugar en `fecha`.
 * Una sanción anulada, una multa o una sanción posterior a la fecha no suspenden.
 * @param {Sancion} sancion
 * @param {Partido[]} partidosEquipo
 * @param {string} fecha
 * @returns {number}
 */
export function fechasPendientes(sancion, partidosEquipo, fecha) {
  if (sancion.anulacion || sancion.tipo !== "suspension" || sancion.fecha >= fecha) return 0;
  return sancion.fechas - fechasCumplidas(sancion, partidosEquipo, fecha);
}

/**
 * Estado de una sanción en una fecha.
 * - Suspensión: vigente mientras le queden fechas.
 * - Multa: vigente mientras su cargo tenga saldo (`saldoMulta`, calculado con deuda.js).
 * @param {Sancion} sancion
 * @param {{ partidosEquipo?: Partido[], fecha: string, saldoMulta?: number }} contexto
 * @returns {EstadoSancion}
 */
export function estadoSancion(sancion, { partidosEquipo = [], fecha, saldoMulta = 0 }) {
  if (sancion.anulacion) return "anulada";
  if (sancion.tipo === "multa") return saldoMulta > 0 ? "vigente" : "cumplida";
  if (sancion.fecha >= fecha) return "vigente";
  return fechasPendientes(sancion, partidosEquipo, fecha) > 0 ? "vigente" : "cumplida";
}

/**
 * Cuenta eventos de un tipo que cumplen un filtro.
 * @param {EventoPartido[]} eventos
 * @param {'gol' | 'amarilla' | 'roja'} tipo
 * @param {(e: EventoPartido) => boolean} filtro
 */
function contar(eventos, tipo, filtro) {
  return eventos.filter((e) => e.tipo === tipo && filtro(e)).length;
}

/**
 * Múltiplos de `cada` que se cruzan al pasar de `antes` a `despues`: (antes, despues].
 * Por ejemplo, de 4 a 6 con cada 5 → [1] (se cruzó la 5.ª).
 * @param {number} antes
 * @param {number} despues
 * @param {number} cada
 * @returns {number[]} índices de cada cruce (1 = el primero de la temporada)
 */
function crucesDeUmbral(antes, despues, cada) {
  if (cada <= 0) return [];
  const cruces = [];
  for (let k = Math.floor(antes / cada) + 1; k * cada <= despues; k++) cruces.push(k);
  return cruces;
}

/**
 * Amarillas que cuentan para la acumulación de un jugador: si `rojaReinicia`, solo las posteriores a su
 * última roja (estatuto, art. 70 b). Los eventos tienen que venir en orden cronológico.
 * @param {EventoPartido[]} eventos  de una misma competencia (acumulado o Liguilla)
 * @param {string} jugadorId
 * @param {boolean} rojaReinicia
 * @returns {number}
 */
export function amarillasActivas(eventos, jugadorId, rojaReinicia) {
  let cuenta = 0;
  for (const e of eventos) {
    if (e.jugadorId !== jugadorId) continue;
    if (e.tipo === "amarilla") cuenta++;
    if (e.tipo === "roja" && rojaReinicia) cuenta = 0;
  }
  return cuenta;
}

/**
 * Umbrales de la competencia: la Liguilla cuenta amarillas y expulsados aparte (estatuto, art. 70 c y e).
 * @param {import('./modelos.js').ParametrosTemporada} p
 * @param {boolean} esLiguilla
 */
export function umbralesDeSancion(p, esLiguilla) {
  return {
    amarillas: esLiguilla ? p.amarillasPorFechaLiguilla : p.amarillasPorFecha,
    rojasMulta: esLiguilla ? p.rojasPorMultaLiguilla : p.rojasPorMulta,
  };
}

/**
 * Sanciones que genera automáticamente un formulario arbitral, según el estatuto (art. 70 y 71).
 * Devuelve borradores sin `id` ni `cargoId`: los completa la capa de datos al guardarlos.
 *
 * - Cada roja: suspensión automática de `fechasPorRoja` fechas, que empieza a cumplirse enseguida.
 *   El Tribunal de Penas fija después la pena definitiva (se registra como fallo).
 * - Amarillas: cada `amarillasPorFecha` (en la Liguilla, `amarillasPorFechaLiguilla`), 1 fecha.
 *   Si `rojaReiniciaAmarillas`, una roja vuelve la cuenta a cero.
 * - Cada `rojasPorMulta` expulsados del equipo (en la Liguilla, `rojasPorMultaLiguilla`, contando de cero):
 *   multa de `umMultaRojas` UM, que se duplica en cada reincidencia (2, 4, 8 UM…).
 *
 * @param {Object} datos
 * @param {Temporada} datos.temporada
 * @param {Partido} datos.partido  el partido del formulario (tiene que tener `dia`)
 * @param {EventoPartido[]} datos.eventos  eventos del formulario nuevo, en orden
 * @param {EventoPartido[]} datos.eventosPrevios  eventos ANTERIORES de la misma competencia, en orden cronológico
 * @param {boolean} [datos.esLiguilla]  el partido es de la Liguilla
 * @returns {Omit<Sancion, 'id' | 'cargoId'>[]}
 */
export function sancionesAutomaticas({ temporada, partido, eventos, eventosPrevios, esLiguilla = false }) {
  const p = temporada.parametros;
  const umbral = umbralesDeSancion(p, esLiguilla);
  const competencia = esLiguilla ? "la Liguilla" : "el campeonato";
  /** @type {Omit<Sancion, 'id' | 'cargoId'>[]} */
  const resultado = [];
  const base = {
    temporadaId: temporada.id,
    partidoId: partido.id,
    fecha: /** @type {string} */ (partido.dia),
    observaciones: "",
    anulacion: null,
  };

  // Rojas: una suspensión automática por cada roja.
  for (const e of eventos.filter((ev) => ev.tipo === "roja")) {
    resultado.push({
      ...base,
      tipo: "suspension",
      origen: "roja",
      jugadorId: e.jugadorId,
      inscripcionId: e.inscripcionId,
      equipoTemporadaId: e.equipoTemporadaId,
      fechas: p.fechasPorRoja,
      monto: 0,
      observaciones: "Pena automática hasta el fallo del Tribunal de Penas.",
    });
  }

  // Amarillas: por jugador, se recorre la temporada en orden y se cuentan los umbrales que cruza este partido.
  const conAmarilla = new Map();
  for (const e of eventos.filter((ev) => ev.tipo === "amarilla")) conAmarilla.set(e.jugadorId, e);
  for (const [jugadorId, e] of conAmarilla) {
    let cuenta = amarillasActivas(eventosPrevios, jugadorId, p.rojaReiniciaAmarillas);
    for (const ev of eventos) {
      if (ev.jugadorId !== jugadorId) continue;
      if (ev.tipo === "roja" && p.rojaReiniciaAmarillas) cuenta = 0;
      if (ev.tipo !== "amarilla") continue;
      cuenta++;
      if (umbral.amarillas > 0 && cuenta % umbral.amarillas === 0) {
        resultado.push({
          ...base,
          tipo: "suspension",
          origen: "acumulacion",
          jugadorId,
          inscripcionId: e.inscripcionId,
          equipoTemporadaId: e.equipoTemporadaId,
          fechas: 1,
          monto: 0,
          observaciones: `Acumuló ${cuenta} amarillas en ${competencia}.`,
        });
      }
    }
  }

  // Multa al equipo por expulsados acumulados en la competencia.
  const equipos = new Set(eventos.filter((ev) => ev.tipo === "roja").map((ev) => ev.equipoTemporadaId));
  for (const equipoTemporadaId of equipos) {
    const antes = contar(eventosPrevios, "roja", (ev) => ev.equipoTemporadaId === equipoTemporadaId);
    const despues = antes + contar(eventos, "roja", (ev) => ev.equipoTemporadaId === equipoTemporadaId);
    for (const k of crucesDeUmbral(antes, despues, umbral.rojasMulta)) {
      const um = p.umMultaRojas * 2 ** (k - 1);
      resultado.push({
        ...base,
        tipo: "multa",
        origen: "multa-rojas",
        jugadorId: null,
        inscripcionId: null,
        equipoTemporadaId,
        fechas: 0,
        monto: um * p.valorUm,
        observaciones: `${k * umbral.rojasMulta} expulsados del equipo en ${competencia}: multa de ${um} UM.`,
      });
    }
  }

  return resultado;
}

/**
 * Equipos que quedan observados por el Tribunal de Penas por tener muchos expulsados en un mismo partido
 * (estatuto, art. 70 f). Si reinciden, el estatuto prevé la pérdida de 3 puntos: eso lo resuelve el Tribunal.
 * TODO(C-11): el formulario solo registra rojas de jugadores; el estatuto cuenta también al cuerpo técnico y al delegado.
 * @param {EventoPartido[]} eventos  de un partido
 * @param {import('./modelos.js').ParametrosTemporada} parametros
 * @returns {string[]} ids de EquipoTemporada
 */
export function equiposObservados(eventos, parametros) {
  const rojas = new Map();
  for (const e of eventos) if (e.tipo === "roja") rojas.set(e.equipoTemporadaId, (rojas.get(e.equipoTemporadaId) ?? 0) + 1);
  return [...rojas].filter(([, n]) => parametros.expulsadosParaObservacion > 0 && n >= parametros.expulsadosParaObservacion).map(([id]) => id);
}

/**
 * Resumen de amarillas por jugador para el control de acumulación (como la hoja "Amarillas RESUMEN" de la liga).
 * @param {EventoPartido[]} eventos  de una misma competencia, en orden cronológico
 * @param {import('./modelos.js').ParametrosTemporada} parametros
 * @param {boolean} [esLiguilla]
 * @returns {{ jugadorId: string, inscripcionId: string, equipoTemporadaId: string, activas: number, total: number, enCapilla: boolean }[]}
 */
export function resumenAmarillas(eventos, parametros, esLiguilla = false) {
  const { amarillas: umbral } = umbralesDeSancion(parametros, esLiguilla);
  /** @type {Map<string, EventoPartido>} */
  const ultimo = new Map();
  const total = new Map();
  for (const e of eventos) {
    if (e.tipo !== "amarilla") continue;
    ultimo.set(e.jugadorId, e);
    total.set(e.jugadorId, (total.get(e.jugadorId) ?? 0) + 1);
  }
  return [...ultimo].map(([jugadorId, e]) => {
    const activas = amarillasActivas(eventos, jugadorId, parametros.rojaReiniciaAmarillas);
    return {
      jugadorId,
      inscripcionId: e.inscripcionId,
      equipoTemporadaId: e.equipoTemporadaId,
      activas,
      total: total.get(jugadorId) ?? 0,
      enCapilla: umbral > 0 && activas % umbral === umbral - 1,
    };
  });
}

/**
 * Avisos útiles de sanciones para un jugador en una fecha (no inhabilitan):
 * - "Cumple su última fecha de sanción en este partido".
 * - "Una amarilla más y suspende" (con las amarillas que cuentan: las posteriores a su última roja).
 * @param {Object} datos
 * @param {string} datos.jugadorId
 * @param {Sancion[]} datos.sanciones  del jugador
 * @param {Partido[]} datos.partidosEquipo
 * @param {EventoPartido[]} datos.eventosTemporada  eventos del acumulado en orden cronológico (se filtran por jugador)
 * @param {import('./modelos.js').ParametrosTemporada} datos.parametros
 * @param {string} fecha
 * @returns {Motivo[]}
 */
export function avisosDeSancion({ jugadorId, sanciones, partidosEquipo, eventosTemporada, parametros }, fecha) {
  /** @type {Motivo[]} */
  const avisos = [];
  const pendientes = sanciones.reduce((max, s) => Math.max(max, fechasPendientes(s, partidosEquipo, fecha)), 0);
  if (pendientes === 1) {
    avisos.push({ codigo: "ultima-fecha-sancion", texto: "Cumple su última fecha de sanción en este partido." });
  }

  // TODO(C-01): en la Liguilla el umbral es otro; los avisos usan el del acumulado.
  const amarillas = amarillasActivas(eventosTemporada, jugadorId, parametros.rojaReiniciaAmarillas);
  const umbral = parametros.amarillasPorFecha;
  if (umbral > 0 && amarillas % umbral === umbral - 1) {
    avisos.push({ codigo: "amarilla-mas", texto: `Tiene ${amarillas} amarillas: una más y suspende.` });
  }
  return avisos;
}
