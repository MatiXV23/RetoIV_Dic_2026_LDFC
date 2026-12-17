import { Routes } from '@angular/router';
import {
  raizRedirectGuard,
  requiereSesionGuard,
  soloSinSesionGuard,
} from './core/auth/auth.guard';
import { AppLayoutComponent } from './layout/app-layout/app-layout';
import { PublicoLayoutComponent } from './layout/publico-layout/publico-layout';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [raizRedirectGuard],
    children: [],
  },
  {
    path: 'entrar',
    canActivate: [soloSinSesionGuard],
    loadComponent: () => import('./features/login/login').then((m) => m.LoginComponent),
  },
  {
    path: 'publico',
    component: PublicoLayoutComponent,
    canActivate: [soloSinSesionGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/publico/partidos').then((m) => m.PublicoPartidosComponent),
      },
      {
        path: 'tabla',
        loadComponent: () =>
          import('./features/publico/tabla').then((m) => m.PublicoTablaComponent),
      },
      {
        path: 'noticias',
        loadComponent: () =>
          import('./features/publico/noticias').then((m) => m.NoticiasComponent),
      },
      {
        path: 'noticias/:id',
        loadComponent: () =>
          import('./features/publico/noticias').then((m) => m.NoticiasComponent),
      },
    ],
  },
  {
    path: '',
    component: AppLayoutComponent,
    canActivate: [requiereSesionGuard],
    children: [
      {
        path: 'inicio',
        loadComponent: () => import('./features/inicio/inicio').then((m) => m.InicioComponent),
      },
      {
        path: 'fixture',
        loadComponent: () => import('./features/inicio/inicio').then((m) => m.InicioComponent),
      },
      {
        path: 'lista-buena-fe',
        loadComponent: () =>
          import('./features/lista-buena-fe/lista-buena-fe').then((m) => m.ListaBuenaFeComponent),
      },
      {
        path: 'rivales',
        data: { soloRivales: true },
        loadComponent: () =>
          import('./features/lista-buena-fe/lista-buena-fe').then((m) => m.ListaBuenaFeComponent),
      },
      {
        path: 'habilitaciones',
        loadComponent: () =>
          import('./features/habilitaciones/habilitaciones').then(
            (m) => m.HabilitacionesComponent,
          ),
      },
      {
        path: 'tabla',
        loadComponent: () => import('./features/tabla/tabla').then((m) => m.TablaComponent),
      },
      {
        path: 'pases',
        loadComponent: () => import('./features/pases/pases').then((m) => m.PasesComponent),
      },
      {
        path: 'cuentas',
        loadComponent: () =>
          import('./features/contabilidad/cuentas').then((m) => m.CuentasComponent),
      },
      {
        path: 'contabilidad',
        loadComponent: () =>
          import('./features/contabilidad/contabilidad').then((m) => m.ContabilidadComponent),
      },
      {
        path: 'sanciones',
        loadComponent: () =>
          import('./features/sanciones/sanciones').then((m) => m.SancionesComponent),
      },
      {
        path: 'temporada',
        loadComponent: () =>
          import('./features/temporada/temporada').then((m) => m.TemporadaComponent),
      },
      {
        path: 'equipos',
        loadComponent: () => import('./features/equipos/equipos').then((m) => m.EquiposComponent),
      },
      {
        path: 'usuarios',
        loadComponent: () =>
          import('./features/usuarios/usuarios').then((m) => m.UsuariosComponent),
      },
      {
        path: 'documentos',
        loadComponent: () =>
          import('./features/documentos/documentos').then((m) => m.DocumentosComponent),
      },
      {
        path: 'noticias',
        loadComponent: () =>
          import('./features/publico/noticias').then((m) => m.NoticiasComponent),
      },
      {
        path: 'noticias/:id',
        loadComponent: () =>
          import('./features/publico/noticias').then((m) => m.NoticiasComponent),
      },
      {
        path: 'partidos/:id',
        loadComponent: () =>
          import('./features/partidos/legajo').then((m) => m.LegajoComponent),
      },
      {
        path: 'jugadores/:id',
        loadComponent: () =>
          import('./features/jugadores/jugador').then((m) => m.JugadorComponent),
      },
    ],
  },
  {
    path: '**',
    canActivate: [raizRedirectGuard],
    children: [],
  },
];
