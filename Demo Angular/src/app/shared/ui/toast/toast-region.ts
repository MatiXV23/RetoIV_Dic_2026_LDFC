import { ChangeDetectionStrategy, Component, inject, ViewEncapsulation } from '@angular/core';
import { NombreIcono, UiIcono } from '../icono/icono';
import { ToastItem, ToastService, TonoToast } from './toast.service';

/**
 * Región aria-live que renderiza todos los toasts activos de `ToastService`.
 */
@Component({
  selector: 'ui-toast-region',
  imports: [UiIcono],
  template: `
    <div class="ui-toast-region" role="status" aria-live="polite">
      @for (t of toastService.toasts(); track t.id) {
        <div
          [class]="'ui-toast ui-toast--' + t.tono"
          [class.ui-toast--saliendo]="t.saliendo"
          (animationend)="onAnimationEnd(t)"
        >
          <span class="ui-toast__icono">
            <ui-icono [nombre]="iconoPara(t.tono)" />
          </span>
          <span>{{ t.texto }}</span>
        </div>
      }
    </div>
  `,
  styleUrl: './toast.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiToastRegion {
  protected readonly toastService = inject(ToastService);

  protected iconoPara(tono: TonoToast): NombreIcono {
    return tono === 'exito' ? 'check-circulo' : tono === 'peligro' ? 'x-circulo' : 'info';
  }

  protected onAnimationEnd(toast: ToastItem): void {
    if (toast.saliendo) {
      this.toastService.quitar(toast.id);
    }
  }
}
