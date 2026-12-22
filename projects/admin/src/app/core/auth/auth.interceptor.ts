import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { TokenStorageService } from './token-storage.service';

function localizedHttpError(error: unknown): unknown {
  if (!(error instanceof HttpErrorResponse)) return error;
  const body = error.error && typeof error.error === 'object' ? error.error as Record<string, unknown> : {};
  const raw = [body['detail'], body['message'], body['title']].find(value => typeof value === 'string') as string | undefined;
  if (raw && /[\u0600-\u06FF]/.test(raw) && !/[A-Za-z]{2,}/.test(raw)) return error;
  const message = error.status === 0 ? 'ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.'
    : error.status === 400 || error.status === 422 ? 'اطلاعات واردشده درست نیست؛ موارد مشخص‌شده را بررسی کنید.'
    : error.status === 401 ? 'برای ادامه دوباره وارد حساب شوید.'
    : error.status === 403 ? 'اجازه انجام این کار را ندارید.'
    : error.status === 404 ? 'اطلاعات موردنظر پیدا نشد.'
    : error.status === 409 ? 'این اطلاعات تغییر کرده‌اند؛ صفحه را تازه‌سازی و دوباره تلاش کنید.'
    : error.status === 413 ? 'حجم فایل یا اطلاعات بیش از حد مجاز است.'
    : error.status === 429 ? 'تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کنید.'
    : error.status >= 500 ? 'در حال حاضر انجام این کار ممکن نیست؛ کمی بعد دوباره تلاش کنید.'
    : 'انجام این کار ممکن نشد؛ دوباره تلاش کنید.';
  return new HttpErrorResponse({ error: { ...body, detail: message, message, title: message }, headers: error.headers, status: error.status, statusText: error.statusText, url: error.url ?? undefined });
}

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
        return throwError(() => localizedHttpError(error));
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
            return throwError(() => localizedHttpError(refreshError));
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
