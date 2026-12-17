import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { UiIcono } from '../icono/icono';

export interface ColumnaTabla {
  clave: string;
  titulo: string;
  ordenable?: boolean;
  /** Alinea a la derecha con números tabulares. */
  numerica?: boolean;
  /** En mobile es el título de la fila. */
  principal?: boolean;
  /** En mobile va a la derecha del título, sin rótulo (un estado, un monto o un botón). */
  fin?: boolean;
  /** Se oculta en mobile. */
  soloDesktop?: boolean;
  /** En mobile no muestra el rótulo (por ejemplo, un botón de tres puntos). */
  sinEtiqueta?: boolean;
}

export interface OrdenTabla {
  clave: string;
  desc: boolean;
}

export interface FilaTabla {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  routerLink?: string | any[];
  href?: string;
  /** Si viene (y no hay `routerLink`/`href`), toda la fila es un botón que emite `pulsarFila`. */
  accion?: string;
  valor?: string;
  celdas: Record<string, string | number | null | undefined>;
  /** Por ejemplo, un registro anulado o dado de baja. */
  atenuada?: boolean;
  /** Referencia opcional al objeto de dominio para plantillas `uiCelda`. */
  datos?: unknown;
}

export interface ContextoCelda {
  $implicit: FilaTabla;
  columna: ColumnaTabla;
  valor: string | number | null | undefined;
}

/**
 * Ordena filas de datos por una clave. Utilidad para las pantallas.
 */
export function ordenarPor<T>(items: readonly T[], valor: (item: T) => string | number, desc: boolean): T[] {
  return [...items].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    const r =
      typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb), 'es');
    return desc ? -r : r;
  });
}

/**
 * Normaliza un texto para buscar sin importar tildes ni mayúsculas.
 */
export function normalizarBusqueda(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

/**
 * Directiva para definir una plantilla personalizada para una columna de `<ui-lista-tabla>`:
 * `<ng-template uiCelda="estado" let-fila>...</ng-template>`
 */
@Directive({
  selector: 'ng-template[uiCelda]',
})
export class UiCeldaDirective {
  readonly clave = input.required<string>({ alias: 'uiCelda' });
  readonly template = inject<TemplateRef<ContextoCelda>>(TemplateRef);
}

/**
 * Campo de búsqueda para poner arriba de una lista o tabla.
 */
@Component({
  selector: 'ui-busqueda-lista',
  imports: [UiIcono],
  template: `
    <div class="ui-lista-tabla__busqueda">
      <label class="u-oculto-visual" [attr.for]="id()">{{ etiqueta() }}</label>
      <span class="ui-lista-tabla__lupa"><ui-icono nombre="buscar" /></span>
      <input
        class="ui-lista-tabla__input"
        [id]="id()"
        type="search"
        [placeholder]="placeholder()"
        [value]="valor()"
        autocomplete="off"
        (input)="onInput($event)"
      />
    </div>
  `,
  styleUrl: './lista-tabla.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents', '[attr.id]': 'null' },
})
export class UiBusquedaLista {
  readonly id = input.required<string>();
  readonly etiqueta = input.required<string>();
  readonly placeholder = input.required<string>();
  readonly valor = model('');

  protected onInput(evento: Event): void {
    this.valor.set((evento.target as HTMLInputElement).value);
  }
}

/**
 * Tabla en desktop y lista de filas en mobile (el mismo HTML; cambia el CSS).
 * Soporta orden por encabezado, "Mostrar más", celdas personalizadas (`uiCelda`) y estado vacío proyectado (`[tabla-vacio]`).
 */
