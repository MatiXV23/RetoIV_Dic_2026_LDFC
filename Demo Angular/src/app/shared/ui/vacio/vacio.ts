import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { NombreIcono, UiIcono } from '../icono/icono';

/**
 * Estado vacío: ícono, título, texto y, opcionalmente, una acción proyectada.
 */
@Component({
  selector: 'ui-vacio',
  imports: [UiIcono],
  template: `
    <div class="ui-vacio">
      <span class="ui-vacio__icono"><ui-icono [nombre]="icono()" tamano="xl" /></span>
      <h2 class="ui-vacio__titulo">{{ titulo() }}</h2>
      @if (texto()) {
        <div class="ui-vacio__texto">{{ texto() }}</div>
      }
      <ng-content />
    </div>
  `,
  styleUrl: './vacio.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiVacio {
  readonly icono = input<NombreIcono>('info');
  readonly titulo = input.required<string>();
  readonly texto = input<string | undefined>(undefined);
}
