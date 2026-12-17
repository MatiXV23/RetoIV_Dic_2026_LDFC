/**
 * Seed: equipos. Son los 12 equipos reales de la liga (públicos, D-05).
 * TODO(C-24): faltan los escudos; mientras tanto se muestran las iniciales.
 */

import type { Equipo } from '../../domain/modelos';

export const equipos: Equipo[] = [
  { id: 'eq-01', nombre: 'Delta FC', iniciales: 'DFC', escudo: null },
  { id: 'eq-02', nombre: 'Dale Verde', iniciales: 'DV', escudo: null },
  { id: 'eq-03', nombre: 'Deportivo VJ', iniciales: 'DVJ', escudo: null },
  { id: 'eq-04', nombre: 'Burton FC', iniciales: 'BFC', escudo: null },
  { id: 'eq-05', nombre: 'La Mecánica', iniciales: 'LM', escudo: null },
  { id: 'eq-06', nombre: 'La Cafetera', iniciales: 'LC', escudo: null },
  { id: 'eq-07', nombre: 'Pistoleros FC', iniciales: 'PFC', escudo: null },
  { id: 'eq-08', nombre: 'La Resaka FC', iniciales: 'LR', escudo: null },
  { id: 'eq-09', nombre: 'La Academia', iniciales: 'LA', escudo: null },
  { id: 'eq-10', nombre: 'La República FC', iniciales: 'LRF', escudo: null },
  { id: 'eq-11', nombre: 'Villa España', iniciales: 'VE', escudo: null },
  { id: 'eq-12', nombre: 'Seven 24 FC', iniciales: 'S24', escudo: null },
];
