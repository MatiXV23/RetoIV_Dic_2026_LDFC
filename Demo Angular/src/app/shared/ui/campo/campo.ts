import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';

/**
 * Campo de formulario: label, control, ayuda y error. Todo input va dentro de uno.
 * El control lleva la clase `ui-campo__control` y el mismo id que `id`.
 */
@Component({
  selector: 'ui-campo',
  template: `
    <div class="ui-campo" [class.ui-campo--error]="!!error()" [class.m-shake]="!!error()">
      <label class="ui-campo__etiqueta" [attr.for]="id()">{{ etiqueta() }}</label>
      <ng-content />
      @if (ayuda()) {
        <p class="ui-campo__ayuda" [id]="id() + '-ayuda'">{{ ayuda() }}</p>
      }
      @if (error()) {
        <p class="ui-campo__error" [id]="id() + '-error'">{{ error() }}</p>
      }
    </div>
  `,
  styleUrl: './campo.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents', '[attr.id]': 'null' },
})
export class UiCampo {
  readonly id = input.required<string>();
  readonly etiqueta = input.required<string>();
  readonly ayuda = input<string | undefined>(undefined);
  readonly error = input<string | undefined>(undefined);
}
