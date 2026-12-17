import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NombreIcono, UiIcono } from '../icono/icono';

export interface ItemMenu {
  texto: string;
  icono?: NombreIcono;
  href?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  routerLink?: string | any[];
  /** Valor de `data-accion`, si no es un link. */
  accion?: string;
  /** Marca la página actual (`aria-current="page"`). */
  actual?: boolean;
  /** Va separado de los anteriores (por ejemplo, acciones destructivas). */
  separado?: boolean;
}

/**
 * Menú desplegable sobre `popover` nativo. Lo abre un botón con `popovertarget="<id>"`.
 */
@Component({
  selector: 'ui-menu',
  imports: [RouterLink, UiIcono],
  template: `
    <div #popoverEl [class]="'ui-menu ui-menu--' + posicion()" [id]="id()" popover>
      @if (tieneEncabezado()) {
        <div class="ui-menu__encabezado">
          <ng-content select="[menu-encabezado]" />
        </div>
      }
      <ul class="ui-menu__lista" role="list">
        @for (item of items(); track item.texto + '-' + $index) {
          <li>
            @if (item.routerLink !== undefined) {
              <a
                class="ui-menu__item"
                [class.ui-menu__item--separado]="!!item.separado"
                [routerLink]="item.routerLink"
                [attr.aria-current]="item.actual ? 'page' : null"
                (click)="onItemClick(item)"
              >
                @if (item.icono) {
                  <ui-icono [nombre]="item.icono" />
                }
                <span>{{ item.texto }}</span>
              </a>
            } @else if (item.href !== undefined) {
              <a
                class="ui-menu__item"
                [class.ui-menu__item--separado]="!!item.separado"
                [href]="item.href"
                [attr.aria-current]="item.actual ? 'page' : null"
                (click)="onItemClick(item)"
              >
                @if (item.icono) {
                  <ui-icono [nombre]="item.icono" />
                }
                <span>{{ item.texto }}</span>
              </a>
            } @else {
              <button
                class="ui-menu__item"
                [class.ui-menu__item--separado]="!!item.separado"
                type="button"
                [attr.data-accion]="item.accion ?? ''"
                (click)="onItemClick(item)"
              >
                @if (item.icono) {
                  <ui-icono [nombre]="item.icono" />
                }
                <span>{{ item.texto }}</span>
              </button>
            }
          </li>
        }
      </ul>
    </div>
  `,
  styleUrl: './menu.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents', '[attr.id]': 'null' },
})
export class UiMenu {
  readonly id = input.required<string>();
  readonly posicion = input.required<'arriba' | 'abajo'>();
  readonly items = input.required<ItemMenu[]>();
  readonly tieneEncabezado = input(false);

  readonly seleccionar = output<ItemMenu>();

  private readonly popoverRef = viewChild<ElementRef<HTMLDivElement>>('popoverEl');

  cerrar(): void {
    const el = this.popoverRef()?.nativeElement as (HTMLDivElement & { hidePopover?: () => void }) | undefined;
    if (el && typeof el.hidePopover === 'function') {
      try {
        el.hidePopover();
      } catch {
        // El popover ya estaba cerrado.
      }
    }
  }

  protected onItemClick(item: ItemMenu): void {
    this.cerrar();
    this.seleccionar.emit(item);
  }
}
