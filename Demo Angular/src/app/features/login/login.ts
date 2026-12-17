/**
 * Login SIMULADO de la demo: sin contraseña, se elige con qué usuario entrar.
 * Arriba, dos accesos rápidos (cuerpo neutral y delegado); abajo, cualquier otro usuario.
 */

import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { agruparPorRol, nombreRol } from '../../core/auth/permisos';
import { SesionService } from '../../core/auth/sesion.service';
import { reiniciarDemo, versionDatosSignal } from '../../core/data/almacen';
import { listarEquipos } from '../../core/data/equipos';
import { listarUsuarios } from '../../core/data/usuarios';
import type { Equipo, Usuario } from '../../core/domain/modelos';
import { DialogoService, ToastService, UiBoton, UiEscudo, UiIcono } from '../../shared/ui';

/** Usuarios de los accesos rápidos: el presidente y el delegado del equipo que usa el tutorial. */
const RAPIDO_CUERPO_NEUTRAL = 'usr-cn-01';
const RAPIDO_DELEGADO = 'usr-del-05';

interface GrupoUsuarios {
  titulo: string;
  lista: Usuario[];
}

@Component({
  selector: 'app-login',
  imports: [UiBoton, UiEscudo, UiIcono],
  styleUrl: './login.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { style: 'display: contents' },
  template: `
    <main class="f-login">
      <div class="f-login__marca">
        <img
          class="f-login__logo"
          src="assets/logo-blanco.svg"
          alt="Liga Salteña de Fútbol Comercial"
        />
      </div>

      <section class="f-login__tarjeta" aria-labelledby="login-titulo">
        <div class="f-login__encabezado">
          <h1 id="login-titulo" class="f-login__titulo">Entrá a la demo</h1>
          <p class="f-login__texto">Los datos son ficticios. Elegí con qué rol querés ver la app.</p>
        </div>

        <div class="f-login__rapidos">
          @if (rapidoNeutral(); as rn) {
            <button
              class="f-login__rapido"
              type="button"
              data-accion="entrar"
              [attr.data-valor]="rn.id"
              (click)="entrar(rn.id)"
            >
              <span class="f-login__rapido-icono"><ui-icono nombre="escudo" tamano="lg" /></span>
              <span class="f-login__rapido-textos">
                <span class="f-login__rapido-titulo">Entrar como cuerpo neutral</span>
                <span class="f-login__rapido-detalle"
                  >{{ rn.nombre }}{{ rn.cargo ? ' · ' + rn.cargo : '' }} · acceso total</span
                >
              </span>
              <ui-icono nombre="derecha" />
            </button>
          }

          @if (rapidoDelegado(); as rd) {
            <button
              class="f-login__rapido"
              type="button"
              data-accion="entrar"
              [attr.data-valor]="rd.id"
              (click)="entrar(rd.id)"
            >
              <span class="f-login__rapido-icono">
                @if (equipoRapido(); as eq) {
                  <ui-escudo [equipo]="eq" tamano="md" />
                } @else {
                  <ui-icono nombre="usuario" tamano="lg" />
                }
              </span>
              <span class="f-login__rapido-textos">
                <span class="f-login__rapido-titulo">Entrar como delegado</span>
                <span class="f-login__rapido-detalle"
                  >{{ rd.nombre }} · {{ equipoRapido()?.nombre ?? '' }}</span
                >
              </span>
              <ui-icono nombre="derecha" />
            </button>
          }
        </div>

        <details class="f-login__otros">
          <summary class="f-login__otros-resumen">Entrar con otro usuario</summary>
          <div class="f-login__grupos">
            @for (grupo of grupos(); track grupo.titulo) {
              <div class="f-login__grupo">
                <h2 class="f-login__grupo-titulo">{{ grupo.titulo }}</h2>
                <ul class="f-login__usuarios" role="list">
                  @for (u of grupo.lista; track u.id) {
                    <li>
                      <button
                        class="f-login__usuario"
                        type="button"
                        data-accion="entrar"
                        [attr.data-valor]="u.id"
                        (click)="entrar(u.id)"
                      >
                        @if (equipoDe(u); as eq) {
                          <ui-escudo [equipo]="eq" />
                        } @else {
                          <ui-icono nombre="usuario" />
                        }
                        <span class="f-login__usuario-nombre">{{ u.nombre }}</span>
                        <span class="f-login__usuario-detalle">{{ detalleUsuario(u) }}</span>
                      </button>
                    </li>
                  }
                </ul>
              </div>
            }
          </div>
        </details>

        <div class="f-login__pie">
          <ui-boton
            texto="Ver partidos sin entrar"
            variante="fantasma"
            icono="sitio"
            routerLink="/publico"
          />
          <ui-boton
            texto="Reiniciar demo"
            variante="fantasma"
            icono="reiniciar"
            accionAttr="reiniciar"
            (pulsar)="reiniciar()"
          />
        </div>
      </section>
    </main>
  `,
})
export class LoginComponent {
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  private readonly dialogo = inject(DialogoService);
  private readonly toast = inject(ToastService);

