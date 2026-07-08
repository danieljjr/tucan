import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';

/** Bloquea el acceso a rutas que el cashier no puede ver y lo redirige a clientes. */
export const cashierGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router      = inject(Router);

  const role = authService.getUser()?.role?.toLowerCase();

  if (role === 'cashier') {
    return router.createUrlTree(['/backoffice/clientes']);
  }

  return true;
};
