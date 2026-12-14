/** Flujos reales de repositorios con almacenamiento aislado, sin tocar la demo del navegador. */
import { test } from "node:test";
import assert from "node:assert/strict";

const memoria = new Map();
globalThis.localStorage = { getItem: (k) => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v), removeItem: (k) => memoria.delete(k) };
const { listar, reiniciarDemo, obtener } = await import("./almacen.js");
const { crearCargo, registrarMovimiento, anularMovimiento, cargosDeEquipo, listarMovimientos } = await import("./contabilidad.js");
const { contextoTemporada, habilitacionEnContexto, habilitacionDeEquipoEnContexto } = await import("./habilitaciones.js");
const { hacerPase, anularPase } = await import("./pases.js");
const { buscarJugadores, historialJugador } = await import("./jugadores.js");
const { saldoCargo } = await import("../domain/deuda.js");

const fecha = "2026-12-05";
const responsable = "usr-prueba";
const movimiento = (cargoId, monto, dia = fecha) => ({ cargo_id: cargoId, monto, fecha: dia, responsable, tipo: "ingreso", concepto: "Pago de multa ficticia", rubro: "Multas", comprobante: "PRUEBA", observaciones: "" });

test("pagar una multa habilita al equipo, conserva el estado anterior y anular el pago vuelve a bloquearlo", async () => {
  await reiniciarDemo();
  let ctx = await contextoTemporada("tem-2026");
  const et = [...ctx.equiposTemporada.values()].find((et) => habilitacionDeEquipoEnContexto(ctx, et.id, fecha).habilitado);
  const cargo = await crearCargo({ temporada_id: "tem-2026", equipo_temporada_id: et.id, inscripcion_id: null, monto: 3600, concepto: "Multa de prueba", origen: "multa", origen_id: null, fecha: "2026-12-03" });
  ctx = await contextoTemporada("tem-2026");
  assert.equal(habilitacionDeEquipoEnContexto(ctx, et.id, fecha).habilitado, false);
  await registrarMovimiento(movimiento(cargo.id, 1000, "2026-12-04"));
  const pago = await registrarMovimiento(movimiento(cargo.id, 2600));
  ctx = await contextoTemporada("tem-2026");
  assert.equal(habilitacionDeEquipoEnContexto(ctx, et.id, fecha).habilitado, true);
  assert.equal(habilitacionDeEquipoEnContexto(ctx, et.id, "2026-12-04").habilitado, false);
  await assert.rejects(registrarMovimiento(movimiento(cargo.id, 1)), /supera el saldo/);
  await anularMovimiento(pago.id, { motivo: "Corrección de prueba", responsable });
  ctx = await contextoTemporada("tem-2026");
  assert.equal(habilitacionDeEquipoEnContexto(ctx, et.id, fecha).habilitado, false);
  assert.equal((await listarMovimientos()).find((m) => m.id === pago.id).anulacion.motivo, "Corrección de prueba");
});

test("un pago a una multa en UM descuenta del monto restante al valor del día y anularlo lo repone", async () => {
  await reiniciarDemo();
  const ctx = await contextoTemporada("tem-2026");
  const et = [...ctx.equiposTemporada.values()][0];
  // Seed: la UM vale $ 1.800 desde marzo de 2026.
  const cargo = await crearCargo({ temporada_id: "tem-2026", equipo_temporada_id: et.id, inscripcion_id: null, unidad: "UM", monto: 2, concepto: "Multa en UM", origen: "multa", origen_id: null, fecha: "2026-12-03" });
  assert.equal(cargo.monto_restante, 2);
  const pago = await registrarMovimiento(movimiento(cargo.id, 900));
  assert.equal(pago.cotizacion, 1800);
  assert.equal(pago.monto_cancelado, 0.5);
  assert.equal((await obtener("cargos", cargo.id)).monto_restante, 1.5);
  await assert.rejects(registrarMovimiento(movimiento(cargo.id, 2701)), /supera el saldo/);
  await anularMovimiento(pago.id, { motivo: "Corrección de prueba", responsable });
  assert.equal((await obtener("cargos", cargo.id)).monto_restante, 2);
});

