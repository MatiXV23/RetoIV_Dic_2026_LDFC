/** Alta y baja de ruedas, fechas, partidos, temporadas y equipos, con almacenamiento aislado. */
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";

const memoria = new Map();
globalThis.localStorage = /** @type {any} */ ({ getItem: (k) => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v), removeItem: (k) => memoria.delete(k) });
const { listar, reiniciarDemo } = await import("./almacen.js");
const { armarConPlantilla, guardarFecha, guardarPartido, guardarRueda, quitarDelFixture } = await import("./fixture.js");
const { listarFechas, obtenerPartido, partidosDeFechas } = await import("./partidos.js");
const { crearTemporada, listarTemporadas, listarTorneos, temporadaActual, temporadaEnVista, verTemporada } = await import("./temporadas.js");
const { darDeBajaEquipo, equiposDeTemporada, guardarEquipo, reincorporarEquipo, sumarEquipoATemporada } = await import("./equipos.js");

const HOY = "2026-12-09";
const responsable = "usr-prueba";
const datos2027 = { anio: 2027, inicio: "2027-04-01", fin: "2027-12-18", cierreListaBuenaFe: "2027-04-10", diaPases: "2027-08-01", inicioLiguilla: "2027-11-20" };

beforeEach(async () => {
  verTemporada(null);
  await reiniciarDemo();
});

async function temporadaNueva() {
  const r = await crearTemporada(datos2027, (await listarTemporadas())[0], { conEquipos: true });
  assert.ok(r.ok);
  return r.temporada;
}

test("una temporada nueva copia equipos y parámetros, y empieza sin ruedas", async () => {
  const t = await temporadaNueva();
  const equipos = await equiposDeTemporada(t.id);
  assert.equal(equipos.length, 12);
  assert.ok(equipos.every((et) => et.posicion === null && !et.confirmado));
  assert.deepEqual(await listarTorneos(t.id), []);
  assert.equal((await crearTemporada(datos2027, t, { conEquipos: false })).ok, false);
  // Crear la del año que viene no cambia cuál es la actual.
  assert.equal((await temporadaActual(HOY)).anio, 2026);
});

test("se ve la temporada actual por defecto, y las anteriores son solo para consultar", async () => {
  assert.deepEqual(await temporadaEnVista(HOY).then(({ temporada, esActual, soloConsulta }) => [temporada.anio, esActual, soloConsulta]), [2026, true, false]);
  verTemporada("tem-2025");
  assert.deepEqual(await temporadaEnVista(HOY).then(({ temporada, esActual, soloConsulta }) => [temporada.anio, esActual, soloConsulta]), [2025, false, true]);
});

test("se carga a mano una rueda con su fecha y su partido, y al quitarla se anula todo", async () => {
  const t = await temporadaNueva();
  const [a, b] = await equiposDeTemporada(t.id);
  const rueda = await guardarRueda({ temporadaId: t.id, nombre: "Apertura", tipo: "rueda", orden: 1 });
  assert.ok(rueda.ok);
  const fecha = await guardarFecha({ torneoId: rueda.torneo.id, numero: 1, dia: "2027-04-24" });
  assert.ok(fecha.ok);
  const partido = await guardarPartido({ fechaId: fecha.fecha.id, localId: a.id, visitanteId: b.id, programacion: null });
  assert.ok(partido.ok);
  assert.equal(partido.partido.estado, "sin-programar");
  assert.equal((await guardarPartido({ fechaId: fecha.fecha.id, localId: b.id, visitanteId: a.id, programacion: null })).ok, false);

  assert.deepEqual(await quitarDelFixture("rueda", rueda.torneo.id, responsable), { ok: true });
  assert.deepEqual(await listarTorneos(t.id), []);
  assert.deepEqual(await listarFechas([rueda.torneo.id]), []);
  assert.deepEqual(await partidosDeFechas([fecha.fecha.id]), []);
  assert.equal(await obtenerPartido(partido.partido.id), null);
  // No se borra: queda anulado con su responsable.
  assert.equal((await listar("partidos")).find((p) => p.id === partido.partido.id).anulacion.responsable, responsable);
});

