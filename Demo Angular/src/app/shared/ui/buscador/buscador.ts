import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
  viewChildren,
  ViewEncapsulation,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { EquipoEscudo, UiEscudo } from '../escudo/escudo';
import { TipoEstado, UiEstado } from '../estado/estado';
import { UiIcono } from '../icono/icono';

export interface ResultadoBuscadorUi {
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  routerLink: string | any[];
  titulo: string;
  detalle: string;
  nota?: string;
  equipo?: EquipoEscudo;
  estadoTipo?: TipoEstado;
  estadoTexto?: string;
}

/**
 * Buscador con lista de resultados (combobox accesible). No conoce el dominio: recibe resultados armados.
 */
@Component({
  selector: 'ui-buscador',
  imports: [RouterLink, UiIcono, UiEscudo, UiEstado],
  template: `
    <div #contenedorEl class="ui-buscador">
      <label class="u-oculto-visual" [attr.for]="id()">{{ etiqueta() }}</label>
      <span class="ui-buscador__lupa"><ui-icono nombre="buscar" /></span>
      <input
        #inputEl
        class="ui-buscador__input"
        [id]="id()"
        type="search"
        [placeholder]="placeholder()"
        [value]="texto()"
        autocomplete="off"
        spellcheck="false"
        role="combobox"
        [attr.aria-expanded]="abierto() ? 'true' : 'false'"
        [attr.aria-controls]="id() + '-resultados'"
        aria-autocomplete="list"
        [attr.aria-activedescendant]="descendienteActivo()"
        (input)="onInput($event)"
        (focus)="onFocus()"
        (keydown)="onKeydown($event)"
      />
      <div
        class="ui-buscador__panel"
        [id]="id() + '-resultados'"
        role="listbox"
        [attr.aria-label]="etiqueta()"
        [hidden]="!abierto()"
      >
        @if (mensaje(); as msg) {
          <p class="ui-buscador__mensaje">{{ msg }}</p>
        }
        @for (r of resultados(); track r.id; let i = $index) {
          <a
            #opcionEl
            class="ui-buscador__resultado"
            [routerLink]="r.routerLink"
            role="option"
            [id]="id() + '-op-' + i"
            [attr.aria-selected]="i === indiceActivo() ? 'true' : 'false'"
            (click)="elegirResultado(r, false)"
          >
            @if (r.equipo; as eq) {
              <ui-escudo [equipo]="eq" tamano="md" />
            }
            <span class="ui-buscador__textos">
              <span class="ui-buscador__titulo">{{ r.titulo }}</span>
              <span class="ui-buscador__detalle">{{ r.detalle }}</span>
              @if (r.nota) {
                <span class="ui-buscador__nota">{{ r.nota }}</span>
              }
            </span>
            <span class="ui-buscador__fin">
              @if (r.estadoTipo; as est) {
                <ui-estado [tipo]="est" [texto]="r.estadoTexto" />
              }
            </span>
          </a>
        }
        @if (pie(); as textoPie) {
          <p class="ui-buscador__pie">{{ textoPie }}</p>
        }
      </div>
    </div>
  `,
  styleUrl: './buscador.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents', '[attr.id]': 'null' },
})
export class UiBuscador {
  readonly id = input.required<string>();
  readonly etiqueta = input.required<string>();
  readonly placeholder = input.required<string>();
  readonly resultados = input<ResultadoBuscadorUi[]>([]);
  readonly mensaje = input<string | undefined>(undefined);
  readonly pie = input<string | undefined>(undefined);
  readonly abierto = input(false);

  readonly buscar = output<string>();
  readonly seleccionar = output<ResultadoBuscadorUi>();
  readonly abiertoChange = output<boolean>();

  protected readonly texto = signal('');
  protected readonly indiceActivo = signal(-1);

  protected readonly descendienteActivo = computed(() => {
    const idx = this.indiceActivo();
    return this.abierto() && idx >= 0 && idx < this.resultados().length ? `${this.id()}-op-${idx}` : null;
  });

  private readonly contenedorRef = viewChild<ElementRef<HTMLDivElement>>('contenedorEl');
  private readonly inputRef = viewChild<ElementRef<HTMLInputElement>>('inputEl');
  private readonly opcionRefs = viewChildren<ElementRef<HTMLAnchorElement>>('opcionEl');

  private readonly router = inject(Router);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    effect(() => {
      this.resultados();
      if (!this.abierto()) {
        this.indiceActivo.set(-1);
      } else {
        this.indiceActivo.set(-1);
      }
    });

    const onDocumentClick = (evento: MouseEvent): void => {
      if (!this.abierto()) return;
      const contenedor = this.contenedorRef()?.nativeElement;
      if (contenedor && !contenedor.contains(evento.target as Node)) {
        this.cerrarPanel();
      }
    };

    this.doc.addEventListener('click', onDocumentClick);
    this.destroyRef.onDestroy(() => {
      this.doc.removeEventListener('click', onDocumentClick);
    });
  }

  protected onInput(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    this.texto.set(valor);
    this.buscar.emit(valor);
  }

  protected onFocus(): void {
    if (this.texto().trim() && (this.resultados().length > 0 || Boolean(this.mensaje()))) {
      this.abiertoChange.emit(true);
    }
  }

  protected onKeydown(evento: KeyboardEvent): void {
    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      if (!this.abierto()) {
        if (this.texto().trim()) {
          this.buscar.emit(this.texto());
          this.abiertoChange.emit(true);
        }
      } else {
        this.moverSeleccion(1);
      }
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      if (this.abierto()) {
        this.moverSeleccion(-1);
      }
    } else if (evento.key === 'Enter') {
      if (!this.abierto()) return;
      const lista = this.resultados();
      const idx = this.indiceActivo();
      const elegido = idx >= 0 && idx < lista.length ? lista[idx] : lista.length === 1 ? lista[0] : null;
      if (elegido) {
        evento.preventDefault();
        this.elegirResultado(elegido, true);
      }
    } else if (evento.key === 'Escape') {
      this.cerrarPanel();
    }
  }

  protected elegirResultado(resultado: ResultadoBuscadorUi, navegar: boolean): void {
    this.cerrarPanel();
    this.inputRef()?.nativeElement.blur();
    this.seleccionar.emit(resultado);
    if (navegar) {
      const link = resultado.routerLink;
      if (Array.isArray(link)) {
        void this.router.navigate(link);
      } else {
        void this.router.navigateByUrl(link);
      }
    }
  }

  private moverSeleccion(delta: number): void {
    const total = this.resultados().length;
    if (!total) return;
    const actual = this.indiceActivo();
    const siguiente = actual < 0 ? (delta > 0 ? 0 : total - 1) : (actual + delta + total) % total;
    this.indiceActivo.set(siguiente);
    this.opcionRefs()[siguiente]?.nativeElement.scrollIntoView({ block: 'nearest' });
  }

  private cerrarPanel(): void {
    this.indiceActivo.set(-1);
    if (this.abierto()) {
      this.abiertoChange.emit(false);
    }
  }
}