@Component({
  selector: 'ui-lista-tabla',
  imports: [NgTemplateOutlet, RouterLink],
  template: `
    <ng-template #celdaContenido let-fila let-col="col">
      @if (mapaPlantillas().get(col.clave); as tpl) {
        <ng-container
          *ngTemplateOutlet="tpl; context: { $implicit: fila, columna: col, valor: fila.celdas[col.clave] }"
        />
      } @else {
        {{ fila.celdas[col.clave] ?? '' }}
      }
    </ng-template>

    @if (filas().length === 0) {
      <div #vacioHost style="display: contents"><ng-content select="[tabla-vacio]" /></div>
    }

    @if (mostrarTabla()) {
      <div class="ui-lista-tabla" [class.ui-lista-tabla--compacta]="compacta()">
        <table class="ui-lista-tabla__tabla">
          <caption class="u-oculto-visual">{{ etiqueta() }}</caption>
          <thead>
            <tr>
              @for (c of columnas(); track c.clave) {
                <th
                  class="ui-lista-tabla__th"
                  [class.ui-lista-tabla__th--numerica]="!!c.numerica"
                  [class.ui-lista-tabla__celda--desktop]="!!c.soloDesktop"
                  scope="col"
                  [attr.aria-sort]="ariaSort(c.clave)"
                >
                  @if (c.ordenable) {
                    <button
                      class="ui-lista-tabla__ordenar"
                      type="button"
                      data-accion="ordenar"
                      [attr.data-valor]="c.clave"
                      (click)="ordenar.emit(c.clave)"
                    >
                      {{ c.titulo
                      }}<span class="ui-lista-tabla__flecha" aria-hidden="true">{{ flechaOrden(c.clave) }}</span>
                    </button>
                  } @else {
                    {{ c.titulo }}
                  }
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (f of filas(); track f.id) {
              <tr
                class="ui-lista-tabla__fila"
                [class.ui-lista-tabla__fila--link]="esFilaInteractiva(f)"
                [class.ui-lista-tabla__fila--atenuada]="!!f.atenuada"
                (click)="onRowClick($event, f)"
              >
                @for (c of columnas(); track c.clave) {
                  <td
                    class="ui-lista-tabla__celda"
                    [class.ui-lista-tabla__celda--numerica]="!!c.numerica"
                    [class.ui-lista-tabla__celda--principal]="!!c.principal"
                    [class.ui-lista-tabla__celda--fin]="!!c.fin"
                    [class.ui-lista-tabla__celda--desktop]="!!c.soloDesktop"
                    [attr.data-etiqueta]="c.principal || c.fin || c.sinEtiqueta ? '' : c.titulo"
                  >
                    @if (c.principal && f.routerLink !== undefined) {
                      <a class="ui-lista-tabla__link" [routerLink]="f.routerLink" (click)="pulsarFila.emit(f)">
                        <ng-container *ngTemplateOutlet="celdaContenido; context: { $implicit: f, col: c }" />
                      </a>
                    } @else if (c.principal && f.href) {
                      <a class="ui-lista-tabla__link" [href]="f.href" (click)="pulsarFila.emit(f)">
                        <ng-container *ngTemplateOutlet="celdaContenido; context: { $implicit: f, col: c }" />
                      </a>
                    } @else if (c.principal && (f.accion || filasClickeables())) {
                      <button
                        class="ui-lista-tabla__link"
                        type="button"
                        [attr.data-accion]="f.accion ?? null"
                        [attr.data-valor]="f.valor ?? f.id"
                        (click)="pulsarFila.emit(f)"
                      >
                        <ng-container *ngTemplateOutlet="celdaContenido; context: { $implicit: f, col: c }" />
                      </button>
                    } @else {
                      <ng-container *ngTemplateOutlet="celdaContenido; context: { $implicit: f, col: c }" />
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
        @if (quedan() > 0) {
          <div class="ui-lista-tabla__mas">
            <button
              class="ui-lista-tabla__boton-mas"
              type="button"
              data-accion="mostrar-mas"
              (click)="mostrarMas.emit()"
            >
              Mostrar más (quedan {{ quedan() }})
            </button>
          </div>
        }
      </div>
    }
  `,
  styleUrl: './lista-tabla.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiListaTabla {
  readonly etiqueta = input.required<string>();
  readonly columnas = input.required<ColumnaTabla[]>();
  readonly filas = input.required<FilaTabla[]>();
  readonly orden = input<OrdenTabla | null>(null);
  readonly total = input<number | undefined>(undefined);
  readonly compacta = input(false);
  readonly filasClickeables = input(false);
  readonly tieneVacio = input(false);

  readonly ordenar = output<string>();
  readonly mostrarMas = output<void>();
  readonly pulsarFila = output<FilaTabla>();

  private readonly router = inject(Router);
  private readonly celdasTpl = contentChildren(UiCeldaDirective);
  private readonly vacioHost = viewChild<ElementRef<HTMLDivElement>>('vacioHost');
  private readonly tieneVacioProyectado = signal(false);

  protected readonly mapaPlantillas = computed(() => {
    const mapa = new Map<string, TemplateRef<ContextoCelda>>();
    for (const dir of this.celdasTpl()) {
      mapa.set(dir.clave(), dir.template);
    }
    return mapa;
  });

  protected readonly quedan = computed(() => (this.total() ?? this.filas().length) - this.filas().length);

  protected readonly mostrarTabla = computed(
    () => this.filas().length > 0 || (!this.tieneVacio() && !this.tieneVacioProyectado()),
  );

  constructor() {
    afterRenderEffect(() => {
      const host = this.vacioHost()?.nativeElement;
      const tiene = Boolean(
        host &&
          Array.from(host.childNodes).some(
            (n) =>
              n.nodeType === Node.ELEMENT_NODE ||
              (n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim().length > 0),
          ),
      );
      if (tiene !== this.tieneVacioProyectado()) {
        this.tieneVacioProyectado.set(tiene);
      }
    });
  }

  protected esFilaInteractiva(fila: FilaTabla): boolean {
    return Boolean(fila.routerLink !== undefined || fila.href || fila.accion || this.filasClickeables());
  }

  protected onRowClick(evento: MouseEvent, fila: FilaTabla): void {
    if (!this.esFilaInteractiva(fila)) return;
    const objetivo = evento.target as HTMLElement | null;
    if (objetivo?.closest('a, button, input, select, textarea, label, summary, details')) {
      return;
    }
    if (typeof window !== 'undefined' && window.getSelection()?.toString()) {
      return;
    }
    if (fila.routerLink !== undefined) {
      this.pulsarFila.emit(fila);
      if (Array.isArray(fila.routerLink)) {
        void this.router.navigate(fila.routerLink);
      } else {
        void this.router.navigateByUrl(fila.routerLink);
      }
      return;
    }
    if (fila.href) {
      this.pulsarFila.emit(fila);
      window.location.assign(fila.href);
      return;
    }
    if (fila.accion || this.filasClickeables()) {
      this.pulsarFila.emit(fila);
    }
  }

  protected ariaSort(clave: string): 'ascending' | 'descending' | null {
    const ord = this.orden();
    if (!ord || ord.clave !== clave) return null;
    return ord.desc ? 'descending' : 'ascending';
  }

  protected flechaOrden(clave: string): string {
    const ord = this.orden();
    if (!ord || ord.clave !== clave) return '↕';
    return ord.desc ? '↓' : '↑';
  }
}
