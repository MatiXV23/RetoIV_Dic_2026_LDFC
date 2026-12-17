/** Flujos reales de repositorios con almacenamiento aislado, sin tocar la demo del navegador. */
import { listar, reiniciarDemo, obtener } from './almacen';
import { crearCargo, registrarMovimiento, anularMovimiento, cargosDeEquipo, listarMovimientos } from './contabilidad';
import { contextoTemporada, habilitacionEnContexto, habilitacionDeEquipoEnContexto } from './habilitaciones';
import { hacerPase, anularPase } from './pases';
import { buscarJugadores, historialJugador } from './jugadores';
import { crearTemporada, obtenerTemporada } from './temporadas';
import { cuposDeEquipo, inscribirJugador } from './inscripciones';
import { corregirFormulario, guardarFormulario, sancionesSugeridas } from './legajo';
import { saldoCargo } from '../domain/deuda';
import type { EventoPartido, Inscripcion, Sancion, TipoEvento, Usuario } from '../domain/modelos';

const fecha = '2026-12-05';
const responsable = 'usr-prueba';
const movimiento = (cargoId: string, monto: number, dia = fecha) => ({
  cargo_id: cargoId,
  monto,
  fecha: dia,
  responsable,
  tipo: 'ingreso' as const,
  concepto: 'Pago de multa ficticia',
  rubro: 'Multas',
  comprobante: 'PRUEBA',
  observaciones: '',
});

