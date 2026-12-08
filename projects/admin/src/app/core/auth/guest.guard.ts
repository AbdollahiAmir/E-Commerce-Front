import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Keeps authenticated users away from public authentication screens.
 * A stale/invalid token is cleared and the visitor may continue to login/register.
 */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated) return true;

  return auth.loadCurrentUser().pipe(
    map((user) => user.roles.length === 1 && user.roles[0] === 'Customer'
      ? router.createUrlTree(['/'])
      : router.createUrlTree(['/admin'])),
    catchError(() => {
      auth.clearSession();
      return of(true);
    }),
  );
};
