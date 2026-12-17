/**
 * Noticias (fuera del MVP, PUB-03). Lista y detalle. La misma pantalla se ve:
 * - en el sitio público (`#/publico/noticias`), sin sesión;
 * - en la app (`#/noticias`), para todos los que entran. El cuerpo neutral además publica noticias nuevas,
 *   que se ven también en el sitio público.
 */

import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { puede } from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import { listarNoticias, obtenerNoticia, publicarNoticia } from '../../core/data/noticias';
import type { Noticia } from '../../core/domain/modelos';
import {
  CATEGORIAS_NOTICIA,
  LARGO_MAXIMO_RESUMEN,
  LARGO_MAXIMO_TITULO,
  validarNoticia,
} from '../../core/domain/noticias';
import { formatearFecha } from '../../core/formato';
import {
  ToastService,
  UiAlerta,
  UiBoton,
  UiCampo,
  UiDialogo,
  UiTarjeta,
  UiVacio,
} from '../../shared/ui';

@Component({
  selector: 'app-noticias',
  imports: [UiAlerta, UiBoton, UiCampo, UiDialogo, UiTarjeta, UiVacio],
  styleUrl: './publico.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    @if (id()) {
      @if (!cargandoDetalle()) {
        @if (noticiaDetalle(); as n) {
          <article class="l-pagina f-publico f-publico__articulo">
            <header class="l-pagina__titulos">
              <p class="f-publico__noticia-datos">
                {{ n.categoria }} · {{ formatearFecha(n.fecha) }}
              </p>
              <h1>{{ n.titulo }}</h1>
              <p class="f-publico__bajada">{{ n.resumen }}</p>
            </header>

            @if (n.imagen; as img) {
              <img
                class="f-publico__noticia-imagen f-publico__noticia-imagen--articulo"
                [src]="img.src"
                [alt]="img.alt"
                loading="lazy"
                width="1600"
                height="900"
              />
            }

            @if (n.ejemplo) {
              <ui-alerta tono="info" titulo="Noticia de ejemplo">
                El texto es inventado y la imagen es una ilustración de ejemplo.
              </ui-alerta>
            }

            @for (p of n.parrafos; track $index) {
              <p>{{ p }}</p>
            }

            <div>
              <ui-boton texto="Ver todas las noticias" [routerLink]="rutaLista()" />
            </div>
          </article>
        } @else {
          <ui-vacio icono="documento" titulo="No encontramos esa noticia">
            <ui-boton texto="Ver todas las noticias" [routerLink]="rutaLista()" />
          </ui-vacio>
        }
      }
    } @else {
      <section class="l-pagina f-publico f-publico__lista">
        <header class="l-pagina__encabezado">
          <div class="l-pagina__titulos">
            <h1>Noticias</h1>
          </div>
          @if (puedePublicar()) {
            <div class="l-pagina__acciones">
              <ui-boton
                texto="Publicar noticia"
                variante="primario"
                icono="noticia"
                accionAttr="publicar"
                (pulsar)="abrirPublicar()"
              />
            </div>
          }
        </header>

        <ui-alerta tono="info" titulo="Fuera de la primera versión">
          {{ textoAvisoLista() }}
        </ui-alerta>

        <ul class="f-publico__noticias" role="list">
          @for (n of noticias(); track n.id) {
            <li>
              <ui-tarjeta [routerLink]="rutaNoticia(n.id)">
                @if (n.imagen; as img) {
                  <img
                    class="f-publico__noticia-imagen f-publico__noticia-imagen--tarjeta"
                    [src]="img.src"
                    [alt]="img.alt"
                    loading="lazy"
                    width="1600"
                    height="900"
                  />
                }
                <p class="f-publico__noticia-datos">
                  {{ n.categoria }} · {{ formatearFecha(n.fecha) }}
                </p>
                <h2 class="f-publico__noticia-titulo">{{ n.titulo }}</h2>
                <p>{{ n.resumen }}</p>
              </ui-tarjeta>
            </li>
          }
        </ul>
      </section>

      @if (puedePublicar()) {
        <ui-dialogo
          titulo="Publicar noticia"
          [abierto]="dialogoPublicarAbierto()"
          (cerrar)="cerrarPublicar()"
        >
          <form #formPublicar class="ui-dialogo__form" novalidate (submit)="publicar($event)">
            <ui-campo id="not-titulo" etiqueta="Título">
              <input
                class="ui-campo__control"
                id="not-titulo"
                name="titulo"
                required
                [attr.maxlength]="LARGO_MAXIMO_TITULO"
                autocomplete="off"
                placeholder="Por ejemplo: Se juega la final del Clausura"
              />
            </ui-campo>

            <ui-campo id="not-categoria" etiqueta="Categoría">
              <select class="ui-campo__control" id="not-categoria" name="categoria" required>
                <option value="">Elegí la categoría</option>
                @for (c of CATEGORIAS_NOTICIA; track c) {
                  <option [value]="c">{{ c }}</option>
                }
              </select>
            </ui-campo>

            <ui-campo
              id="not-resumen"
              etiqueta="Resumen"
              ayuda="Una o dos líneas. Es lo que se ve en la lista."
            >
              <textarea
                class="ui-campo__control"
                id="not-resumen"
                name="resumen"
                rows="2"
                required
                [attr.maxlength]="LARGO_MAXIMO_RESUMEN"
                aria-describedby="not-resumen-ayuda"
              ></textarea>
            </ui-campo>

            <ui-campo
              id="not-texto"
              etiqueta="Texto"
              ayuda="Dejá una línea en blanco para empezar otro párrafo."
            >
              <textarea
                class="ui-campo__control"
                id="not-texto"
                name="texto"
                rows="6"
                required
                aria-describedby="not-texto-ayuda"
              ></textarea>
            </ui-campo>

            <p class="f-publico__error" data-error role="alert">{{ errorPublicar() }}</p>

            <div class="ui-dialogo__acciones">
              <ui-boton texto="Cancelar" accionAttr="cerrar-dialogo" (pulsar)="cerrarPublicar()" />
              <ui-boton
                texto="Publicar noticia"
                tipo="submit"
                variante="primario"
                [deshabilitado]="guardando()"
              />
            </div>
          </form>
        </ui-dialogo>
      }
    }
  `,
})
export class NoticiasComponent {
  private readonly sesion = inject(SesionService);
  private readonly toast = inject(ToastService);

  readonly id = input<string | undefined>(undefined);

  protected readonly formatearFecha = formatearFecha;
  protected readonly CATEGORIAS_NOTICIA = CATEGORIAS_NOTICIA;
  protected readonly LARGO_MAXIMO_TITULO = LARGO_MAXIMO_TITULO;
  protected readonly LARGO_MAXIMO_RESUMEN = LARGO_MAXIMO_RESUMEN;

  private readonly formRef = viewChild<ElementRef<HTMLFormElement>>('formPublicar');

  protected readonly noticias = signal<Noticia[]>([]);
  protected readonly noticiaDetalle = signal<Noticia | null>(null);
  protected readonly cargandoDetalle = signal(false);

  protected readonly dialogoPublicarAbierto = signal(false);
  protected readonly errorPublicar = signal('');
  protected readonly guardando = signal(false);

  protected readonly enPublico = computed(() => this.sesion.usuario() === null);
  protected readonly puedePublicar = computed(() =>
    puede(this.sesion.usuario(), 'publicar:noticias'),
  );
  protected readonly rutaLista = computed(() =>
    this.enPublico() ? ['/publico', 'noticias'] : ['/noticias'],
  );

  protected readonly textoAvisoLista = computed(() =>
    this.puedePublicar()
      ? 'Las noticias que vienen con la demo son de ejemplo, con textos inventados. Las que publiques se ven acá y en el sitio público.'
      : 'Las noticias que vienen con la demo son de ejemplo: los textos son inventados y las imágenes son ilustraciones, para mostrar cómo quedaría la sección.',
  );

  private consultaId = 0;

  constructor() {
    effect(() => {
      const noticiaId = this.id();
      versionDatosSignal();
      void this.cargar(noticiaId);
    });
  }

  private async cargar(noticiaId: string | undefined): Promise<void> {
    const esta = ++this.consultaId;
    if (noticiaId) {
      this.cargandoDetalle.set(true);
      const encontrada = await obtenerNoticia(noticiaId);
      if (esta !== this.consultaId) return;
      this.noticiaDetalle.set(encontrada);
      this.cargandoDetalle.set(false);
    } else {
      const lista = await listarNoticias();
      if (esta !== this.consultaId) return;
      this.noticias.set(lista);
    }
  }

  protected rutaNoticia(noticiaId: string): string[] {
    return this.enPublico() ? ['/publico', 'noticias', noticiaId] : ['/noticias', noticiaId];
  }

  protected abrirPublicar(): void {
    this.errorPublicar.set('');
    this.formRef()?.nativeElement.reset();
    this.dialogoPublicarAbierto.set(true);
  }

  protected cerrarPublicar(): void {
    this.dialogoPublicarAbierto.set(false);
  }

  protected async publicar(evento: Event): Promise<void> {
    evento.preventDefault();
    const usuario = this.sesion.usuario();
    const form = this.formRef()?.nativeElement;
    if (this.guardando() || !usuario || !form) return;

    const d = new FormData(form);
    const valor = (nombre: string): string => String(d.get(nombre) ?? '');
    const borrador = {
      titulo: valor('titulo'),
      categoria: valor('categoria'),
      resumen: valor('resumen'),
      texto: valor('texto'),
    };
    const [primero] = validarNoticia(borrador);
    if (primero) {
      this.errorPublicar.set(primero.texto);
      form.querySelector<HTMLElement>(`[name="${primero.campo}"]`)?.focus();
      return;
    }

    this.guardando.set(true);
    try {
      const noticia = await publicarNoticia(borrador, usuario.id);
      this.dialogoPublicarAbierto.set(false);
      this.errorPublicar.set('');
      form.reset();
      this.toast.mostrar(`Publicaste «${noticia.titulo}». Ya se ve en el sitio público.`);
    } catch (e) {
      this.errorPublicar.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }
}
