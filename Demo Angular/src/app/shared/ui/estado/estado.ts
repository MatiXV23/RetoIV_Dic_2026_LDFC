import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { NombreIcono, UiIcono } from '../icono/icono';

export type TipoEstado =
  | 'habilitado'
  | 'no-habilitado'
  | 'pendiente'
  | 'vigente'
  | 'cumplida'
  | 'anulada'
  | 'deuda'
  | 'aviso';

const ESTADOS: Record<TipoEstado, { tono: string; icono: NombreIcono; texto: string }> = {
  habilitado: { tono: 'exito', icono: 'check-circulo', texto: 'Habilitado' },
  'no-habilitado': { tono: 'peligro', icono: 'x-circulo', texto: 'No habilitado' },
  pendiente: { tono: 'aviso', icono: 'reloj', texto: 'Pendiente' },
  vigente: { tono: 'peligro', icono: 'tarjeta', texto: 'Vigente' },
  cumplida: { tono: 'neutro', icono: 'check', texto: 'Cumplida' },
  anulada: { tono: 'neutro', icono: 'anulada', texto: 'Anulada' },
  deuda: { tono: 'aviso', icono: 'dinero', texto: 'Con deuda' },
  aviso: { tono: 'aviso', icono: 'alerta', texto: 'Atención' },
};

/**
 * Badge de estado. Siempre ícono + texto: el estado nunca se comunica solo con color.
 */
@Component({
  selector: 'ui-estado',
  imports: [UiIcono],
  template: `
    <span [class]="'ui-estado ui-estado--' + info().tono">
      <ui-icono [nombre]="info().icono" tamano="sm" />
      <span>{{ texto() ?? info().texto }}</span>
    </span>
  `,
  styleUrl: './estado.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiEstado {
  readonly tipo = input.required<TipoEstado>();
  readonly texto = input<string | undefined>(undefined);

  protected readonly info = computed(() => ESTADOS[this.tipo()]);
}
