import {
  cargosDePase,
  enCondicionDePase,
  periodoDePases,
  tipoDePase,
  validarMontosCobro,
  validarPase,
} from './pases';
import type { Cupo, Inscripcion, ParametrosTemporada, Temporada } from './modelos';

const temporada: Temporada = {
  id: 'tem-2026',
  anio: 2026,
  nombre: 'Temporada 2026',
  inicio: '2026-04-01',
  fin: '2026-12-20',
  dia_pases: '2026-08-01',
  inicio_liguilla: '2026-12-19',
  parametros: {
    monto_inscripcion: 450,
    monto_pase: 450,
    monto_pase_especial: 900,
    pases_especiales_por_equipo: 3,
  } as ParametrosTemporada,
};

function inscripcion(datos: Partial<Inscripcion> = {}): Inscripcion {
  return {
    id: 'ins-1',
    jugador_id: 'jug-1',
    equipo_temporada_id: 'et-1',
    numero_lbf: 10,
    cupo: null,
    fecha: '2026-04-01',
    cedula_validada_el: null,
    foto_validada_el: null,
    firma_validada_el: null,
    pena_ofi: false,
    descartado_desde: null,
    baja: null,
    cargada_por: 'usr-1',
    anulacion: null,
    ...datos,
  };
}

const cupos = {
  primera: { usados: 3, tope: 3 },
  oriundo: { usados: 0, tope: 3 },
  juvenil: { usados: 0, tope: 3 },
};
const base = {
  temporada,
  cupo: null as Cupo | null,
  cupos,
  pasesEspeciales: 0,
  jugador_id: 'jug-1',
  equipoDestinoId: 'et-2',
};

