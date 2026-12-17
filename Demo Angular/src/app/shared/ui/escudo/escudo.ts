import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import type { Equipo } from '../../../core/domain/modelos';

export type EquipoEscudo = Pick<Equipo, 'nombre' | 'iniciales' | 'escudo'>;

/**
 * Escudo del equipo (24 o 32 px) o, si falta, sus iniciales en un círculo neutro.
 */
@Component({
  selector: 'ui-escudo',
  template: `
    @if (equipo().escudo; as src) {
      <img [class]="'ui-escudo ui-escudo--' + tamano()" [src]="src" alt="" loading="lazy" />
    } @else {
      <span [class]="'ui-escudo ui-escudo--' + tamano() + ' ui-escudo--iniciales'" aria-hidden="true">{{
        equipo().iniciales
      }}</span>
    }
  `,
  styleUrl: './escudo.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiEscudo {
  readonly equipo = input.required<EquipoEscudo>();
  readonly tamano = input<'sm' | 'md'>('sm');
}
