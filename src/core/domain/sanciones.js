/**
 * Reglas de sanciones: cumplimiento fecha a fecha, estado y sanciones automáticas
 * (por roja, por acumulación de amarillas y multa al equipo por rojas acumuladas).
 */

/** @typedef {import('./modelos.js').Sancion} Sancion */
/** @typedef {import('./modelos.js').EstadoSancion} EstadoSancion */
/** @typedef {import('./modelos.js').Partido} Partido */
/** @typedef {import('./modelos.js').EventoPartido} EventoPartido */
/** @typedef {import('./modelos.js').Temporada} Temporada */
/** @typedef {import('./modelos.js').Motivo} Motivo */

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
 * Sanciones que genera automáticamente un formulario arbitral.
 * Devuelve borradores sin `id` ni `cargoId`: los completa la capa de datos al guardarlos.
 *
 * - Cada roja: suspensión de `fechasPorRoja` fechas (el cuerpo neutral la puede ampliar). TODO(C-11)
 * - Cada `amarillasPorFecha` amarillas acumuladas en la temporada: 1 fecha. TODO(C-11): ¿se reinician entre ruedas?
 * - Cada `rojasPorMulta` rojas acumuladas por el equipo en la temporada: multa de `umMultaRojas` UM,
 *   que se duplica en cada reincidencia (2, 4, 8 UM…). TODO(C-19)
 *
 * @param {Object} datos
 * @param {Temporada} datos.temporada
 * @param {Partido} datos.partido  el partido del formulario (tiene que tener `dia`)
 * @param {EventoPartido[]} datos.eventos  eventos del formulario nuevo
 * @param {EventoPartido[]} datos.eventosPrevios  eventos de la temporada ANTES de este formulario
 * @returns {Omit<Sancion, 'id' | 'cargoId'>[]}
 */
export function sancionesAutomaticas({ temporada, partido, eventos, eventosPrevios }) {
  const p = temporada.parametros;
  /** @type {Omit<Sancion, 'id' | 'cargoId'>[]} */
  const resultado = [];
  const base = {
    temporadaId: temporada.id,
    partidoId: partido.id,
    fecha: /** @type {string} */ (partido.dia),
    observaciones: "",
    anulacion: null,
  };

  // Rojas: una suspensión por cada roja.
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
    });
  }

  // Amarillas: por jugador, cuántos umbrales se cruzaron con este partido.
  const conAmarilla = new Map();
  for (const e of eventos.filter((ev) => ev.tipo === "amarilla")) conAmarilla.set(e.jugadorId, e);
  for (const [jugadorId, e] of conAmarilla) {
    const antes = contar(eventosPrevios, "amarilla", (ev) => ev.jugadorId === jugadorId);
    const despues = antes + contar(eventos, "amarilla", (ev) => ev.jugadorId === jugadorId);
    for (const _ of crucesDeUmbral(antes, despues, p.amarillasPorFecha)) {
      resultado.push({
        ...base,
        tipo: "suspension",
        origen: "acumulacion",
        jugadorId,
        inscripcionId: e.inscripcionId,
        equipoTemporadaId: e.equipoTemporadaId,
        fechas: 1,
        monto: 0,
        observaciones: `Acumuló ${despues} amarillas en la temporada.`,
      });
    }
  }

  // Multa al equipo por rojas acumuladas.
  const equipos = new Set(eventos.filter((ev) => ev.tipo === "roja").map((ev) => ev.equipoTemporadaId));
  for (const equipoTemporadaId of equipos) {
    const antes = contar(eventosPrevios, "roja", (ev) => ev.equipoTemporadaId === equipoTemporadaId);
    const despues = antes + contar(eventos, "roja", (ev) => ev.equipoTemporadaId === equipoTemporadaId);
    for (const k of crucesDeUmbral(antes, despues, p.rojasPorMulta)) {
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
        observaciones: `${k * p.rojasPorMulta}.ª roja del equipo en la temporada: multa de ${um} UM.`,
      });
    }
  }

  return resultado;
}

/**
 * Avisos útiles de sanciones para un jugador en una fecha (no inhabilitan):
 * - "Cumple su última fecha de sanción en este partido".
 * - "Una amarilla más y suspende".
 * @param {Object} datos
 * @param {string} datos.jugadorId
 * @param {Sancion[]} datos.sanciones  del jugador
 * @param {Partido[]} datos.partidosEquipo
 * @param {EventoPartido[]} datos.eventosTemporada  eventos de la temporada (se filtran por jugador)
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

  const amarillas = eventosTemporada.filter((e) => e.tipo === "amarilla" && e.jugadorId === jugadorId).length;
  const umbral = parametros.amarillasPorFecha;
  if (umbral > 0 && amarillas % umbral === umbral - 1) {
    avisos.push({ codigo: "amarilla-mas", texto: `Tiene ${amarillas} amarillas: una más y suspende.` });
  }
  return avisos;
}
