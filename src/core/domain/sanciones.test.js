import { test } from "node:test";
import assert from "node:assert/strict";
import { amarillasActivas, avisosDeSancion, equiposObservados, estadoSancion, fechasCumplidas, fechasPendientes, resumenAmarillas, sancionesAutomaticas, validarSancionesRevisadas } from "./sanciones.js";

const parametros = {
  monto_inscripcion: 450,
  monto_pase: 450,
  monto_pase_especial: 900,
  pases_especiales_por_equipo: 3,
  cupos_primera: 3,
  cupos_primera_equipo_nuevo: 1,
  cupos_oriundo: 3,
  cupos_juvenil: 3,
  monto_confirmacion: null,
  monto_derecho_protesta: null,
  ur_equipo_nuevo: 4,
  amarillas_por_fecha: 5,
  amarillas_por_fecha_liguilla: 2,
  roja_reinicia_amarillas: true,
  fechas_por_roja: 1,
  rojas_por_multa: 5,
  rojas_por_multa_liguilla: 3,
  um_multa_rojas: 2,
  expulsados_para_observacion: 5,
  pena_externa_minima: 10,
  puntos_victoria: 3,
  puntos_empate: 1,
};

/** @type {import('./modelos.js').Temporada} */
const temporada = {
  id: "tem-2026",
  anio: 2026,
  nombre: "Temporada 2026",
  inicio: "2026-04-01",
  fin: "2026-12-20",
  dia_pases: "2026-07-04",
  inicio_liguilla: "2026-12-19",
  parametros,
};

/** @returns {import('./modelos.js').Partido} */
function partido(dia, estado = "jugado", id = `par-${dia}`) {
  return {
    id,
    fecha_id: "f",
    local_id: "et-1",
    visitante_id: "et-2",
    cancha_id: null,
    dia,
    hora_inicio: null,
    goles_local: 0,
    goles_visitante: 0,
    estado,
  };
}

/** @returns {import('./modelos.js').Sancion} */
function suspension(datos = {}) {
  return {
    id: "san-1",
    temporada_id: "tem-2026",
    tipo: "suspension",
    origen: "roja",
    jugador_id: "jug-1",
    inscripcion_id: "ins-1",
    equipo_temporada_id: "et-1",
    fechas: 2,
    monto: 0,
    partido_id: "par-2026-05-02",
    fecha: "2026-05-02",
    observaciones: "",
    cargo_id: null,
    anulacion: null,
    ...datos,
  };
}

/** @returns {import('./modelos.js').EventoPartido} */
function evento(tipo, jugadorId = "jug-1", equipoTemporadaId = "et-1") {
  return { tipo, jugador_id: jugadorId, inscripcion_id: `ins-${jugadorId}`, equipo_temporada_id: equipoTemporadaId, minuto: null };
}

const partidos = [
  partido("2026-05-02"), // el que originó la sanción
  partido("2026-05-09"),
  partido("2026-05-16", "suspendido"),
  partido("2026-05-23"),
  partido("2026-05-30", "programado"),
];

test("se descuenta una fecha por partido jugado después de la sanción", () => {
  const s = suspension();
  assert.equal(fechasCumplidas(s, partidos, "2026-05-09"), 0);
  assert.equal(fechasCumplidas(s, partidos, "2026-05-16"), 1);
  // el suspendido no cuenta
  assert.equal(fechasCumplidas(s, partidos, "2026-05-23"), 1);
  assert.equal(fechasCumplidas(s, partidos, "2026-05-30"), 2);
});

test("las fechas pendientes se calculan para la fecha pedida, no para hoy", () => {
  const s = suspension();
  // el mismo día del partido que la originó todavía no suspende
  assert.equal(fechasPendientes(s, partidos, "2026-05-02"), 0);
  assert.equal(fechasPendientes(s, partidos, "2026-05-09"), 2);
  assert.equal(fechasPendientes(s, partidos, "2026-05-23"), 1);
  assert.equal(fechasPendientes(s, partidos, "2026-05-30"), 0);
});

test("una sanción anulada no suspende y queda como anulada", () => {
  const s = suspension({ anulacion: { motivo: "Error de carga", responsable: "usr-1", fecha: "2026-05-03" } });
  assert.equal(fechasPendientes(s, partidos, "2026-05-09"), 0);
  assert.equal(estadoSancion(s, { partidosEquipo: partidos, fecha: "2026-05-09" }), "anulada");
});

test("estado de una suspensión: vigente y después cumplida", () => {
  const s = suspension();
  assert.equal(estadoSancion(s, { partidosEquipo: partidos, fecha: "2026-05-09" }), "vigente");
  assert.equal(estadoSancion(s, { partidosEquipo: partidos, fecha: "2026-05-30" }), "cumplida");
});

