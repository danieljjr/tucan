import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import {
  BehaviorSubject,
  catchError,
  filter,
  switchMap,
  take,
  throwError,
} from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth';

// Endpoints públicos que no llevan useruuid ni deben disparar refresh
const PUBLIC_ENDPOINTS = [
  '/auth/login',
  '/auth/forgot-password',
  '/auth/set-password',
  '/user/register',
  '/banner/get-list',
  '/banner/devices',
  '/raffle/get-raffles-by-type',
  '/raffle/get-raffles-by-time',
];

// Header interno para marcar requests ya reintentados (evita loop infinito)
const RETRY_HEADER = 'X-Auth-Retry';

// ── Estado compartido para serializar refreshes concurrentes ──
let isRefreshing   = false;
const refreshDone$ = new BehaviorSubject<boolean>(false);

function forceLogout(authService: AuthService, router: Router): void {
  isRefreshing = false;
  refreshDone$.next(false);
  authService.logout();
  router.navigate(['/']);
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService  = inject(AuthService);
  const router       = inject(Router);

  const isPublic     = PUBLIC_ENDPOINTS.some((e) => req.url.includes(e));
  const isRefreshReq = req.url.includes('/auth/refresh-token');
  const isRetry      = req.headers.has(RETRY_HEADER);

  const rawUser  = localStorage.getItem('tucan_user');
  const userUuid = rawUser ? (JSON.parse(rawUser)?.uuid ?? '') : '';

  // Siempre con credenciales (envía cookies HttpOnly automáticamente)
  let cloned = req.clone({ withCredentials: true });

  // Agrega useruuid a rutas protegidas
  if (!isPublic && userUuid) {
    cloned = cloned.clone({ setHeaders: { useruuid: userUuid } });
  }

  return next(cloned).pipe(
    catchError((err: unknown) => {
      const httpErr = err as HttpErrorResponse;

      const isAuthError =
        httpErr?.status === 401 ||
        httpErr?.status === 403 ||
        (httpErr?.status === 500 &&
          (httpErr?.error?.code === 401 || httpErr?.error?.code === 403));

      // No es error de auth → propagar tal cual
      if (!isAuthError) {
        return throwError(() => err);
      }

      // Endpoint público falló con auth error — no tocar la sesión, propagar
      if (isPublic) {
        return throwError(() => err);
      }

      // Es el propio refresh o ya reintentamos → el token de refresh también falló → logout
      if (isRefreshReq || isRetry) {
        forceLogout(authService, router);
        return throwError(() => err);
      }

      // Otro refresh ya está en curso → encolar y reintentar cuando termine
      if (isRefreshing) {
        return refreshDone$.pipe(
          filter((done) => done),
          take(1),
          switchMap(() => {
            // Marcar como retry para no entrar en loop si vuelve a fallar
            const retryReq = cloned.clone({ setHeaders: { [RETRY_HEADER]: '1' } });
            return next(retryReq);
          }),
        );
      }

      // ── Iniciar refresh ──
      isRefreshing = true;
      refreshDone$.next(false);

      return authService.refreshToken().pipe(
        catchError((refreshErr) => {
          // Refresh falló (cookie de refresh expirada o inválida) → forzar login
          forceLogout(authService, router);
          return throwError(() => refreshErr);
        }),
        switchMap(() => {
          // Refresh exitoso → reintentar request original (marcado para no loopearse)
          isRefreshing = false;
          refreshDone$.next(true);
          const retryReq = cloned.clone({ setHeaders: { [RETRY_HEADER]: '1' } });
          return next(retryReq);
        }),
      );
    }),
  );
};
