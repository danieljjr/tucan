import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../services/loading.service';

const SKIP_METHODS = ['GET'];
const SKIP_URLS    = ['/auth/refresh-token'];

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const skip =
    SKIP_METHODS.includes(req.method) ||
    SKIP_URLS.some((url) => req.url.includes(url));

  if (skip) return next(req);

  const loadingService = inject(LoadingService);

  loadingService.show();

  return next(req).pipe(
    finalize(() => loadingService.hide()),
  );
};
