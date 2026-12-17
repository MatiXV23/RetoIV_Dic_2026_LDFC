import { validarFechasClave, validarParametros } from './parametros-temporada';
import type { Motivo, ParametrosTemporada } from './modelos';

const fechas = {
  inicio: '2026-04-01',
  fin: '2026-12-20',
  dia_pases: '2026-08-01',
  inicio_liguilla: '2026-12-19',
};

const parametros: ParametrosTemporada = {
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

const codigos = (e: Motivo[]) => e.map((x) => x.codigo);

describe('core/domain/parametros-temporada', () => {
  it('fechas clave en orden y dentro de la temporada', () => {
    expect(validarFechasClave(fechas)).toEqual([]);
  });

  it('la Liguilla no puede empezar antes del día de pases', () => {
    expect(codigos(validarFechasClave({ ...fechas, inicio_liguilla: '2026-07-01' }))).toEqual([
      'liguilla-antes-de-pases',
    ]);
  });

  it('las fechas clave no pueden quedar fuera de la temporada', () => {
    expect(codigos(validarFechasClave({ ...fechas, inicio_liguilla: '2027-01-10' })).includes('fuera-de-temporada')).toBe(
      true,
    );
  });

  it('faltan fechas', () => {
    expect(codigos(validarFechasClave({ ...fechas, dia_pases: '' }))).toEqual(['incompleto']);
  });

  it('parámetros válidos, con montos a definir', () => {
    expect(validarParametros(parametros)).toEqual([]);
  });

  it('rechaza umbrales en cero o con decimales y montos negativos', () => {
    const errores = codigos(
      validarParametros({ ...parametros, amarillas_por_fecha: 0, fechas_por_roja: 1.5, monto_pase: -1 }),
    );
    expect(errores).toEqual(['amarillas_por_fecha', 'fechas_por_roja', 'monto_pase']);
  });

  it('el empate no da más puntos que la victoria', () => {
    expect(codigos(validarParametros({ ...parametros, puntos_empate: 4 }))).toEqual(['puntos']);
  });

  it('los topes por equipo son enteros y pueden ser 0; la pena externa arranca en 1', () => {
    expect(validarParametros({ ...parametros, cupos_oriundo: 0 })).toEqual([]);
    expect(
      codigos(
        validarParametros({
          ...parametros,
          cupos_primera: -1,
          pases_especiales_por_equipo: 1.5,
          pena_externa_minima: 0,
        }),
      ),
    ).toEqual(['pena_externa_minima', 'cupos_primera', 'pases_especiales_por_equipo']);
  });
});
