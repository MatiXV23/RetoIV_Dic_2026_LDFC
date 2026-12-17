import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { NombreIcono, UiIcono } from '../icono/icono';

export type TonoAlerta = 'peligro' | 'aviso' | 'info' | 'exito';

const ICONOS: Record<TonoAlerta, NombreIcono> = {
  peligro: 'x-circulo',
  aviso: 'alerta',
  info: 'info',
  exito: 'check-circulo',
};

/**
 * Panel de alerta, por ejemplo los no habilitados de un partido.
 */
@Component({
  selector: 'ui-alerta',
  imports: [UiIcono],
  template: `
    <section [class]="'ui-alerta ui-alerta--' + tono()">
      <ui-icono [nombre]="iconoNombre()" tamano="lg" />
      <div class="ui-alerta__cuerpo">
        <h2 class="ui-alerta__titulo">{{ titulo() }}</h2>
        @if (tieneContenido()) {
          <div class="ui-alerta__contenido"><ng-content /></div>
        }
      </div>
    </section>
  `,
  styleUrl: './alerta.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiAlerta {
  readonly tono = input<TonoAlerta>('info');
  readonly titulo = input.required<string>();
  readonly tieneContenido = input(true);

  protected readonly iconoNombre = computed<NombreIcono>(() => ICONOS[this.tono()]);
}