describe('core/domain/pases', () => {
  it('tipoDePase: entre temporadas antes del inicio, día de pases ese día, cerrado el resto', () => {
    expect(tipoDePase(temporada, '2026-03-15')).toBe('entre-temporadas');
    expect(tipoDePase(temporada, '2026-08-01')).toBe('dia-de-pases');
    expect(tipoDePase(temporada, '2026-08-02')).toBe(null);
    expect(tipoDePase(temporada, '2026-05-10')).toBe(null);
  });

  it('periodoDePases: avisa cuándo es el día de pases o que ya pasó', () => {
    expect(periodoDePases(temporada, '2026-05-10').abierto).toBe(false);
    expect(periodoDePases(temporada, '2026-05-10').texto).toMatch(/01\/08\/2026/);
    expect(periodoDePases(temporada, '2026-12-03').texto).toMatch(/fue el 01\/08\/2026/);
    expect(periodoDePases(temporada, '2026-08-01').abierto).toBe(true);
  });

  it('validarPase: el día de pases, con inscripción en otro equipo, se puede', () => {
    const errores = validarPase({ ...base, fecha: '2026-08-01', inscripcionesTemporada: [inscripcion()] });
    expect(errores).toEqual([]);
  });

  it('validarPase: fuera del período no se puede', () => {
    const errores = validarPase({ ...base, fecha: '2026-09-01', inscripcionesTemporada: [inscripcion()] });
    expect(errores.map((e) => e.codigo)).toEqual(['fuera-de-periodo']);
  });

  it('validarPase: al mismo equipo no se puede', () => {
    const errores = validarPase({
      ...base,
      equipoDestinoId: 'et-1',
      fecha: '2026-08-01',
      inscripcionesTemporada: [inscripcion()],
    });
    expect(errores.map((e) => e.codigo)).toEqual(['mismo-equipo']);
  });

  it('validarPase: el día de pases hace falta una inscripción activa', () => {
    const errores = validarPase({ ...base, fecha: '2026-08-01', inscripcionesTemporada: [] });
    expect(errores.map((e) => e.codigo)).toEqual(['sin-inscripcion']);
  });

  it('validarPase: un descartado por la liga oficial no puede pasar', () => {
    const errores = validarPase({
      ...base,
      fecha: '2026-08-01',
      inscripcionesTemporada: [inscripcion({ descartado_desde: '2026-07-20' })],
    });
    expect(errores.map((e) => e.codigo)).toEqual(['descartado']);
  });

  it('validarPase: entre temporadas no hace falta inscripción en la temporada de destino', () => {
    const errores = validarPase({ ...base, fecha: '2026-03-20', inscripcionesTemporada: [] });
    expect(errores).toEqual([]);
  });

  it('validarPase: el día de pases solo pasan jugadores libres (art. 20 bis)', () => {
    const datos = { ...base, fecha: '2026-08-01' };
    expect(
      validarPase({ ...datos, inscripcionesTemporada: [inscripcion({ cupo: 'oriundo' })] }).map((e) => e.codigo),
    ).toEqual(['no-libre']);
    expect(
      validarPase({ ...datos, cupo: 'oriundo', inscripcionesTemporada: [inscripcion()] }).map((e) => e.codigo),
    ).toEqual(['no-libre']);
  });

  it('validarPase: un equipo suma hasta 3 jugadores el día de pases (art. 20 bis)', () => {
    const datos = { ...base, fecha: '2026-08-01', inscripcionesTemporada: [inscripcion()] };
    expect(validarPase({ ...datos, pasesEspeciales: 2 })).toEqual([]);
    expect(validarPase({ ...datos, pasesEspeciales: 3 }).map((e) => e.codigo)).toEqual(['tope-pases']);
  });

  it('validarPase: entre temporadas tiene que quedar lugar en el cupo, sin el límite de 3 pases', () => {
    const datos = { ...base, fecha: '2026-03-20', inscripcionesTemporada: [], pasesEspeciales: 3 };
    expect(validarPase({ ...datos, cupo: 'oriundo' })).toEqual([]);
    expect(validarPase({ ...datos, cupo: 'primera' }).map((e) => e.codigo)).toEqual(['cupo-completo']);
  });

  it('cargosDePase: entre temporadas se suma a la inscripción; el día de pases, no', () => {
    expect(cargosDePase('entre-temporadas', temporada.parametros).map((c) => [c.concepto, c.monto])).toEqual([
      ['Inscripción', 450],
      ['Pase', 450],
    ]);
    expect(cargosDePase('dia-de-pases', temporada.parametros).map((c) => [c.concepto, c.monto])).toEqual([
      ['Pase', 900],
    ]);
  });

  it('enCondicionDePase: cuenta el último equipo de la temporada anterior (art. 20)', () => {
    const listas = [
      { fecha: '2025-08-02', equipo_id: 'eq-2' },
      { fecha: '2025-03-10', equipo_id: 'eq-1' },
    ];
    expect(enCondicionDePase(listas, 'eq-1')).toBe(true);
    expect(enCondicionDePase(listas, 'eq-2')).toBe(false);
    expect(enCondicionDePase([], 'eq-1')).toBe(false);
  });

  it('cargosDePase: usa los montos que fija el cuerpo neutral y un 0 no genera cargo', () => {
    expect(
      cargosDePase('entre-temporadas', temporada.parametros, { inscripcion: 500, pase: 0 }).map((c) => [
        c.concepto,
        c.monto,
      ]),
    ).toEqual([['Inscripción', 500]]);
    expect(
      cargosDePase('dia-de-pases', temporada.parametros, { pase: 1000 }).map((c) => [c.concepto, c.monto]),
    ).toEqual([['Pase', 1000]]);
  });

  it('validarMontosCobro: acepta 0 o más y rechaza negativos o montos ilegibles', () => {
    expect(validarMontosCobro({})).toEqual([]);
    expect(validarMontosCobro({ inscripcion: 0, pase: 450 })).toEqual([]);
    expect(validarMontosCobro({ inscripcion: -1, pase: Number.NaN }).map((e) => e.codigo)).toEqual([
      'monto-inscripcion',
      'monto-pase',
    ]);
  });
});
