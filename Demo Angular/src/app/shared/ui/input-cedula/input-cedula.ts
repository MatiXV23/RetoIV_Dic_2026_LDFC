import { ChangeDetectionStrategy, Component, input, model, ViewEncapsulation } from '@angular/core';
import { formatearCedula } from '../../../core/formato';

/**
 * Input de cédula tolerante: acepta `12345678`, `1.234.567-8` o `1234567-8`.
 * Al salir del campo la muestra como `1.234.567-8`. La validación la hace la pantalla con `esCedulaValida`.
 */
@Component({
  selector: 'ui-input-cedula',
  template: `
    <input
      class="ui-campo__control ui-input-cedula"
      [id]="id()"
      [name]="nombre()"
      [value]="valor()"
      inputmode="numeric"
      autocomplete="off"
      placeholder="1.234.567-8"
      [required]="requerido()"
      (input)="onInput($event)"
      (blur)="onBlur($event)"
    />
  `,
  styleUrl: './input-cedula.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents', '[attr.id]': 'null' },
})
export class UiInputCedula {
  readonly id = input.required<string>();
  readonly nombre = input('cedula');
  readonly valor = model('');
  readonly requerido = input(true);

  protected onInput(evento: Event): void {
    this.valor.set((evento.target as HTMLInputElement).value);
  }

  protected onBlur(evento: FocusEvent): void {
    const inputEl = evento.target as HTMLInputElement;
    if (inputEl.value.replace(/\D/g, '').length >= 7) {
      const formateada = formatearCedula(inputEl.value);
      inputEl.value = formateada;
      this.valor.set(formateada);
    }
  }
}
