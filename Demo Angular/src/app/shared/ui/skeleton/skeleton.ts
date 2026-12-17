import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';

/**
 * Esqueleto de carga: nunca pantalla en blanco.
 */
@Component({
  selector: 'ui-skeleton',
  template: `
    <div class="ui-skeleton" aria-busy="true" aria-label="Cargando">
      <span class="ui-skeleton__titulo"></span>
      @for (i of indices(); track i) {
        <span class="ui-skeleton__fila"></span>
      }
    </div>
  `,
  styleUrl: './skeleton.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiSkeleton {
  readonly filas = input(4);

  protected readonly indices = computed(() => Array.from({ length: this.filas() }, (_, i) => i));
}
