import { ChangeDetectionStrategy, Component, input, model, ViewEncapsulation } from '@angular/core';

/**
 * Input de monto en pesos, tolerante: acepta `1500`, `1.500` o `$ 1500`.
 * Leé el valor con `parsearMonto` (`core/formato`).
 */
@Component({
  selector: 'ui-input-monto',
  template: `
    <span class="ui-input-monto">
      <span class="ui-input-monto__signo" aria-hidden="true">$</span>
      <input
        class="ui-campo__control ui-input-monto__control"
        [id]="id()"
        [name]="nombre()"
        [value]="valor()"
        inputmode="decimal"
        autocomplete="off"
        [required]="requerido()"
        (input)="onInput($event)"
      />
    </span>
  `,
  styleUrl: './input-monto.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents', '[attr.id]': 'null' },
})
export class UiInputMonto {
  readonly id = input.required<string>();
  readonly nombre = input('monto');
  readonly valor = model('');
  readonly requerido = input(true);

  protected onInput(evento: Event): void {
    this.valor.set((evento.target as HTMLInputElement).value);
  }
}