test("no se puede quitar una rueda ni una fecha con partidos jugados, ni cambiar cómo suma", async () => {
  const [apertura] = await listarTorneos("tem-2026");
  const [fecha] = await listarFechas([apertura.id]);
  assert.equal((await quitarDelFixture("rueda", apertura.id, responsable)).ok, false);
  assert.equal((await quitarDelFixture("fecha", fecha.id, responsable)).ok, false);
  assert.equal((await guardarRueda({ ...apertura, tipo: "liguilla" })).ok, false);
  assert.equal((await guardarRueda({ ...apertura, nombre: "Apertura 2026" })).ok, true);
});

test("cambiar el lugar de una rueda corre a las demás", async () => {
  const [apertura, clausura, liguilla] = await listarTorneos("tem-2026");
  await guardarRueda({ ...liguilla, orden: 1 });
  assert.deepEqual((await listarTorneos("tem-2026")).map((t) => [t.id, t.orden]), [[liguilla.id, 1], [apertura.id, 2], [clausura.id, 3]]);
});

test("la plantilla arma una rueda vacía, guarda el sorteo y no se usa dos veces", async () => {
  const t = await temporadaNueva();
  const equipos = await equiposDeTemporada(t.id);
  const rueda = await guardarRueda({ temporadaId: t.id, nombre: "Apertura", tipo: "rueda", orden: 1 });
  assert.ok(rueda.ok);
  const datos = { posiciones: Object.fromEntries(equipos.map((et, i) => [et.id, i + 1])), invertir: false, primerDia: "2027-04-24" };
  assert.deepEqual(await armarConPlantilla(rueda.torneo.id, datos), { ok: true, fechas: 11, partidos: 66 });
  assert.ok((await equiposDeTemporada(t.id)).every((et) => et.posicion === datos.posiciones[et.id]));
  assert.equal((await armarConPlantilla(rueda.torneo.id, datos)).ok, false);
});

test("un partido se programa al cargarlo, sin pisar otro en la misma cancha", async () => {
  const t = await temporadaNueva();
  const [a, b, c, d] = await equiposDeTemporada(t.id);
  const rueda = await guardarRueda({ temporadaId: t.id, nombre: "Única", tipo: "rueda", orden: 1 });
  assert.ok(rueda.ok);
  const fecha = await guardarFecha({ torneoId: rueda.torneo.id, numero: 1, dia: null });
  assert.ok(fecha.ok);
  const programacion = { canchaId: "can-01", dia: "2027-04-24", horaInicio: "14:00", horaFin: "15:45" };
  const primero = await guardarPartido({ fechaId: fecha.fecha.id, localId: a.id, visitanteId: b.id, programacion });
  assert.ok(primero.ok);
  assert.equal(primero.partido.estado, "programado");
  assert.equal((await guardarPartido({ fechaId: fecha.fecha.id, localId: c.id, visitanteId: d.id, programacion })).ok, false);
  // Si se quita el primero, la cancha queda libre.
  await quitarDelFixture("partido", primero.partido.id, responsable);
  assert.equal((await guardarPartido({ fechaId: fecha.fecha.id, localId: c.id, visitanteId: d.id, programacion })).ok, true);
});

test("equipos: alta sin repetir, baja con motivo y vuelta conservando el historial", async () => {
  assert.equal((await guardarEquipo({ nombre: "delta fc", iniciales: "D" })).ok, false);
  const nuevo = await guardarEquipo({ nombre: "Equipo Ficticio", iniciales: "ef" });
  assert.ok(nuevo.ok);
  assert.equal(nuevo.equipo.iniciales, "EF");
  const et = await sumarEquipoATemporada(nuevo.equipo.id, "tem-2026", "pendiente-asamblea");
  assert.equal((await sumarEquipoATemporada(nuevo.equipo.id, "tem-2026", "activo")).id, et.id);

  await darDeBajaEquipo(et.id, { motivo: "Se retiró", responsable });
  assert.equal((await equiposDeTemporada("tem-2026")).find((x) => x.id === et.id)?.baja?.motivo, "Se retiró");
  const vuelta = await reincorporarEquipo(et.id);
  assert.equal(vuelta?.baja, null);
  assert.equal(vuelta?.bajasAnteriores?.[0].motivo, "Se retiró");
});
