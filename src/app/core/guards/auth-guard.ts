import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { combineLatest } from 'rxjs';
import { filter, map, switchMap, take } from 'rxjs/operators';

import { AuthService } from '../services/auth';
import { AppState } from 'src/app/store/app.state';
import {
  selectMetadataLoaded,
  selectMetadataError,
  selectRoleNameByUuid,
} from 'src/app/store/metadata/metadata.selectors';

/**
 * Protege el backoffice: requiere sesión y un rol distinto de cliente.
 * user.role es un UUID, así que el nombre del rol se resuelve contra la
 * metadata (cargada al hacer login o restaurar sesión).
 */
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router      = inject(Router);
  const store       = inject<Store<AppState>>(Store);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/']);
  }

  const roleUuid = authService.getUser()?.role ?? '';

  return combineLatest([
    store.select(selectMetadataLoaded),
    store.select(selectMetadataError),
  ]).pipe(
    filter(([loaded, error]) => loaded || !!error),
    take(1),
    switchMap(() => store.select(selectRoleNameByUuid(roleUuid)).pipe(take(1))),
    map(roleName => {
      // Sin rol resoluble o rol cliente → fuera del backoffice
      if (!roleName || roleName === 'customer' || roleName === 'cliente') {
        return router.createUrlTree(['/']);
      }
      return true;
    }),
  );
};
