import { ChangeDetectionStrategy, Component, input, output, ViewEncapsulation } from '@angular/core';

export interface OpcionChip {
  valor: string;
  texto: string;
}

/**
 * Fichas de filtro: acotar una lista por estado o tipo ("Todos", "Habilitados", "No habilitados").
 */
@Component({
  selector: 'ui-chips',
  template: `
    <div class="ui-chips" role="group" [attr.aria-label]="etiqueta()">
      @for (o of opciones(); track o.valor) {
        <button
          class="ui-chips__chip"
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
  `,
  styleUrl: './chips.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiChips {
  readonly etiqueta = input.required<string>();
  readonly opciones = input.required<OpcionChip[]>();
  readonly elegido = input.required<string>();
  readonly accionAttr = input<string>('');

  readonly elegidoChange = output<string>();
}