describe('core/data/integracion', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('pagar una multa habilita al equipo, conserva el estado anterior y anular el pago vuelve a bloquearlo', async () => {
    await reiniciarDemo();
    let ctx = await contextoTemporada('tem-2026');
    const et = [...ctx.equiposTemporada.values()].find(
      (item) => habilitacionDeEquipoEnContexto(ctx, item.id, fecha).habilitado,
    )!;
    const cargo = await crearCargo({
      temporada_id: 'tem-2026',
      equipo_temporada_id: et.id,
      inscripcion_id: null,
      monto: 3600,
      concepto: 'Multa de prueba',
      origen: 'multa',
      origen_id: null,
      fecha: '2026-12-03',
    });
    ctx = await contextoTemporada('tem-2026');
    expect(habilitacionDeEquipoEnContexto(ctx, et.id, fecha).habilitado).toBe(false);
    await registrarMovimiento(movimiento(cargo.id, 1000, '2026-12-04'));
    const pago = await registrarMovimiento(movimiento(cargo.id, 2600));
    ctx = await contextoTemporada('tem-2026');
    expect(habilitacionDeEquipoEnContexto(ctx, et.id, fecha).habilitado).toBe(true);
    expect(habilitacionDeEquipoEnContexto(ctx, et.id, '2026-12-04').habilitado).toBe(false);
    await expect(registrarMovimiento(movimiento(cargo.id, 1))).rejects.toThrow(/supera el saldo/);
    await anularMovimiento(pago.id, { motivo: 'Corrección de prueba', responsable });
    ctx = await contextoTemporada('tem-2026');
    expect(habilitacionDeEquipoEnContexto(ctx, et.id, fecha).habilitado).toBe(false);
    expect((await listarMovimientos()).find((m) => m.id === pago.id)?.anulacion?.motivo).toBe('Corrección de prueba');
  });

  it('un pago a una multa en UM descuenta del monto restante al valor del día y anularlo lo repone', async () => {
    await reiniciarDemo();
    const ctx = await contextoTemporada('tem-2026');
    const et = [...ctx.equiposTemporada.values()][0];
    // Seed: la UM vale $ 1.800 desde marzo de 2026.
    const cargo = await crearCargo({
      temporada_id: 'tem-2026',
      equipo_temporada_id: et.id,
      inscripcion_id: null,
      unidad: 'UM',
      monto: 2,
      concepto: 'Multa en UM',
      origen: 'multa',
      origen_id: null,
      fecha: '2026-12-03',
    });
    expect(cargo.monto_restante).toBe(2);
    const pago = await registrarMovimiento(movimiento(cargo.id, 900));
    expect(pago.cotizacion).toBe(1800);
    expect(pago.monto_cancelado).toBe(0.5);
    expect((await obtener('cargos', cargo.id))?.monto_restante).toBe(1.5);
    await expect(registrarMovimiento(movimiento(cargo.id, 2701))).rejects.toThrow(/supera el saldo/);
    await anularMovimiento(pago.id, { motivo: 'Corrección de prueba', responsable });
    expect((await obtener('cargos', cargo.id))?.monto_restante).toBe(2);
  });

  it('pase: cambia la inscripción, genera un solo cargo y la anulación conserva los tres registros', async () => {
    await reiniciarDemo();
    const inscripciones = await listar('inscripciones');
    const origen = inscripciones.find(
      (i) => !i.baja && !i.anulacion && !i.descartado_desde && !i.cupo && i.fecha < '2026-08-01',
    )!;
    const destino = (await listar('equiposTemporada')).find((et) => et.id !== origen.equipo_temporada_id)!;
    const antes = (await cargosDeEquipo(destino.id)).length;
    const r = await hacerPase({
      jugador_id: origen.jugador_id,
      equipoDestinoId: destino.id,
      cupo: null,
      fecha: '2026-08-01',
      usuarioId: responsable,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.inscripcion.firma_validada_el).toBe(null);
    expect((await obtener('inscripciones', origen.id))?.baja?.pase_id).toBe(r.pase.id);
    expect((await cargosDeEquipo(destino.id)).length).toBe(antes + 1);
    const ctx = await contextoTemporada('tem-2026');
    expect(habilitacionEnContexto(ctx, origen, '2026-07-31').motivos.some((m) => m.codigo === 'baja')).toBe(false);
    const cargo = (await obtener('cargos', r.pase.cargo_id!))!;
    expect(cargo.inscripcion_id).toBe(r.inscripcion.id);
    expect(cargo.monto).toBe(ctx.temporada!.parametros.monto_pase_especial);
    await anularPase(r.pase.id, { motivo: 'Error de prueba', responsable });
    expect((await obtener('inscripciones', origen.id))?.baja).toBe(null);
    expect((await obtener('inscripciones', r.inscripcion.id))?.anulacion).toBeTruthy();
    expect((await obtener('pases', r.pase.id))?.anulacion).toBeTruthy();
    expect(saldoCargo((await obtener('cargos', cargo.id))!, [], fecha)).toBe(0);
    const historia = await historialJugador(origen.jugador_id);
    expect(historia.inscripciones.some((i) => i.id === r.inscripcion.id && Boolean(i.anulacion))).toBe(true);
  });

  it('el buscador oculta cédula y motivos privados de otros equipos para el delegado', async () => {
    await reiniciarDemo();
    const ctx = await contextoTemporada('tem-2026');
    const i = ctx.inscripciones.find((item) => !item.baja)!;
    const j = ctx.jugadores.get(i.jugador_id)!;
    const otro = [...ctx.equipos.values()].find(
      (e) => e.id !== ctx.equiposTemporada.get(i.equipo_temporada_id)!.equipo_id,
    )!;
    const usuario: Usuario = {
      id: 'delegado-prueba',
      nombre: 'Delegado Prueba',
      rol: 'delegado',
      cargo: null,
      equipo_id: otro.id,
    };
    const opciones = { usuario, temporada_id: 'tem-2026', hoy: fecha, limite: 1000 };
    expect((await buscarJugadores(j.cedula, opciones)).resultados.some((r) => r.jugador.id === j.id)).toBe(false);
    const r = (await buscarJugadores(`${j.nombre} ${j.apellido}`, opciones)).resultados.find(
      (item) => item.jugador.id === j.id,
    )!;
    expect(r.verDatosPersonales).toBe(false);
    expect(r.habilitacion.motivos.every((m) => m.codigo === 'restringido')).toBe(true);
  });

  it('entre temporadas se cobran la inscripción y el pase, por Pases o por la lista, y anular el pase anula los dos cargos', async () => {
    await reiniciarDemo();
    const base = (await obtenerTemporada('tem-2026'))!;
    const creada = await crearTemporada(
      {
        anio: 2027,
        inicio: '2027-04-01',
        fin: '2027-12-20',
        dia_pases: '2027-08-01',
        inicio_liguilla: '2027-12-01',
      },
      base,
      { conEquipos: true },
    );
    expect(creada.ok).toBe(true);
    if (!creada.ok) return;
    const { temporada } = creada;
    const participaciones = await listar('equiposTemporada');
    const equipoDe = (id: string) => participaciones.find((p) => p.id === id)!.equipo_id;
    const destino = participaciones.find((p) => p.temporada_id === temporada.id)!;
    const deOtros = (await listar('inscripciones')).filter(
      (i) => !i.baja && !i.anulacion && equipoDe(i.equipo_temporada_id) !== destino.equipo_id,
    );
    const propio = (await listar('inscripciones')).find(
      (i) => !i.baja && !i.anulacion && equipoDe(i.equipo_temporada_id) === destino.equipo_id,
    )!;
    const cargosDe = async (inscripcionId: string) =>
      (await cargosDeEquipo(destino.id)).filter((c) => c.inscripcion_id === inscripcionId);

    const r = await hacerPase({
      jugador_id: deOtros[0].jugador_id,
      equipoDestinoId: destino.id,
      cupo: null,
      fecha,
      usuarioId: responsable,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect((await cargosDe(r.inscripcion.id)).map((c) => c.monto)).toEqual([450, 450]);
    await anularPase(r.pase.id, { motivo: 'Error de prueba', responsable });
    expect((await cargosDe(r.inscripcion.id)).every((c) => Boolean(c.anulacion))).toBe(true);

    const inscribir = async (jugadorId: string) =>
      inscribirJugador({
        equipo_temporada_id: destino.id,
        cedula: (await obtener('jugadores', jugadorId))!.cedula,
        nombre: '',
        apellido: '',
        fecha_nacimiento: '',
        cupo: null,
        penaOfiPartidos: 0,
        fecha,
        usuarioId: responsable,
      });
    const deOtro = await inscribir(deOtros[1].jugador_id);
    expect(deOtro.ok).toBe(true);
    if (!deOtro.ok) return;
    expect(deOtro.conPase).toBe(true);
    expect((await cargosDe(deOtro.inscripcion.id)).length).toBe(2);
    const delMismo = await inscribir(propio.jugador_id);
    expect(delMismo.ok).toBe(true);
    if (!delMismo.ok) return;
    expect(delMismo.conPase).toBe(false);
    expect((await cargosDe(delMismo.inscripcion.id)).length).toBe(1);
  });

  it('el seed respeta los topes de cupos y de pases del reglamento', async () => {
    await reiniciarDemo();
    const inscripciones = await listar('inscripciones');
    for (const et of await listar('equiposTemporada')) {
      for (const { usados, tope } of Object.values(await cuposDeEquipo(et.id))) {
        expect(usados <= tope).toBe(true);
      }
      const llegaron = (await listar('pases'))
        .map((p) => inscripciones.find((i) => i.id === p.inscripcion_destino_id)!)
        .filter((i) => i.equipo_temporada_id === et.id);
      expect(llegaron.length <= 3 && llegaron.every((i) => !i.cupo)).toBe(true);
    }
  });

  it('el cuerpo neutral fija los montos al inscribir y al hacer un pase; un 0 no genera cargo', async () => {
    await reiniciarDemo();
    const base = (await obtenerTemporada('tem-2026'))!;
    const creada = await crearTemporada(
      {
        anio: 2027,
        inicio: '2027-04-01',
        fin: '2027-12-20',
        dia_pases: '2027-08-01',
        inicio_liguilla: '2027-12-01',
      },
      base,
      { conEquipos: true },
    );
    expect(creada.ok).toBe(true);
    if (!creada.ok) return;
    const { temporada } = creada;
    const participaciones = await listar('equiposTemporada');
    const equipoDe = (id: string) => participaciones.find((p) => p.id === id)!.equipo_id;
    const destino = participaciones.find((p) => p.temporada_id === temporada.id)!;
    const deOtros = (await listar('inscripciones')).filter(
      (i) => !i.baja && !i.anulacion && equipoDe(i.equipo_temporada_id) !== destino.equipo_id,
    );
    const montosDe = async (inscripcionId: string) =>
      (await cargosDeEquipo(destino.id))
        .filter((c) => c.inscripcion_id === inscripcionId)
        .map((c) => [c.concepto, c.monto]);

    const pase = await hacerPase({
      jugador_id: deOtros[0].jugador_id,
      equipoDestinoId: destino.id,
      cupo: null,
      fecha,
      usuarioId: responsable,
      montos: { inscripcion: 600, pase: 0 },
    });
    expect(pase.ok).toBe(true);
    if (!pase.ok) return;
    expect(await montosDe(pase.inscripcion.id)).toEqual([['Inscripción', 600]]);
    expect(pase.pase.cargo_id).toBe(null);

    const cedula = (await obtener('jugadores', deOtros[1].jugador_id))!.cedula;
    const datos = {
      equipo_temporada_id: destino.id,
      cedula,
      nombre: '',
      apellido: '',
      fecha_nacimiento: '',
      cupo: null,
      penaOfiPartidos: 0,
      fecha,
      usuarioId: responsable,
    };
    const negativo = await inscribirJugador({ ...datos, montos: { inscripcion: -5 } });
    expect(negativo.ok ? [] : negativo.errores.map((e) => e.codigo)).toEqual(['monto-inscripcion']);
    const r = await inscribirJugador({ ...datos, montos: { inscripcion: 500, pase: 700 } });
    expect(r.ok && r.cobrado).toBe(1200);
    if (!r.ok) return;
    expect(await montosDe(r.inscripcion.id)).toEqual([
      ['Inscripción', 500],
      ['Pase', 700],
    ]);
  });

  it('el formulario arbitral guarda las sanciones que revisó el cuerpo neutral', async () => {
    await reiniciarDemo();
    const formularios = await listar('formularios');
    const partido = (await listar('partidos')).find(
      (p) => p.dia && !p.anulacion && !formularios.some((f) => f.partido_id === p.id),
    )!;
    const ins = (await listar('inscripciones')).find(
      (i) => i.equipo_temporada_id === partido.local_id && !i.baja && !i.anulacion,
    )!;
    const eventos: EventoPartido[] = [
      {
        tipo: 'roja',
        inscripcion_id: ins.id,
        jugador_id: ins.jugador_id,
        equipo_temporada_id: partido.local_id,
        minuto: 30,
      },
    ];
    const sugeridas = await sancionesSugeridas(partido.id, eventos);
    expect(sugeridas.ok).toBe(true);
    if (!sugeridas.ok) return;
    const roja = sugeridas.sanciones.find((s) => s.origen === 'roja');
    expect(roja).toBeTruthy();
    if (!roja) return;
    const sinCero = await guardarFormulario(
      {
        partido_id: partido.id,
        terna: ['A', 'B', 'C'],
        observaciones: '',
        eventos,
        sanciones: [{ ...roja, fechas: 0 }],
      },
      responsable,
    );
    expect(sinCero.ok).toBe(false);
    const r = await guardarFormulario(
      {
        partido_id: partido.id,
        terna: ['A', 'B', 'C'],
        observaciones: '',
        eventos,
        sanciones: [{ ...roja, fechas: 3 }],
      },
      responsable,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.sanciones.map((s) => [s.origen, s.fechas])).toEqual([['roja', 3]]);
  });

  it('corregir el formulario arbitral recalcula el resultado, guarda la versión anterior y reemplaza las sanciones que cambian', async () => {
    await reiniciarDemo();
    const formularios = await listar('formularios');
    const partido = (await listar('partidos')).find(
      (p) => p.dia && !p.anulacion && !formularios.some((f) => f.partido_id === p.id),
    )!;
    const [a, b] = (await listar('inscripciones')).filter(
      (i) => i.equipo_temporada_id === partido.local_id && !i.baja && !i.anulacion,
    );
    const evento = (tipo: TipoEvento, ins: Inscripcion): EventoPartido => ({
      tipo,
      inscripcion_id: ins.id,
      jugador_id: ins.jugador_id,
      equipo_temporada_id: partido.local_id,
      minuto: null,
    });
    const roja = (ins: Inscripcion, fechas: number): Omit<Sancion, 'id' | 'cargo_id'> => ({
      temporada_id: 'tem-2026',
      tipo: 'suspension',
      origen: 'roja',
      jugador_id: ins.jugador_id,
      inscripcion_id: ins.id,
      equipo_temporada_id: partido.local_id,
      fechas,
      monto: 0,
      partido_id: partido.id,
      fecha: partido.dia!,
      observaciones: '',
      anulacion: null,
    });
    const sinCorregir = await corregirFormulario(
      { partido_id: partido.id, terna: ['A', 'B', 'C'], observaciones: '', eventos: [] },
      responsable,
    );
    expect(sinCorregir.ok).toBe(false);

    await guardarFormulario(
      {
        partido_id: partido.id,
        terna: ['A', 'B', 'C'],
        observaciones: '',
        eventos: [evento('roja', a), evento('gol', b)],
        sanciones: [roja(a, 2)],
      },
      responsable,
    );
    // La roja era de otro jugador y faltaba un gol.
    const r = await corregirFormulario(
      {
        partido_id: partido.id,
        terna: ['A', 'B', 'D'],
        observaciones: 'Corregido',
        eventos: [evento('roja', b), evento('gol', b), evento('gol', b)],
        sanciones: [roja(b, 1)],
      },
      responsable,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.formulario.versiones?.length).toBe(1);
    expect(r.formulario.versiones?.[0].terna).toEqual(['A', 'B', 'C']);
    expect((await obtener('partidos', partido.id))?.goles_local).toBe(2);
    expect(r.anuladas.map((s) => s.jugador_id)).toEqual([a.jugador_id]);
    expect(r.creadas.map((s) => [s.jugador_id, s.fechas])).toEqual([[b.jugador_id, 1]]);

    // Si la sanción no cambia, se conserva la misma.
    const otra = await corregirFormulario(
      {
        partido_id: partido.id,
        terna: ['A', 'B', 'D'],
        observaciones: '',
        eventos: [evento('roja', b)],
        sanciones: [roja(b, 1)],
      },
      responsable,
    );
    expect(otra.ok).toBe(true);
    if (!otra.ok) return;
    expect(otra.conservadas.map((s) => s.id)).toEqual(r.creadas.map((s) => s.id));
    expect(otra.creadas.length + otra.anuladas.length).toBe(0);
  });
});
