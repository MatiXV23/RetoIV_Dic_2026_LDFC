/** Seed: temporadas. Fechas y montos ficticios o supuestos (ver TODO). */

import type { Temporada } from '../../domain/modelos';

export const temporadas: Temporada[] = [
  {
    id: 'tem-2026',
    anio: 2026,
    nombre: 'Temporada 2026',
    inicio: '2026-04-01',
    fin: '2026-12-30',
    dia_pases: '2026-08-01', // TODO(C-08): falta la fecha real
    inicio_liguilla: '2026-12-19', // TODO(C-01, C-09)
    parametros: {
      monto_inscripcion: 450, // Reglamento, art. 5: ¼ UM
      monto_pase: 450, // Reglamento, art. 20: ¼ UM además de la inscripción
      monto_pase_especial: 900, // Reglamento, art. 20 bis: ½ UM
      pases_especiales_por_equipo: 3, // Reglamento, art. 20 bis
      cupos_primera: 3, // Reglamento, art. 15
      cupos_primera_equipo_nuevo: 1, // Reglamento, art. 17
      cupos_oriundo: 3, // Reglamento, art. 19
      cupos_juvenil: 3, // Reglamento, art. 23
      monto_confirmacion: null, // TODO(C-14): falta el monto
      monto_derecho_protesta: 1800, // Estatuto, art. 74: 1 UM, se devuelve si la protesta prospera
      ur_equipo_nuevo: 4, // C-14 y C-23
      amarillas_por_fecha: 5, // Estatuto, art. 70 a
      amarillas_por_fecha_liguilla: 2, // Estatuto, art. 70 c
      roja_reinicia_amarillas: true, // Estatuto, art. 70 b
      fechas_por_roja: 1, // Pena automática; la definitiva la fija el Tribunal de Penas (art. 71)
      rojas_por_multa: 5, // Estatuto, art. 70 d (C-19)
      rojas_por_multa_liguilla: 3, // Estatuto, art. 70 e
      um_multa_rojas: 2, // Estatuto, art. 70 d y e (C-19)
      expulsados_para_observacion: 5, // Estatuto, art. 70 f
      pena_externa_minima: 10, // Reglamento, art. 34: con 10 partidos o más no se puede inscribir
      puntos_victoria: 3, // TODO(C-27)
      puntos_empate: 1, // TODO(C-27)
    },
  },
];
