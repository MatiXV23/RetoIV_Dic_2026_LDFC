import { calcularHabilitacion, habilitacionEquipo } from './habilitacion';
import type {
  Cargo,
  EstadoPartido,
  EventoPartido,
  Habilitacion,
  Inscripcion,
  Movimiento,
  ParametrosTemporada,
  Partido,
  Sancion,
} from './modelos';

function inscripcion(datos: Partial<Inscripcion> = {}): Inscripcion {
  return {
    id: 'ins-1',
    jugador_id: 'jug-1',
    equipo_temporada_id: 'et-1',
    numero_lbf: 10,
    cupo: 'primera',
    fecha: '2026-04-01',
    cedula_validada_el: '2026-04-02',
    foto_validada_el: '2026-04-02',
    firma_validada_el: '2026-04-02',
    pena_ofi: false,
    descartado_desde: null,
    baja: null,
    cargada_por: 'usr-1',
    anulacion: null,
    ...datos,
  };
}

function cargo(datos: Partial<Cargo> = {}): Cargo {
  return {
    id: 'car-1',
    temporada_id: 'tem-2026',
    concepto: 'Inscripción',
    unidad: 'UYU',
    monto: 450,
    monto_restante: 450,
    equipo_temporada_id: 'et-1',
    inscripcion_id: 'ins-1',
    origen: 'inscripcion',
    origen_id: 'ins-1',
    fecha: '2026-04-01',
    anulacion: null,
    ...datos,
  };
}

function pago(cargoId: string, fecha: string, monto: number): Movimiento {
  return {
    id: `mov-${cargoId}`,
    tipo: 'ingreso',
    fecha,
    responsable: 'usr-1',
    concepto: 'Pago',
    rubro: 'Ingresos',
    observaciones: '',
    comprobante: '',
    monto,
    cargo_id: cargoId,
    anulacion: null,
  };
}

function partido(dia: string, estado: EstadoPartido = 'jugado'): Partido {
  return {
    id: `par-${dia}`,
    fecha_id: 'f',
    local_id: 'et-1',
    visitante_id: 'et-2',
    cancha_id: null,
    dia,
    hora_inicio: null,
    goles_local: 1,
    goles_visitante: 0,
    estado,
  };
}

type DatosHabilitacion = Parameters<typeof calcularHabilitacion>[0];

/** Datos de un jugador en regla; cada test cambia lo que necesita. */
function datos(cambios: Partial<DatosHabilitacion> = {}): DatosHabilitacion {
  return {
    inscripcion: inscripcion(),
    sanciones: [],
    partidosEquipo: [],
    cargosJugador: [cargo()],
    cargosEquipo: [],
    movimientos: [pago('car-1', '2026-04-03', 450)],
    ...cambios,
  };
}

const codigos = (h: Habilitacion) => h.motivos.map((m) => m.codigo);

