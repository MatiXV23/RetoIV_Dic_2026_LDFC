import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { UiBoton } from '../boton/boton';
import { DialogoService, EstadoConfirmacion } from './dialogo.service';

let siguienteIdDialogo = 0;

/**
 * Cierra un `<dialog>` nativo reproduciendo su animación de salida.
 */
function cerrarConAnimacion(dialogo: HTMLDialogElement, alTerminar: () => void): void {
  dialogo.classList.add('ui-dialogo--saliendo');
  const animaciones =
    typeof dialogo.getAnimations === 'function' ? dialogo.getAnimations({ subtree: true }) : [];
  Promise.all(animaciones.map((a) => a.finished.catch(() => undefined))).then(() => {
    dialogo.classList.remove('ui-dialogo--saliendo');
    if (dialogo.open) {
      dialogo.close();
    }
    alTerminar();
  });
}

/**
 * Diálogo modal declarativo sobre `<dialog>` nativo con título, botón de cerrar y contenido proyectado.
 */
@Component({
  selector: 'ui-dialogo',
  imports: [UiBoton],
  template: `
    <dialog
      #dialogoEl
      class="ui-dialogo"
      [class.ui-dialogo--ancho]="ancho()"
      [class.ui-dialogo--completo]="completo()"
      [attr.aria-labelledby]="tituloId"
      (click)="onBackdropClick($event)"
      (cancel)="onCancel($event)"
    >
      <div class="ui-dialogo__encabezado">
        <h2 class="ui-dialogo__titulo" [id]="tituloId">{{ titulo() }}</h2>
        <ui-boton
          texto="Cerrar"
          variante="fantasma"
          icono="cerrar"
          [soloIcono]="true"
          accionAttr="cerrar-dialogo"
          (pulsar)="solicitarCierre()"
        />
      </div>
      <div class="ui-dialogo__cuerpo">
        <ng-content />
      </div>
    </dialog>
  `,
  styleUrl: './dialogo.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiDialogo {
  readonly abierto = input(false);
  readonly titulo = input.required<string>();
  readonly ancho = input(false);
  readonly completo = input(false);

  readonly cerrar = output<void>();

  protected readonly tituloId = `ui-dialogo-titulo-${++siguienteIdDialogo}`;
  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('dialogoEl');
  private cerrando = false;

  constructor() {
    effect(() => {
      const estaAbierto = this.abierto();
      const el = this.dialogRef()?.nativeElement;
      if (!el) return;

      if (estaAbierto) {
        this.cerrando = false;
        el.classList.remove('ui-dialogo--saliendo');
        if (!el.open && typeof el.showModal === 'function') {
          el.showModal();
        }
      } else if (el.open && !this.cerrando) {
        this.cerrando = true;
        cerrarConAnimacion(el, () => {
          this.cerrando = false;
        });
      }
    });
  }

  protected onBackdropClick(evento: MouseEvent): void {
    const el = this.dialogRef()?.nativeElement;
    if (el && evento.target === el) {
      this.solicitarCierre();
    }
  }

  protected onCancel(evento: Event): void {
    evento.preventDefault();
    this.solicitarCierre();
  }

  protected solicitarCierre(): void {
    if (this.cerrando) return;
    const el = this.dialogRef()?.nativeElement;
    if (el?.open) {
      this.cerrando = true;
      cerrarConAnimacion(el, () => {
        this.cerrando = false;
        this.cerrar.emit();
      });
    } else {
      this.cerrar.emit();
    }
  }
}

/**
 * Host global para `DialogoService.confirmar(...)`. Debe montarse una vez en la raíz (`App`).
 */
@Component({
  selector: 'ui-confirmar-host',
  imports: [UiBoton],
  template: `
    @if (dialogoService.confirmacion(); as conf) {
      <dialog
        #confirmarEl
        class="ui-dialogo"
        aria-labelledby="ui-confirmar-titulo"
        (click)="onBackdropClick($event, conf)"
        (cancel)="onCancel($event, conf)"
      >
        <h2 class="ui-dialogo__titulo" id="ui-confirmar-titulo">{{ conf.titulo }}</h2>
        <p class="ui-dialogo__texto">{{ conf.texto }}</p>
        <div class="ui-dialogo__acciones">
          <ui-boton
            [texto]="conf.textoCancelar"
            variante="secundario"
            accionAttr="cancelar"
            (pulsar)="responder(false, conf)"
          />
          <ui-boton
            [texto]="conf.textoConfirmar"
            [variante]="conf.peligro ? 'peligro' : 'primario'"
            accionAttr="confirmar"
            (pulsar)="responder(true, conf)"
          />
        </div>
      </dialog>
    }
  `,
  styleUrl: './dialogo.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
})
export class UiConfirmarHost {
  protected readonly dialogoService = inject(DialogoService);
  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('confirmarEl');
  private respondido: EstadoConfirmacion | null = null;

  constructor() {
    effect(() => {
      const conf = this.dialogoService.confirmacion();
      const el = this.dialogRef()?.nativeElement;
      if (conf && el && !el.open && typeof el.showModal === 'function') {
        this.respondido = null;
        el.classList.remove('ui-dialogo--saliendo');
        el.showModal();
      }
    });
  }

  protected onBackdropClick(evento: MouseEvent, conf: EstadoConfirmacion): void {
    const el = this.dialogRef()?.nativeElement;
    if (el && evento.target === el) {
      this.responder(false, conf);
    }
  }

  protected onCancel(evento: Event, conf: EstadoConfirmacion): void {
    evento.preventDefault();
    this.responder(false, conf);
  }

  protected responder(respuesta: boolean, conf: EstadoConfirmacion): void {
    if (this.respondido === conf) return;
    this.respondido = conf;
    conf.resolver(respuesta);
    const el = this.dialogRef()?.nativeElement;
    if (el?.open) {
      cerrarConAnimacion(el, () => {
        this.dialogoService.limpiarSiActual(conf);
      });
    } else {
      this.dialogoService.limpiarSiActual(conf);
    }
  }
}
