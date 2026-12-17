import { ChangeDetectionStrategy, Component, input, output, ViewEncapsulation } from '@angular/core';

export interface OpcionSegmento {
  valor: string;
  texto: string;
}

/**
 * Control segmentado: elegir una entre pocas vistas de la misma pantalla (la rueda, la vista de una lista).
 */
@Component({
  selector: 'ui-segmentos',
  template: `
    @if (opciones().length > 0) {
      <div class="ui-segmentos" role="group" [attr.aria-label]="etiqueta()">
        @for (o of opciones(); track o.valor) {
          <button
            class="ui-segmentos__opcion"
            type="button"
            [attr.data-accion]="accionAttr() || null"
            [attr.data-valor]="o.valor"
            [attr.aria-pressed]="o.valor === elegido() ? 'true' : 'false'"
            (click)="elegidoChange.emit(o.valor)"
          >
            {{ o.texto }}
          </button>
        }
      </div>
    }
  `,
  styleUrl: './segmentos.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiSegmentos {
  readonly etiqueta = input.required<string>();
  readonly opciones = input.required<OpcionSegmento[]>();
  readonly elegido = input.required<string>();
  readonly accionAttr = input<string>('');

  readonly elegidoChange = output<string>();
}
