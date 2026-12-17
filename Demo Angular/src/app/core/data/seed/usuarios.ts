/** Seed: usuarios de la demo. Nombres ficticios. */

import type { Usuario } from '../../domain/modelos';
import { pad } from './azar';
import { equipos } from './equipos';

const DELEGADOS: string[] = [
  'Andrés Viera', 'Bruno Techera', 'Diego Larrosa', 'Esteban Piriz', 'Facundo Olivera', 'Gastón Montero',
  'Hernán Duarte', 'Ignacio Ramos', 'Joaquín Fagúndez', 'Leandro Bentancor', 'Marcelo Cabrera', 'Pablo Machado',
];

export const usuarios: Usuario[] = [
  { id: 'usr-cn-01', nombre: 'Ricardo Méndez', rol: 'cuerpo-neutral', cargo: 'Presidente', equipo_id: null },
  { id: 'usr-cn-02', nombre: 'Laura Sosa', rol: 'cuerpo-neutral', cargo: 'Tesorera', equipo_id: null },
  { id: 'usr-cn-03', nombre: 'Martín Acosta', rol: 'cuerpo-neutral', cargo: 'Secretario', equipo_id: null },
  ...equipos.map((e, i): Usuario => ({
    id: `usr-del-${pad(i + 1, 2)}`,
    nombre: DELEGADOS[i],
    rol: 'delegado',
    cargo: null,
    equipo_id: e.id,
  })),
];