test("estado de una multa: vigente mientras tenga saldo", () => {
  const multa = suspension({ tipo: "multa", origen: "multa-rojas", fechas: 0, monto: 3600, jugador_id: null });
  assert.equal(estadoSancion(multa, { fecha: "2026-06-01", saldoMulta: 3600 }), "vigente");
  assert.equal(estadoSancion(multa, { fecha: "2026-06-01", saldoMulta: 0 }), "cumplida");
});

test("una roja genera una suspensión automática con las fechas de la temporada", () => {
  const nuevas = sancionesAutomaticas({
    temporada,
    partido: partido("2026-06-06"),
    eventos: [evento("roja")],
    eventosPrevios: [],
  });
  assert.equal(nuevas.length, 1);
  assert.equal(nuevas[0].tipo, "suspension");
  assert.equal(nuevas[0].origen, "roja");
  assert.equal(nuevas[0].fechas, parametros.fechas_por_roja);
  assert.equal(nuevas[0].fecha, "2026-06-06");
});

test("la 5.ª amarilla genera una fecha de suspensión, la 4.ª no", () => {
  const previas = Array.from({ length: 3 }, () => evento("amarilla"));
  const conCuatro = sancionesAutomaticas({ temporada, partido: partido("2026-06-06"), eventos: [evento("amarilla")], eventosPrevios: previas });
  assert.equal(conCuatro.length, 0);

  const conCinco = sancionesAutomaticas({
    temporada,
    partido: partido("2026-06-06"),
    eventos: [evento("amarilla")],
    eventosPrevios: [...previas, evento("amarilla")],
  });
  assert.equal(conCinco.length, 1);
  assert.equal(conCinco[0].origen, "acumulacion");
  assert.equal(conCinco[0].fechas, 1);
});

test("las amarillas de otros jugadores no se suman", () => {
  const previas = Array.from({ length: 4 }, () => evento("amarilla", "jug-2"));
  const nuevas = sancionesAutomaticas({ temporada, partido: partido("2026-06-06"), eventos: [evento("amarilla")], eventosPrevios: previas });
  assert.equal(nuevas.length, 0);
});

test("la 5.ª roja del equipo genera una multa de 2 UM, la 10.ª de 4 UM", () => {
  const cuatro = Array.from({ length: 4 }, (_, i) => evento("roja", `jug-${i + 10}`));
  const quinta = sancionesAutomaticas({ temporada, partido: partido("2026-06-06"), eventos: [evento("roja")], eventosPrevios: cuatro });
  const multa = quinta.find((s) => s.tipo === "multa");
  assert.ok(multa);
  assert.equal(multa.monto, 2);
  assert.equal(multa.unidad, "UM");
  assert.equal(multa.equipo_temporada_id, "et-1");

  const nueve = Array.from({ length: 9 }, (_, i) => evento("roja", `jug-${i + 10}`));
  const decima = sancionesAutomaticas({ temporada, partido: partido("2026-07-06"), eventos: [evento("roja")], eventosPrevios: nueve });
  assert.equal(decima.find((s) => s.tipo === "multa")?.monto, 4);
});

test("las rojas de otro equipo no cuentan para la multa", () => {
  const otras = Array.from({ length: 4 }, (_, i) => evento("roja", `jug-${i + 10}`, "et-2"));
  const nuevas = sancionesAutomaticas({ temporada, partido: partido("2026-06-06"), eventos: [evento("roja")], eventosPrevios: otras });
  assert.equal(nuevas.filter((s) => s.tipo === "multa").length, 0);
});

test("avisos: última fecha de sanción y una amarilla más", () => {
  const avisos = avisosDeSancion(
    {
      jugador_id: "jug-1",
      sanciones: [suspension()],
      partidosEquipo: partidos,
      eventosTemporada: Array.from({ length: 4 }, () => evento("amarilla")),
      parametros,
    },
    "2026-05-23",
  );
  assert.deepEqual(avisos.map((a) => a.codigo), ["ultima-fecha-sancion", "amarilla-mas"]);
});

test("estatuto art. 70 b: una roja vuelve a cero la cuenta de amarillas", () => {
  const previas = [evento("amarilla"), evento("amarilla"), evento("amarilla"), evento("roja"), evento("amarilla")];
  assert.equal(amarillasActivas(previas, "jug-1", true), 1);
  assert.equal(amarillasActivas(previas, "jug-1", false), 4);
  // Con la roja de por medio, la 5.ª amarilla de la temporada no suspende: es la 2.ª que cuenta.
  const nuevas = sancionesAutomaticas({ temporada, partido: partido("2026-06-06"), eventos: [evento("amarilla")], eventosPrevios: previas });
  assert.equal(nuevas.length, 0);
});

