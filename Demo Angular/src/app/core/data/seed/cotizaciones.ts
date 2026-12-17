/**
 * Cotizaciones ficticias de la UM y la UR. TODO(C-14): valores reales y si la UM es la UR.
 * La UR cambia todos los meses; acá hay unos pocos cambios para que se vea el historial.
 */

import type { Cotizacion } from '../../domain/modelos';

export const cotizaciones: Cotizacion[] = [
  { id: 'cot-um-2025', unidad: 'UM', vigente_desde: '2025-03-01', valor: 1700, cargada_por: 'usr-cn-02' },
  { id: 'cot-um-2026', unidad: 'UM', vigente_desde: '2026-03-01', valor: 1800, cargada_por: 'usr-cn-02' },
  { id: 'cot-ur-2025', unidad: 'UR', vigente_desde: '2025-03-01', valor: 1700, cargada_por: 'usr-cn-02' },
  { id: 'cot-ur-2026-03', unidad: 'UR', vigente_desde: '2026-03-01', valor: 1800, cargada_por: 'usr-cn-02' },
  { id: 'cot-ur-2026-09', unidad: 'UR', vigente_desde: '2026-09-01', valor: 1850, cargada_por: 'usr-cn-02' },
];
