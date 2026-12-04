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
const movimiento = (cargoId, monto, dia = fecha) => ({ cargoId, monto, fecha: dia, responsable, tipo: "ingreso", concepto: "Pago de multa ficticia", rubro: "Multas", subrubro: "", comprobante: "PRUEBA", observaciones: "" });

test("pagar una multa habilita al equipo, conserva el estado anterior y anular el pago vuelve a bloquearlo", async () => {
  await reiniciarDemo();
  let ctx = await contextoTemporada("tem-2026");
  const et = [...ctx.equiposTemporada.values()].find((et) => habilitacionDeEquipoEnContexto(ctx, et.id, fecha).habilitado);
  const cargo = await crearCargo({ temporadaId: "tem-2026", equipoTemporadaId: et.id, inscripcionId: null, monto: 3600, concepto: "Multa de prueba", origen: "multa", origenId: null, fecha: "2026-12-03" });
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

test("pase: cambia la inscripción, genera un solo cargo y la anulación conserva los tres registros", async () => {
  await reiniciarDemo();
  const inscripciones = await listar("inscripciones");
  const origen = inscripciones.find((i) => !i.baja && !i.anulacion && !i.descartadoDesde && i.fecha < "2026-08-01");
  const destino = (await listar("equiposTemporada")).find((et) => et.id !== origen.equipoTemporadaId);
  const antes = (await cargosDeEquipo(destino.id)).length;
  const r = await hacerPase({ jugadorId: origen.jugadorId, equipoDestinoId: destino.id, cupo: "primera", fecha: "2026-08-01", usuarioId: responsable });
  assert.equal(r.ok, true);
  assert.equal(r.inscripcion.firmaValidadaEl, null);
  assert.equal((await obtener("inscripciones", origen.id)).baja.paseId, r.pase.id);
  assert.equal((await cargosDeEquipo(destino.id)).length, antes + 1);
  const ctx = await contextoTemporada("tem-2026");
  assert.equal(habilitacionEnContexto(ctx, origen, "2026-07-31").motivos.some((m) => m.codigo === "baja"), false);
  const cargo = await obtener("cargos", r.pase.cargoId);
  assert.equal(cargo.inscripcionId, r.inscripcion.id);
  assert.equal(cargo.monto, ctx.temporada.parametros.montoPase);
  await anularPase(r.pase.id, { motivo: "Error de prueba", responsable });
  assert.equal((await obtener("inscripciones", origen.id)).baja, null);
  assert.ok((await obtener("inscripciones", r.inscripcion.id)).anulacion);
  assert.ok((await obtener("pases", r.pase.id)).anulacion);
  assert.equal(saldoCargo(await obtener("cargos", cargo.id), [], fecha), 0);
  const historia = await historialJugador(origen.jugadorId);
  assert.ok(historia.inscripciones.some((i) => i.id === r.inscripcion.id && i.anulacion));
});

test("el buscador oculta cédula y motivos privados de otros equipos para el delegado", async () => {
  await reiniciarDemo();
  const ctx = await contextoTemporada("tem-2026");
  const i = ctx.inscripciones.find((i) => !i.baja);
  const j = ctx.jugadores.get(i.jugadorId);
  const otro = [...ctx.equipos.values()].find((e) => e.id !== ctx.equiposTemporada.get(i.equipoTemporadaId).equipoId);
  const usuario = { id: "delegado-prueba", rol: "delegado", equipoId: otro.id };
  const opciones = { usuario, temporadaId: "tem-2026", hoy: fecha, limite: 1000 };
  assert.equal((await buscarJugadores(j.cedula, opciones)).resultados.some((r) => r.jugador.id === j.id), false);
  const r = (await buscarJugadores(`${j.nombre} ${j.apellido}`, opciones)).resultados.find((r) => r.jugador.id === j.id);
  assert.equal(r.verDatosPersonales, false);
  assert.ok(r.habilitacion.motivos.every((m) => m.codigo === "restringido"));
});