test("pase: cambia la inscripción, genera un solo cargo y la anulación conserva los tres registros", async () => {
  await reiniciarDemo();
  const inscripciones = await listar("inscripciones");
  const origen = inscripciones.find((i) => !i.baja && !i.anulacion && !i.descartado_desde && !i.cupo && i.fecha < "2026-08-01");
  const destino = (await listar("equiposTemporada")).find((et) => et.id !== origen.equipo_temporada_id);
  const antes = (await cargosDeEquipo(destino.id)).length;
  const r = await hacerPase({ jugador_id: origen.jugador_id, equipoDestinoId: destino.id, cupo: null, fecha: "2026-08-01", usuarioId: responsable });
  assert.equal(r.ok, true);
  assert.equal(r.inscripcion.firma_validada_el, null);
  assert.equal((await obtener("inscripciones", origen.id)).baja.pase_id, r.pase.id);
  assert.equal((await cargosDeEquipo(destino.id)).length, antes + 1);
  const ctx = await contextoTemporada("tem-2026");
  assert.equal(habilitacionEnContexto(ctx, origen, "2026-07-31").motivos.some((m) => m.codigo === "baja"), false);
  const cargo = await obtener("cargos", r.pase.cargo_id);
  assert.equal(cargo.inscripcion_id, r.inscripcion.id);
  assert.equal(cargo.monto, ctx.temporada.parametros.monto_pase_especial);
  await anularPase(r.pase.id, { motivo: "Error de prueba", responsable });
  assert.equal((await obtener("inscripciones", origen.id)).baja, null);
  assert.ok((await obtener("inscripciones", r.inscripcion.id)).anulacion);
  assert.ok((await obtener("pases", r.pase.id)).anulacion);
  assert.equal(saldoCargo(await obtener("cargos", cargo.id), [], fecha), 0);
  const historia = await historialJugador(origen.jugador_id);
  assert.ok(historia.inscripciones.some((i) => i.id === r.inscripcion.id && i.anulacion));
});

test("el buscador oculta cédula y motivos privados de otros equipos para el delegado", async () => {
  await reiniciarDemo();
  const ctx = await contextoTemporada("tem-2026");
  const i = ctx.inscripciones.find((i) => !i.baja);
  const j = ctx.jugadores.get(i.jugador_id);
  const otro = [...ctx.equipos.values()].find((e) => e.id !== ctx.equiposTemporada.get(i.equipo_temporada_id).equipo_id);
  const usuario = { id: "delegado-prueba", rol: "delegado", equipo_id: otro.id };
  const opciones = { usuario, temporada_id: "tem-2026", hoy: fecha, limite: 1000 };
  assert.equal((await buscarJugadores(j.cedula, opciones)).resultados.some((r) => r.jugador.id === j.id), false);
  const r = (await buscarJugadores(`${j.nombre} ${j.apellido}`, opciones)).resultados.find((r) => r.jugador.id === j.id);
  assert.equal(r.verDatosPersonales, false);
  assert.ok(r.habilitacion.motivos.every((m) => m.codigo === "restringido"));
});

test("entre temporadas se cobran la inscripción y el pase, por Pases o por la lista, y anular el pase anula los dos cargos", async () => {
  await reiniciarDemo();
  const { crearTemporada, obtenerTemporada } = await import("./temporadas.js");
  const { inscribirJugador } = await import("./inscripciones.js");
  const base = await obtenerTemporada("tem-2026");
  const { temporada } = await crearTemporada({ anio: 2027, inicio: "2027-04-01", fin: "2027-12-20", dia_pases: "2027-08-01", inicio_liguilla: "2027-12-01" }, base, { conEquipos: true });
  const participaciones = await listar("equiposTemporada");
  const equipoDe = (id) => participaciones.find((p) => p.id === id).equipo_id;
  const destino = participaciones.find((p) => p.temporada_id === temporada.id);
  const deOtros = (await listar("inscripciones")).filter((i) => !i.baja && !i.anulacion && equipoDe(i.equipo_temporada_id) !== destino.equipo_id);
  const propio = (await listar("inscripciones")).find((i) => !i.baja && !i.anulacion && equipoDe(i.equipo_temporada_id) === destino.equipo_id);
  const cargosDe = async (inscripcionId) => (await cargosDeEquipo(destino.id)).filter((c) => c.inscripcion_id === inscripcionId);

  const r = await hacerPase({ jugador_id: deOtros[0].jugador_id, equipoDestinoId: destino.id, cupo: null, fecha, usuarioId: responsable });
  assert.equal(r.ok, true);
  assert.deepEqual((await cargosDe(r.inscripcion.id)).map((c) => c.monto), [450, 450]);
  await anularPase(r.pase.id, { motivo: "Error de prueba", responsable });
  assert.ok((await cargosDe(r.inscripcion.id)).every((c) => c.anulacion));

  const inscribir = async (jugadorId) => inscribirJugador({ equipo_temporada_id: destino.id, cedula: (await obtener("jugadores", jugadorId)).cedula, nombre: "", apellido: "", fecha_nacimiento: "", cupo: null, penaOfiPartidos: 0, fecha, usuarioId: responsable });
  const deOtro = await inscribir(deOtros[1].jugador_id);
  assert.equal(deOtro.conPase, true);
  assert.equal((await cargosDe(deOtro.inscripcion.id)).length, 2);
  const delMismo = await inscribir(propio.jugador_id);
  assert.equal(delMismo.conPase, false);
  assert.equal((await cargosDe(delMismo.inscripcion.id)).length, 1);
});

