import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { TokenStorageService } from './token-storage.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const tokenStorage = inject(TokenStorageService);
  const router = inject(Router);

  const isAuthRequest = request.url.includes('/api/auth/login')
    || request.url.includes('/api/auth/refresh')
    || request.url.includes('/api/auth/register')
    || request.url.includes('/api/auth/logout');

  const accessToken = tokenStorage.accessToken;
  const authorizedRequest = accessToken && !isAuthRequest
    ? request.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } })
    : request;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || isAuthRequest) {
        return throwError(() => error);
      }

      try {
        return auth.refresh().pipe(
          switchMap((tokens) => next(
            request.clone({
              setHeaders: { Authorization: `Bearer ${tokens.accessToken}` },
            }),
          )),
          catchError((refreshError: unknown) => {
            auth.clearSession();
            void router.navigate(['/login']);
            return throwError(() => refreshError);
          }),
        );
      } catch (refreshError) {
        auth.clearSession();
        void router.navigate(['/login']);
        return throwError(() => refreshError);
      }
    }),
  );
};