test("si la temporada no reinicia por roja, se cuentan todas las amarillas", () => {
  const sinReinicio = { ...temporada, parametros: { ...parametros, roja_reinicia_amarillas: false } };
  const previas = [evento("amarilla"), evento("amarilla"), evento("roja"), evento("amarilla"), evento("amarilla")];
  const nuevas = sancionesAutomaticas({ temporada: sinReinicio, partido: partido("2026-06-06"), eventos: [evento("amarilla")], eventosPrevios: previas });
  assert.equal(nuevas.filter((s) => s.origen === "acumulacion").length, 1);
});

test("una roja en el mismo partido reinicia antes de contar las amarillas siguientes", () => {
  const previas = Array.from({ length: 4 }, () => evento("amarilla"));
  const nuevas = sancionesAutomaticas({ temporada, partido: partido("2026-06-06"), eventos: [evento("roja"), evento("amarilla")], eventosPrevios: previas });
  assert.deepEqual(nuevas.map((s) => s.origen).sort(), ["roja"]);
});

test("estatuto art. 70 c: en la Liguilla suspenden 2 amarillas", () => {
  const nuevas = sancionesAutomaticas({ temporada, partido: partido("2026-12-19"), eventos: [evento("amarilla")], eventosPrevios: [evento("amarilla")], esLiguilla: true });
  assert.equal(nuevas.length, 1);
  assert.equal(nuevas[0].origen, "acumulacion");
  assert.match(nuevas[0].observaciones, /Liguilla/);
});

test("estatuto art. 70 e: en la Liguilla, multa cada 3 expulsados, contando de cero", () => {
  const dos = [evento("roja", "jug-10"), evento("roja", "jug-11")];
  const nuevas = sancionesAutomaticas({ temporada, partido: partido("2026-12-19"), eventos: [evento("roja")], eventosPrevios: dos, esLiguilla: true });
  const multa = nuevas.find((s) => s.tipo === "multa");
  assert.ok(multa);
  assert.equal(multa.monto, 2);
  assert.equal(multa.unidad, "UM");
});

test("la roja deja una pena automática a la espera del fallo del Tribunal", () => {
  const [roja] = sancionesAutomaticas({ temporada, partido: partido("2026-06-06"), eventos: [evento("roja")], eventosPrevios: [] });
  assert.match(roja.observaciones, /Tribunal de Penas/);
});

test("estatuto art. 70 f: equipo observado con 5 expulsados en un partido", () => {
  const cinco = Array.from({ length: 5 }, (_, i) => evento("roja", `jug-${i}`));
  assert.deepEqual(equiposObservados([...cinco, evento("roja", "jug-9", "et-2")], parametros), ["et-1"]);
  assert.deepEqual(equiposObservados(cinco.slice(0, 4), parametros), []);
});

test("resumen de amarillas: activas, total y en capilla", () => {
  const eventos = [evento("amarilla"), evento("roja"), ...Array.from({ length: 4 }, () => evento("amarilla")), evento("amarilla", "jug-2")];
  const resumen = resumenAmarillas(eventos, parametros);
  const uno = resumen.find((r) => r.jugador_id === "jug-1");
  assert.deepEqual([uno?.activas, uno?.total, uno?.enCapilla], [4, 5, true]);
  assert.equal(resumen.find((r) => r.jugador_id === "jug-2")?.enCapilla, false);
});

test("avisos: con una roja de por medio, no avisa la 5.ª amarilla", () => {
  const avisos = avisosDeSancion(
    { jugador_id: "jug-1", sanciones: [], partidosEquipo: partidos, eventosTemporada: [evento("amarilla"), evento("amarilla"), evento("roja"), evento("amarilla"), evento("amarilla")], parametros },
    "2026-05-23",
  );
  assert.deepEqual(avisos, []);
});

test("validarSancionesRevisadas: suspensiones de 1 fecha o más y multas mayores que 0", () => {
  assert.deepEqual(validarSancionesRevisadas([{ tipo: "suspension", fechas: 2, monto: 0 }, { tipo: "multa", fechas: 0, monto: 1.5 }]), []);
  assert.deepEqual(validarSancionesRevisadas([{ tipo: "suspension", fechas: 0, monto: 0 }, { tipo: "multa", fechas: 0, monto: 0 }]).map((e) => e.codigo), ["fechas", "monto"]);
  assert.deepEqual(validarSancionesRevisadas([{ tipo: "suspension", fechas: 1.5, monto: 0 }]).map((e) => e.codigo), ["fechas"]);
});