test("el seed respeta los topes de cupos y de pases del reglamento", async () => {
  await reiniciarDemo();
  const { cuposDeEquipo } = await import("./inscripciones.js");
  const inscripciones = await listar("inscripciones");
  for (const et of await listar("equiposTemporada")) {
    for (const { usados, tope } of Object.values(await cuposDeEquipo(et.id))) assert.ok(usados <= tope);
    const llegaron = (await listar("pases")).map((p) => inscripciones.find((i) => i.id === p.inscripcion_destino_id)).filter((i) => i.equipo_temporada_id === et.id);
    assert.ok(llegaron.length <= 3 && llegaron.every((i) => !i.cupo));
  }
});

test("el cuerpo neutral fija los montos al inscribir y al hacer un pase; un 0 no genera cargo", async () => {
  await reiniciarDemo();
  const { crearTemporada, obtenerTemporada } = await import("./temporadas.js");
  const { inscribirJugador } = await import("./inscripciones.js");
  const base = await obtenerTemporada("tem-2026");
  const { temporada } = await crearTemporada({ anio: 2027, inicio: "2027-04-01", fin: "2027-12-20", dia_pases: "2027-08-01", inicio_liguilla: "2027-12-01" }, base, { conEquipos: true });
  const participaciones = await listar("equiposTemporada");
  const equipoDe = (id) => participaciones.find((p) => p.id === id).equipo_id;
  const destino = participaciones.find((p) => p.temporada_id === temporada.id);
  const deOtros = (await listar("inscripciones")).filter((i) => !i.baja && !i.anulacion && equipoDe(i.equipo_temporada_id) !== destino.equipo_id);
  const montosDe = async (inscripcionId) => (await cargosDeEquipo(destino.id)).filter((c) => c.inscripcion_id === inscripcionId).map((c) => [c.concepto, c.monto]);

  const pase = await hacerPase({ jugador_id: deOtros[0].jugador_id, equipoDestinoId: destino.id, cupo: null, fecha, usuarioId: responsable, montos: { inscripcion: 600, pase: 0 } });
  assert.equal(pase.ok, true);
  assert.deepEqual(await montosDe(pase.inscripcion.id), [["Inscripción", 600]]);
  assert.equal(pase.pase.cargo_id, null);

  const cedula = (await obtener("jugadores", deOtros[1].jugador_id)).cedula;
  const datos = { equipo_temporada_id: destino.id, cedula, nombre: "", apellido: "", fecha_nacimiento: "", cupo: null, penaOfiPartidos: 0, fecha, usuarioId: responsable };
  const negativo = await inscribirJugador({ ...datos, montos: { inscripcion: -5 } });
  assert.deepEqual(negativo.ok ? [] : negativo.errores.map((e) => e.codigo), ["monto-inscripcion"]);
  const r = await inscribirJugador({ ...datos, montos: { inscripcion: 500, pase: 700 } });
  assert.equal(r.ok && r.cobrado, 1200);
  assert.deepEqual(await montosDe(r.inscripcion.id), [["Inscripción", 500], ["Pase", 700]]);
});