  private readonly usuarios = signal<Usuario[]>([]);
  private readonly equipoPorId = signal<Map<string, Equipo>>(new Map());

  private readonly agrupados = computed(() => {
    const mapa = this.equipoPorId();
    const { cuerpoNeutral, delegados: sinOrden } = agruparPorRol(this.usuarios());
    const delegados = [...sinOrden].sort((a, b) =>
      (mapa.get(a.equipo_id ?? '')?.nombre ?? '').localeCompare(
        mapa.get(b.equipo_id ?? '')?.nombre ?? '',
        'es',
      ),
    );
    return { cuerpoNeutral, delegados };
  });

  protected readonly rapidoNeutral = computed(() => {
    const todos = this.usuarios();
    return (
      todos.find((u) => u.id === RAPIDO_CUERPO_NEUTRAL) ?? this.agrupados().cuerpoNeutral[0] ?? null
    );
  });

  protected readonly rapidoDelegado = computed(() => {
    const todos = this.usuarios();
    return todos.find((u) => u.id === RAPIDO_DELEGADO) ?? this.agrupados().delegados[0] ?? null;
  });

  protected readonly equipoRapido = computed(() => {
    const rd = this.rapidoDelegado();
    return rd?.equipo_id ? (this.equipoPorId().get(rd.equipo_id) ?? null) : null;
  });

  protected readonly grupos = computed<GrupoUsuarios[]>(() => {
    const { cuerpoNeutral, delegados } = this.agrupados();
    return [
      { titulo: 'Cuerpo neutral', lista: cuerpoNeutral },
      { titulo: 'Delegados', lista: delegados },
    ].filter((g) => g.lista.length > 0);
  });

  constructor() {
    effect(() => {
      versionDatosSignal();
      void this.cargar();
    });
  }

  private async cargar(): Promise<void> {
    const [usuarios, equipos] = await Promise.all([listarUsuarios(), listarEquipos()]);
    this.equipoPorId.set(new Map(equipos.map((e) => [e.id, e])));
    this.usuarios.set(usuarios);
  }

  protected equipoDe(u: Usuario): Equipo | null {
    return u.equipo_id ? (this.equipoPorId().get(u.equipo_id) ?? null) : null;
  }

  protected detalleUsuario(u: Usuario): string {
    return u.cargo
      ? u.cargo
      : (this.equipoPorId().get(u.equipo_id ?? '')?.nombre ?? nombreRol(u));
  }

  protected async entrar(usuarioId: string): Promise<void> {
    const usuario = await this.sesion.iniciarSesion(usuarioId);
    if (usuario) {
      await this.router.navigateByUrl('/inicio', { replaceUrl: true });
    } else {
      this.toast.mostrar('No encontramos ese usuario. Reiniciá la demo y probá de nuevo.', {
        tono: 'peligro',
      });
    }
  }

  protected async reiniciar(): Promise<void> {
    const ok = await this.dialogo.confirmar({
      titulo: '¿Reiniciar la demo?',
      texto:
        'Se pierden los cambios que hiciste en este navegador y vuelven los datos ficticios originales.',
      textoConfirmar: 'Reiniciar demo',
      peligro: true,
    });
    if (ok) {
      await reiniciarDemo();
      this.toast.mostrar('Listo: la demo volvió a los datos originales.');
    }
  }
}
