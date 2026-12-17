/** Alta y baja de ruedas, fechas, partidos, temporadas y equipos, con almacenamiento aislado. */
import { listar, reiniciarDemo } from './almacen';
import { guardarFecha, guardarPartido, guardarRueda, quitarDelFixture } from './fixture';
import { listarFechas, obtenerPartido, partidosDeFechas } from './partidos';
import {
  crearTemporada,
  listarTemporadas,
  listarTorneos,
  temporadaActual,
  temporadaEnVista,
  verTemporada,
} from './temporadas';
import {
  darDeBajaEquipo,
  equiposDeTemporada,
  guardarEquipo,
  reincorporarEquipo,
  sumarEquipoATemporada,
} from './equipos';

const HOY = '2026-12-09';
const responsable = 'usr-prueba';
const datos2027 = {
  anio: 2027,
  inicio: '2027-04-01',
  fin: '2027-12-18',
  dia_pases: '2027-08-01',
  inicio_liguilla: '2027-11-20',
};

describe('core/data/fixture', () => {
  beforeEach(async () => {
    localStorage.clear();
    verTemporada(null);
    await reiniciarDemo();
  });

  async function temporadaNueva() {
    const r = await crearTemporada(datos2027, (await listarTemporadas())[0], { conEquipos: true });
    expect(r.ok).toBe(true);
    if (!r.ok) throw new Error('Expected temporadaNueva to succeed');
    return r.temporada;
  }

  it('una temporada nueva copia equipos y parámetros, y empieza sin ruedas', async () => {
    const t = await temporadaNueva();
    const equipos = await equiposDeTemporada(t.id);
    expect(equipos.length).toBe(12);
    expect(equipos.every((et) => !et.confirmado)).toBe(true);
    expect(await listarTorneos(t.id)).toEqual([]);
    expect((await crearTemporada(datos2027, t, { conEquipos: false })).ok).toBe(false);
    // Crear la del año que viene no cambia cuál es la actual.
    expect((await temporadaActual(HOY)).anio).toBe(2026);
  });

  it('se ve la temporada actual por defecto, y las anteriores son solo para consultar', async () => {
    expect(
      await temporadaEnVista(HOY).then(({ temporada, esActual, soloConsulta }) => [
        temporada.anio,
        esActual,
        soloConsulta,
      ]),
    ).toEqual([2026, true, false]);
    verTemporada('tem-2025');
    expect(
      await temporadaEnVista(HOY).then(({ temporada, esActual, soloConsulta }) => [
        temporada.anio,
        esActual,
        soloConsulta,
      ]),
    ).toEqual([2025, false, true]);
  });

  it('se carga a mano una rueda con su fecha y su partido, y al quitarla se anula todo', async () => {
    const t = await temporadaNueva();
    const [a, b] = await equiposDeTemporada(t.id);
    const rueda = await guardarRueda({ temporada_id: t.id, nombre: 'Apertura', tipo: 'rueda', orden: 1 });
    expect(rueda.ok).toBe(true);
    if (!rueda.ok) return;
    const fecha = await guardarFecha({ torneo_id: rueda.torneo.id, numero: 1, dia: '2027-04-24' });
    expect(fecha.ok).toBe(true);
    if (!fecha.ok) return;
    const partido = await guardarPartido({
      fecha_id: fecha.fecha.id,
      local_id: a.id,
      visitante_id: b.id,
      programacion: null,
    });
    expect(partido.ok).toBe(true);
    if (!partido.ok) return;
    expect(partido.partido.estado).toBe('sin-programar');
    expect(
      (
        await guardarPartido({
          fecha_id: fecha.fecha.id,
          local_id: b.id,
          visitante_id: a.id,
          programacion: null,
        })
      ).ok,
    ).toBe(false);

    expect(await quitarDelFixture('rueda', rueda.torneo.id, responsable)).toEqual({ ok: true });
    expect(await listarTorneos(t.id)).toEqual([]);
    expect(await listarFechas([rueda.torneo.id])).toEqual([]);
    expect(await partidosDeFechas([fecha.fecha.id])).toEqual([]);
    expect(await obtenerPartido(partido.partido.id)).toBe(null);
    // No se borra: queda anulado con su responsable.
    expect(
      (await listar('partidos')).find((p) => p.id === partido.partido.id)?.anulacion?.responsable,
    ).toBe(responsable);
  });

  it('no se puede quitar una rueda ni una fecha con partidos jugados, ni cambiar cómo suma', async () => {
    const [apertura] = await listarTorneos('tem-2026');
    const [fecha] = await listarFechas([apertura.id]);
    expect((await quitarDelFixture('rueda', apertura.id, responsable)).ok).toBe(false);
    expect((await quitarDelFixture('fecha', fecha.id, responsable)).ok).toBe(false);
    expect((await guardarRueda({ ...apertura, tipo: 'liguilla' })).ok).toBe(false);
    expect((await guardarRueda({ ...apertura, nombre: 'Apertura 2026' })).ok).toBe(true);
  });

  it('cambiar el lugar de una rueda corre a las demás', async () => {
    const [apertura, clausura, liguilla] = await listarTorneos('tem-2026');
    await guardarRueda({ ...liguilla, orden: 1 });
    expect((await listarTorneos('tem-2026')).map((t) => [t.id, t.orden])).toEqual([
      [liguilla.id, 1],
      [apertura.id, 2],
      [clausura.id, 3],
    ]);
  });

  it('un partido se programa al cargarlo, sin pisar otro en la misma cancha', async () => {
    const t = await temporadaNueva();
    const [a, b, c, d] = await equiposDeTemporada(t.id);
    const rueda = await guardarRueda({ temporada_id: t.id, nombre: 'Única', tipo: 'rueda', orden: 1 });
    expect(rueda.ok).toBe(true);
    if (!rueda.ok) return;
    const fecha = await guardarFecha({ torneo_id: rueda.torneo.id, numero: 1, dia: null });
    expect(fecha.ok).toBe(true);
    if (!fecha.ok) return;
    const programacion = { cancha_id: 'can-01', dia: '2027-04-24', hora_inicio: '14:00' };
    const primero = await guardarPartido({
      fecha_id: fecha.fecha.id,
      local_id: a.id,
      visitante_id: b.id,
      programacion,
    });
    expect(primero.ok).toBe(true);
    if (!primero.ok) return;
    expect(primero.partido.estado).toBe('programado');
    expect(
      (
        await guardarPartido({
          fecha_id: fecha.fecha.id,
          local_id: c.id,
          visitante_id: d.id,
          programacion,
        })
      ).ok,
    ).toBe(false);
    // Si se quita el primero, la cancha queda libre.
    await quitarDelFixture('partido', primero.partido.id, responsable);
    expect(
      (
        await guardarPartido({
          fecha_id: fecha.fecha.id,
          local_id: c.id,
          visitante_id: d.id,
          programacion,
        })
      ).ok,
    ).toBe(true);
  });

  it('equipos: alta sin repetir, baja con motivo y vuelta conservando el historial', async () => {
    expect((await guardarEquipo({ nombre: 'delta fc', iniciales: 'D' })).ok).toBe(false);
    const nuevo = await guardarEquipo({ nombre: 'Equipo Ficticio', iniciales: 'ef' });
    expect(nuevo.ok).toBe(true);
    if (!nuevo.ok) return;
    expect(nuevo.equipo.iniciales).toBe('EF');
    const et = await sumarEquipoATemporada(nuevo.equipo.id, 'tem-2026', 'pendiente-asamblea');
    expect((await sumarEquipoATemporada(nuevo.equipo.id, 'tem-2026', 'activo')).id).toBe(et.id);

    await darDeBajaEquipo(et.id, { motivo: 'Se retiró', responsable });
    expect((await equiposDeTemporada('tem-2026')).find((x) => x.id === et.id)?.baja?.motivo).toBe('Se retiró');
    const vuelta = await reincorporarEquipo(et.id);
    expect(vuelta?.baja).toBe(null);
    expect(vuelta?.bajas_anteriores?.[0].motivo).toBe('Se retiró');
  });
});