test("el formulario arbitral guarda las sanciones que revisó el cuerpo neutral", async () => {
  await reiniciarDemo();
  const { guardarFormulario, sancionesSugeridas } = await import("./legajo.js");
  const formularios = await listar("formularios");
  const partido = (await listar("partidos")).find((p) => p.dia && !p.anulacion && !formularios.some((f) => f.partido_id === p.id));
  const ins = (await listar("inscripciones")).find((i) => i.equipo_temporada_id === partido.local_id && !i.baja && !i.anulacion);
  const eventos = [{ tipo: "roja", inscripcion_id: ins.id, jugador_id: ins.jugador_id, equipo_temporada_id: partido.local_id, minuto: 30 }];
  const sugeridas = await sancionesSugeridas(partido.id, eventos);
  assert.equal(sugeridas.ok, true);
  const roja = sugeridas.sanciones.find((s) => s.origen === "roja");
  assert.ok(roja);
  const sinCero = await guardarFormulario({ partido_id: partido.id, terna: ["A", "B", "C"], observaciones: "", eventos, sanciones: [{ ...roja, fechas: 0 }] }, responsable);
  assert.equal(sinCero.ok, false);
  const r = await guardarFormulario({ partido_id: partido.id, terna: ["A", "B", "C"], observaciones: "", eventos, sanciones: [{ ...roja, fechas: 3 }] }, responsable);
  assert.equal(r.ok, true);
  assert.deepEqual(r.sanciones.map((s) => [s.origen, s.fechas]), [["roja", 3]]);
});

test("corregir el formulario arbitral recalcula el resultado, guarda la versión anterior y reemplaza las sanciones que cambian", async () => {
  await reiniciarDemo();
  const { guardarFormulario, corregirFormulario } = await import("./legajo.js");
  const formularios = await listar("formularios");
  const partido = (await listar("partidos")).find((p) => p.dia && !p.anulacion && !formularios.some((f) => f.partido_id === p.id));
  const [a, b] = (await listar("inscripciones")).filter((i) => i.equipo_temporada_id === partido.local_id && !i.baja && !i.anulacion);
  const evento = (tipo, ins) => ({ tipo, inscripcion_id: ins.id, jugador_id: ins.jugador_id, equipo_temporada_id: partido.local_id, minuto: null });
  const roja = (ins, fechas) => ({ temporada_id: "tem-2026", tipo: "suspension", origen: "roja", jugador_id: ins.jugador_id, inscripcion_id: ins.id, equipo_temporada_id: partido.local_id, fechas, monto: 0, partido_id: partido.id, fecha: partido.dia, observaciones: "", anulacion: null });
  const sinCorregir = await corregirFormulario({ partido_id: partido.id, terna: ["A", "B", "C"], observaciones: "", eventos: [] }, responsable);
  assert.equal(sinCorregir.ok, false);

  await guardarFormulario({ partido_id: partido.id, terna: ["A", "B", "C"], observaciones: "", eventos: [evento("roja", a), evento("gol", b)], sanciones: [roja(a, 2)] }, responsable);
  // La roja era de otro jugador y faltaba un gol.
  const r = await corregirFormulario({ partido_id: partido.id, terna: ["A", "B", "D"], observaciones: "Corregido", eventos: [evento("roja", b), evento("gol", b), evento("gol", b)], sanciones: [roja(b, 1)] }, responsable);
  assert.equal(r.ok, true);
  assert.equal(r.formulario.versiones.length, 1);
  assert.deepEqual(r.formulario.versiones[0].terna, ["A", "B", "C"]);
  assert.equal((await obtener("partidos", partido.id)).goles_local, 2);
  assert.deepEqual(r.anuladas.map((s) => s.jugador_id), [a.jugador_id]);
  assert.deepEqual(r.creadas.map((s) => [s.jugador_id, s.fechas]), [[b.jugador_id, 1]]);

  // Si la sanción no cambia, se conserva la misma.
  const otra = await corregirFormulario({ partido_id: partido.id, terna: ["A", "B", "D"], observaciones: "", eventos: [evento("roja", b)], sanciones: [roja(b, 1)] }, responsable);
  assert.deepEqual(otra.conservadas.map((s) => s.id), r.creadas.map((s) => s.id));
  assert.equal(otra.creadas.length + otra.anuladas.length, 0);
});
