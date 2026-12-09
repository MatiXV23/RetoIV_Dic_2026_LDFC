import { test } from "node:test";
import assert from "node:assert/strict";
import { amarillasActivas, avisosDeSancion, equiposObservados, estadoSancion, fechasCumplidas, fechasPendientes, resumenAmarillas, sancionesAutomaticas } from "./sanciones.js";

const parametros = {
  valorUm: 1800,
  valorUr: 1700,
  montoInscripcion: 450,
  montoPase: 450,
  montoPaseEspecial: 900,
  pasesEspecialesPorEquipo: 3,
  cuposPrimera: 3,
  cuposPrimeraEquipoNuevo: 1,
  cuposOriundo: 3,
  cuposJuvenil: 3,
  montoConfirmacion: null,
  montoDerechoProtesta: null,
  urEquipoNuevo: 4,
  amarillasPorFecha: 5,
  amarillasPorFechaLiguilla: 2,
  rojaReiniciaAmarillas: true,
  fechasPorRoja: 1,
  rojasPorMulta: 5,
  rojasPorMultaLiguilla: 3,
  umMultaRojas: 2,
  expulsadosParaObservacion: 5,
  multas: [{ id: "no-presentacion", concepto: "No se presentó a jugar", cantidad: 3, unidad: "UM", articulo: "Art. 72" }],
  penaExternaMinima: 10,
  puntosVictoria: 3,
  puntosEmpate: 1,
};

/** @type {import('./modelos.js').Temporada} */
const temporada = {
  id: "tem-2026",
  anio: 2026,
  nombre: "Temporada 2026",
  inicio: "2026-04-01",
  fin: "2026-12-20",
  cierreListaBuenaFe: "2026-04-04",
  diaPases: "2026-07-04",
  inicioLiguilla: "2026-12-19",
  parametros,
};

/** @returns {import('./modelos.js').Partido} */
function partido(dia, estado = "jugado", id = `par-${dia}`) {
  return {
    id,
    fechaId: "f",
    localId: "et-1",
    visitanteId: "et-2",
    canchaId: null,
    dia,
    horaInicio: null,
    horaFin: null,
    golesLocal: 0,
    golesVisitante: 0,
    estado,
  };
}

/** @returns {import('./modelos.js').Sancion} */
function suspension(datos = {}) {
  return {
    id: "san-1",
    temporadaId: "tem-2026",
    tipo: "suspension",
    origen: "roja",
    jugadorId: "jug-1",
    inscripcionId: "ins-1",
    equipoTemporadaId: "et-1",
    fechas: 2,
    monto: 0,
    partidoId: "par-2026-05-02",
    fecha: "2026-05-02",
    observaciones: "",
    cargoId: null,
    anulacion: null,
    ...datos,
  };
}

/** @returns {import('./modelos.js').EventoPartido} */
function evento(tipo, jugadorId = "jug-1", equipoTemporadaId = "et-1") {
  return { tipo, jugadorId, inscripcionId: `ins-${jugadorId}`, equipoTemporadaId, minuto: null };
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
  const multa = suspension({ tipo: "multa", origen: "multa-rojas", fechas: 0, monto: 3600, jugadorId: null });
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
  assert.equal(nuevas[0].fechas, parametros.fechasPorRoja);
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
  assert.equal(multa.monto, 2 * parametros.valorUm);
  assert.equal(multa.equipoTemporadaId, "et-1");

  const nueve = Array.from({ length: 9 }, (_, i) => evento("roja", `jug-${i + 10}`));
  const decima = sancionesAutomaticas({ temporada, partido: partido("2026-07-06"), eventos: [evento("roja")], eventosPrevios: nueve });
  assert.equal(decima.find((s) => s.tipo === "multa")?.monto, 4 * parametros.valorUm);
});

test("las rojas de otro equipo no cuentan para la multa", () => {
  const otras = Array.from({ length: 4 }, (_, i) => evento("roja", `jug-${i + 10}`, "et-2"));
  const nuevas = sancionesAutomaticas({ temporada, partido: partido("2026-06-06"), eventos: [evento("roja")], eventosPrevios: otras });
  assert.equal(nuevas.filter((s) => s.tipo === "multa").length, 0);
});

test("avisos: última fecha de sanción y una amarilla más", () => {
  const avisos = avisosDeSancion(
    {
      jugadorId: "jug-1",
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
  const sinReinicio = { ...temporada, parametros: { ...parametros, rojaReiniciaAmarillas: false } };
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
  assert.equal(multa.monto, 2 * parametros.valorUm);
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
  const uno = resumen.find((r) => r.jugadorId === "jug-1");
  assert.deepEqual([uno?.activas, uno?.total, uno?.enCapilla], [4, 5, true]);
  assert.equal(resumen.find((r) => r.jugadorId === "jug-2")?.enCapilla, false);
});

test("avisos: con una roja de por medio, no avisa la 5.ª amarilla", () => {
  const avisos = avisosDeSancion(
    { jugadorId: "jug-1", sanciones: [], partidosEquipo: partidos, eventosTemporada: [evento("amarilla"), evento("amarilla"), evento("roja"), evento("amarilla"), evento("amarilla")], parametros },
    "2026-05-23",
  );
  assert.deepEqual(avisos, []);
});