describe('core/domain/habilitacion', () => {
  it('un jugador en regla está habilitado', () => {
    const h = calcularHabilitacion(datos(), '2026-05-02');
    expect(h.habilitado).toBe(true);
    expect(h.motivos).toEqual([]);
  });

  it('sin inscripción no está habilitado', () => {
    const h = calcularHabilitacion(datos({ inscripcion: null }), '2026-05-02');
    expect(h.habilitado).toBe(false);
    expect(codigos(h)).toEqual(['sin-inscripcion']);
  });

  it('una inscripción posterior al partido no habilita ese partido', () => {
    const h = calcularHabilitacion(datos({ inscripcion: inscripcion({ fecha: '2026-05-10' }) }), '2026-05-02');
    expect(codigos(h).includes('inscripcion-posterior')).toBe(true);
  });

  it('dado de baja por pase no juega con el equipo de origen', () => {
    const baja = { fecha: '2026-07-04', motivo: 'pase' as const, pase_id: 'pas-1' };
    expect(calcularHabilitacion(datos({ inscripcion: inscripcion({ baja }) }), '2026-06-27').habilitado).toBe(true);
    const h = calcularHabilitacion(datos({ inscripcion: inscripcion({ baja }) }), '2026-07-11');
    expect(codigos(h)).toEqual(['baja']);
  });

  it('falta de firma, foto o cédula: cada una es un motivo', () => {
    const h = calcularHabilitacion(
      datos({
        inscripcion: inscripcion({ firma_validada_el: null, foto_validada_el: null, cedula_validada_el: null }),
      }),
      '2026-05-02',
    );
    expect(codigos(h)).toEqual(['falta-cedula', 'falta-foto', 'falta-firma']);
    expect(h.motivos[2].texto).toBe('Falta la firma.');
  });

  it('la documentación validada después del partido no lo habilita para ese partido', () => {
    const h = calcularHabilitacion(
      datos({ inscripcion: inscripcion({ firma_validada_el: '2026-05-10' }) }),
      '2026-05-02',
    );
    expect(codigos(h)).toEqual(['falta-firma']);
  });

  it('con una suspensión pendiente no está habilitado y dice cuántas fechas le quedan', () => {
    const sancion: Sancion = {
      id: 'san-1',
      temporada_id: 'tem-2026',
      tipo: 'suspension',
      origen: 'roja',
      jugador_id: 'jug-1',
      inscripcion_id: 'ins-1',
      equipo_temporada_id: 'et-1',
      fechas: 3,
      monto: 0,
      partido_id: 'par-2026-05-02',
      fecha: '2026-05-02',
      observaciones: '',
      cargo_id: null,
      anulacion: null,
    };
    const partidosEquipo = [partido('2026-05-02'), partido('2026-05-09'), partido('2026-05-16', 'programado')];
    const h = calcularHabilitacion(datos({ sanciones: [sancion], partidosEquipo }), '2026-05-16');
    expect(h.habilitado).toBe(false);
    expect(h.motivos[0].texto).toBe('Sanción: le quedan 2 fechas de 3.');
  });

  it('descartado por jugar en la liga oficial desde una fecha', () => {
    const ins = inscripcion({ descartado_desde: '2026-09-12' });
    expect(calcularHabilitacion(datos({ inscripcion: ins }), '2026-09-05').habilitado).toBe(true);
    expect(codigos(calcularHabilitacion(datos({ inscripcion: ins }), '2026-09-19'))).toEqual(['descartado']);
  });

  it('con la inscripción impaga no está habilitado', () => {
    const h = calcularHabilitacion(datos({ movimientos: [] }), '2026-05-02');
    expect(codigos(h)).toEqual(['deuda-jugador']);
    expect(h.motivos[0].texto).toMatch(/^Debe inscripción \(\$\s?450\)\.$/);
  });

  it('el pago habilita desde el día en que se registró', () => {
    const movimientos = [pago('car-1', '2026-05-02', 450)];
    expect(calcularHabilitacion(datos({ movimientos }), '2026-04-25').habilitado).toBe(false);
    expect(calcularHabilitacion(datos({ movimientos }), '2026-05-02').habilitado).toBe(true);
  });

  it('una multa impaga del equipo inhabilita a todos sus jugadores', () => {
    const multa = cargo({
      id: 'car-m',
      concepto: 'Multa por rojas',
      monto: 3600,
      monto_restante: 3600,
      inscripcion_id: null,
      origen: 'multa',
      fecha: '2026-06-06',
    });
    const h = calcularHabilitacion(datos({ cargosEquipo: [multa] }), '2026-06-13');
    expect(h.habilitado).toBe(false);
    expect(codigos(h)).toEqual(['deuda-equipo']);
    expect(h.motivos[0].texto).toMatch(/Multa por rojas/);

    const equipo = habilitacionEquipo(
      { cargosEquipo: [multa], movimientos: [pago('car-m', '2026-06-10', 3600)] },
      '2026-06-13',
    );
    expect(equipo.habilitado).toBe(true);
  });

  it('acumula todos los motivos a la vez', () => {
    const h = calcularHabilitacion(
      datos({ inscripcion: inscripcion({ firma_validada_el: null }), movimientos: [] }),
      '2026-05-02',
    );
    expect(codigos(h)).toEqual(['falta-firma', 'deuda-jugador']);
  });

  it('calcula avisos si se le pasan los eventos', () => {
    const evento: EventoPartido = {
      tipo: 'amarilla',
      jugador_id: 'jug-1',
      inscripcion_id: 'ins-1',
      equipo_temporada_id: 'et-1',
      minuto: null,
    };
    const h = calcularHabilitacion(
      datos({
        paraAvisos: {
          eventosTemporada: [evento, evento, evento, evento],
          parametros: { amarillas_por_fecha: 5 } as ParametrosTemporada,
        },
      }),
      '2026-05-02',
    );
    expect(h.habilitado).toBe(true);
    expect(h.avisos.map((a) => a.codigo)).toEqual(['amarilla-mas']);
  });
});
