import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import {
  agruparPorRol,
  puede,
  ROL_CUERPO_NEUTRAL,
  ROL_DELEGADO,
} from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { versionDatosSignal } from '../../core/data/almacen';
import { listarEquipos } from '../../core/data/equipos';
import { actualizarUsuario, crearUsuario, listarUsuarios } from '../../core/data/usuarios';
import type { Equipo, Rol, Usuario } from '../../core/domain/modelos';
import {
  ToastService,
  UiBoton,
  UiCampo,
  UiCeldaDirective,
  UiDialogo,
  UiEscudo,
  UiListaTabla,
  UiVacio,
  type ColumnaTabla,
  type FilaTabla,
} from '../../shared/ui';

const CARGOS_SUGERIDOS = ['Presidente', 'Vicepresidente', 'Tesorero', 'Secretario', 'Vocal'];

/**
 * Usuarios (solo cuerpo neutral): los crea la liga.
 * Cuerpo neutral (presidente, tesorero, secretario, vocales) y delegados (pueden ser varios por equipo).
 */
@Component({
  selector: 'app-usuarios',
  imports: [
    UiBoton,
    UiCampo,
    UiCeldaDirective,
    UiDialogo,
    UiEscudo,
    UiListaTabla,
    UiVacio,
  ],
  styleUrl: './usuarios.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    <section class="l-pagina f-usuarios">
      <header class="l-pagina__encabezado">
        <div class="l-pagina__titulos">
          <h1>Usuarios</h1>
          <p class="l-pagina__subtitulo">
            {{ cuerpoNeutral().length }} del cuerpo neutral · {{ delegados().length }} delegados
          </p>
        </div>
        @if (puedeGestionar()) {
          <div class="l-pagina__acciones">
            <ui-boton
              texto="Crear usuario"
              variante="primario"
              accionAttr="crear"
              (pulsar)="abrirUsuario(null)"
            />
          </div>
        }
      </header>

      <section class="l-pagina__seccion" aria-labelledby="usuarios-cn">
        <h2 class="l-pagina__seccion-titulo" id="usuarios-cn">Cuerpo neutral</h2>
        <ui-lista-tabla
          etiqueta="Usuarios del cuerpo neutral"
          [columnas]="columnasCuerpoNeutral()"
          [filas]="filasCuerpoNeutral()"
          [tieneVacio]="true"
        >
          <ng-template uiCelda="acciones" let-fila>
            @if (datosUsuario(fila); as u) {
              <ui-boton
                texto="Editar"
                variante="fantasma"
                accionAttr="editar"
                [valorAttr]="u.id"
                (pulsar)="abrirUsuario(u)"
              />
            }
          </ng-template>
          <ui-vacio tabla-vacio icono="usuarios" titulo="No hay usuarios del cuerpo neutral" />
        </ui-lista-tabla>
      </section>

      <section class="l-pagina__seccion" aria-labelledby="usuarios-del">
        <h2 class="l-pagina__seccion-titulo" id="usuarios-del">Delegados</h2>
        <ui-lista-tabla
          etiqueta="Delegados de los equipos"
          [columnas]="columnasDelegados()"
          [filas]="filasDelegados()"
          [tieneVacio]="true"
        >
          <ng-template uiCelda="equipo" let-fila>
            @if (equipoDeFila(fila); as eq) {
              <span class="f-usuarios__equipo">
                <ui-escudo [equipo]="eq" />
                <span>{{ eq.nombre }}</span>
              </span>
            } @else {
              Sin equipo
            }
          </ng-template>
          <ng-template uiCelda="acciones" let-fila>
            @if (datosUsuario(fila); as u) {
              <ui-boton
                texto="Editar"
                variante="fantasma"
                accionAttr="editar"
                [valorAttr]="u.id"
                (pulsar)="abrirUsuario(u)"
              />
            }
          </ng-template>
          <ui-vacio tabla-vacio icono="usuarios" titulo="No hay delegados" />
        </ui-lista-tabla>
      </section>
    </section>

    <!-- Diálogo: Crear / Editar usuario -->
    <ui-dialogo
      [titulo]="usuarioEditando() ? 'Editar a ' + usuarioEditando()!.nombre : 'Crear usuario'"
      [abierto]="modalAbierto()"
      (cerrar)="modalAbierto.set(false)"
    >
      <form class="ui-dialogo__form" (submit)="guardarUsuario($event)">
        <ui-campo
          id="usr-nombre"
          etiqueta="Nombre y apellido"
          [error]="errorNombre() || undefined"
        >
          <input
            class="ui-campo__control"
            id="usr-nombre"
            name="nombre"
            required
            autocomplete="off"
            [value]="formNombre()"
            (input)="alCambiarNombre($event)"
          />
        </ui-campo>

        <ui-campo id="usr-rol" etiqueta="Rol">
          <select
            class="ui-campo__control"
            id="usr-rol"
            name="rol"
            [value]="formRol()"
            (change)="alCambiarRol($event)"
          >
            <option [value]="rolDelegado" [selected]="formRol() === rolDelegado">
              Delegado de un equipo
            </option>
            <option [value]="rolCuerpoNeutral" [selected]="formRol() === rolCuerpoNeutral">
              Cuerpo neutral (acceso total)
            </option>
          </select>
        </ui-campo>

        <div [attr.data-solo]="rolDelegado" [hidden]="formRol() !== rolDelegado">
          <ui-campo
            id="usr-equipo"
            etiqueta="Equipo"
            ayuda="Un equipo puede tener varios delegados."
          >
            <select
              class="ui-campo__control"
              id="usr-equipo"
              name="equipo_id"
              required
              [disabled]="formRol() !== rolDelegado"
              [value]="formEquipoId()"
              (change)="formEquipoId.set(valorControl($event))"
            >
              @for (e of equipos(); track e.id) {
                <option [value]="e.id" [selected]="e.id === formEquipoId()">{{ e.nombre }}</option>
              }
            </select>
          </ui-campo>
        </div>

        <div [attr.data-solo]="rolCuerpoNeutral" [hidden]="formRol() !== rolCuerpoNeutral">
          <ui-campo id="usr-cargo" etiqueta="Cargo">
            <input
              class="ui-campo__control"
              id="usr-cargo"
              name="cargo"
              list="usr-cargos"
              autocomplete="off"
              [disabled]="formRol() !== rolCuerpoNeutral"
              [value]="formCargo()"
              (input)="formCargo.set(valorControl($event))"
            />
            <datalist id="usr-cargos">
              @for (c of cargosSugeridos; track c) {
                <option [value]="c"></option>
              }
            </datalist>
          </ui-campo>
        </div>

        <div class="f-usuarios__form-acciones">
          <ui-boton
            texto="Cancelar"
            variante="secundario"
            accionAttr="cerrar-dialogo"
            (pulsar)="modalAbierto.set(false)"
          />
          <ui-boton
            [texto]="usuarioEditando() ? 'Guardar usuario' : 'Crear usuario'"
            variante="primario"
            tipo="submit"
          />
        </div>
      </form>
    </ui-dialogo>
  `,
})
export class UsuariosComponent {
  private readonly sesion = inject(SesionService);
  private readonly toast = inject(ToastService);

  protected readonly rolDelegado = ROL_DELEGADO;
  protected readonly rolCuerpoNeutral = ROL_CUERPO_NEUTRAL;
  protected readonly cargosSugeridos = CARGOS_SUGERIDOS;

  private readonly usuarios = signal<Usuario[]>([]);
  protected readonly equipos = signal<Equipo[]>([]);
  private readonly equipoPorId = computed(() => new Map(this.equipos().map((e) => [e.id, e])));

  protected readonly puedeGestionar = computed(() =>
    puede(this.sesion.usuario(), 'gestionar:usuarios'),
  );

  private readonly agrupados = computed(() => {
    const { cuerpoNeutral, delegados } = agruparPorRol(this.usuarios());
    const mapa = this.equipoPorId();
    const nombreEquipo = (u: Usuario): string => mapa.get(u.equipo_id ?? '')?.nombre ?? '';
    return {
      cuerpoNeutral: [...cuerpoNeutral].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
      delegados: [...delegados].sort(
        (a, b) =>
          nombreEquipo(a).localeCompare(nombreEquipo(b), 'es') ||
          a.nombre.localeCompare(b.nombre, 'es'),
      ),
    };
  });

  protected readonly cuerpoNeutral = computed(() => this.agrupados().cuerpoNeutral);
  protected readonly delegados = computed(() => this.agrupados().delegados);

  protected readonly columnasCuerpoNeutral = computed<ColumnaTabla[]>(() => [
    { clave: 'nombre', titulo: 'Nombre', principal: true },
    { clave: 'cargo', titulo: 'Cargo', sinEtiqueta: true },
    ...(this.puedeGestionar() ? [{ clave: 'acciones', titulo: 'Acciones', fin: true }] : []),
  ]);

  protected readonly filasCuerpoNeutral = computed<FilaTabla[]>(() =>
    this.cuerpoNeutral().map((u) => ({
      id: u.id,
      datos: u,
      celdas: {
        nombre: u.nombre,
        cargo: u.cargo ?? '—',
        acciones: '',
      },
    })),
  );

  protected readonly columnasDelegados = computed<ColumnaTabla[]>(() => [
    { clave: 'nombre', titulo: 'Nombre', principal: true },
    { clave: 'equipo', titulo: 'Equipo', sinEtiqueta: true },
    ...(this.puedeGestionar() ? [{ clave: 'acciones', titulo: 'Acciones', fin: true }] : []),
  ]);

  protected readonly filasDelegados = computed<FilaTabla[]>(() =>
    this.delegados().map((u) => ({
      id: u.id,
      datos: u,
      celdas: {
        nombre: u.nombre,
        equipo: this.equipoPorId().get(u.equipo_id ?? '')?.nombre ?? 'Sin equipo',
        acciones: '',
      },
    })),
  );

  // Modal Crear / Editar usuario
  protected readonly modalAbierto = signal(false);
  protected readonly usuarioEditando = signal<Usuario | null>(null);
  protected readonly formNombre = signal('');
  protected readonly formRol = signal<Rol>(ROL_DELEGADO);
  protected readonly formEquipoId = signal('');
  protected readonly formCargo = signal('');
  protected readonly errorNombre = signal('');

  private cargaId = 0;

  constructor() {
    effect(() => {
      const usr = this.sesion.usuario();
      versionDatosSignal();
      if (!usr) return;
      void this.cargar();
    });
  }

  private async cargar(): Promise<void> {
    const esta = ++this.cargaId;
    const [listaUsuarios, listaEquipos] = await Promise.all([listarUsuarios(), listarEquipos()]);
    if (esta !== this.cargaId) return;
    this.usuarios.set(listaUsuarios);
    this.equipos.set(listaEquipos);
  }

  protected datosUsuario(fila: FilaTabla): Usuario | null {
    return (fila.datos as Usuario | undefined) ?? null;
  }

  protected equipoDeFila(fila: FilaTabla): Equipo | null {
    const u = this.datosUsuario(fila);
    if (!u?.equipo_id) return null;
    return this.equipoPorId().get(u.equipo_id) ?? null;
  }

  protected valorControl(evento: Event): string {
    return (evento.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected abrirUsuario(usuario: Usuario | null): void {
    if (!this.puedeGestionar()) return;
    this.usuarioEditando.set(usuario);
    this.formNombre.set(usuario?.nombre ?? '');
    this.formRol.set(usuario?.rol ?? ROL_DELEGADO);
    this.formEquipoId.set(usuario?.equipo_id ?? this.equipos()[0]?.id ?? '');
    this.formCargo.set(usuario?.cargo ?? '');
    this.errorNombre.set('');
    this.modalAbierto.set(true);
  }

  protected alCambiarNombre(evento: Event): void {
    this.formNombre.set(this.valorControl(evento));
    if (this.errorNombre()) this.errorNombre.set('');
  }

  protected alCambiarRol(evento: Event): void {
    const rol = this.valorControl(evento) as Rol;
    this.formRol.set(rol);
    if (rol === ROL_DELEGADO && !this.formEquipoId()) {
      this.formEquipoId.set(this.equipos()[0]?.id ?? '');
    }
  }

  protected async guardarUsuario(evento: Event): Promise<void> {
    evento.preventDefault();
    const nombre = this.formNombre().trim();
    if (!nombre) {
      this.errorNombre.set('Escribí el nombre y el apellido.');
      return;
    }
    const rol = this.formRol();
    const esDelegado = rol === ROL_DELEGADO;
    if (esDelegado && !this.formEquipoId()) return;

    const cambios: Omit<Usuario, 'id'> = {
      nombre,
      rol,
      cargo: esDelegado ? null : this.formCargo().trim() || null,
      equipo_id: esDelegado ? this.formEquipoId() : null,
    };

    const editando = this.usuarioEditando();
    if (editando) await actualizarUsuario(editando.id, cambios);
    else await crearUsuario(cambios);

    this.modalAbierto.set(false);
    this.toast.mostrar(
      editando
        ? `Guardaste los cambios de ${cambios.nombre}.`
        : `Creaste el usuario de ${cambios.nombre}. Ya puede entrar desde el login de la demo.`,
    );
  }
}
