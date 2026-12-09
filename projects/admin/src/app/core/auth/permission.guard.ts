import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';

export const permissionGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const required = route.data['permission'] as string | string[] | undefined;

  if (!required) {
    return true;
  }

  return auth.loadCurrentUser().pipe(
    map((user) => {
      const requested = typeof required === 'string' ? [required] : required;
      return requested.some((permission) => user.permissions?.includes(permission))
        ? true
        : router.createUrlTree(['/access-denied']);
    }),
    catchError(() => {
      auth.clearSession();
      return of(router.createUrlTree(['/login']));
    }),
  );
};
