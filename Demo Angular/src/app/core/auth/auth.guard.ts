/**
 * Guards funcionales de autenticación y acceso.
 * Mismo criterio que la demo: sin sesión se ve el sitio público (y rutas de la app llevan al login);
 * con sesión se ve la app (y el sitio público/login redirigen al inicio).
 */

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SesionService } from './sesion.service';

export const requiereSesionGuard: CanActivateFn = () => {
  const sesion = inject(SesionService);
  const router = inject(Router);
  return sesion.usuario() ? true : router.createUrlTree(['/entrar']);
};

export const soloSinSesionGuard: CanActivateFn = () => {
  const sesion = inject(SesionService);
  const router = inject(Router);
  return sesion.usuario() ? router.createUrlTree(['/inicio']) : true;
};

export const raizRedirectGuard: CanActivateFn = () => {
  const sesion = inject(SesionService);
  const router = inject(Router);
  return router.createUrlTree([sesion.usuario() ? '/inicio' : '/publico']);
};
