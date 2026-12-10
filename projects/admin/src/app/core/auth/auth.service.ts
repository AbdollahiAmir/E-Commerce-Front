import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, finalize, of, shareReplay, tap } from 'rxjs';
import {
  AuthResponse,
  ChangePasswordRequest,
  CurrentUser,
  EditProfileRequest,
  LoginRequest,
  RegisterRequest,
} from './auth.models';
import { TokenStorageService } from './token-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenStorage = inject(TokenStorageService);
  private refreshRequest$: Observable<AuthResponse> | null = null;
  private currentUserRequest$: Observable<CurrentUser> | null = null;

  readonly currentUser = signal<CurrentUser | null>(null);

  get isAuthenticated(): boolean {
    return this.tokenStorage.accessToken !== null;
  }

  hasPermission(required: string | readonly string[]): boolean {
    const permissions = this.currentUser()?.permissions ?? [];
    const requested = typeof required === 'string' ? [required] : required;
    const impliedBy: Record<string, readonly string[]> = {
      'products.view': ['products.create', 'products.edit', 'products.activate', 'products.delete', 'seo.manage'],
      'products.create': ['products.edit'],
      'orders.view': ['orders.manage'],
      'discounts.view': ['discounts.manage'],
      'users.view': ['users.manage'],
      'security.view': ['security.sessions'],
    };
    return requested.some((permission) =>
      permissions.includes(permission) || (impliedBy[permission] ?? []).some((grant) => permissions.includes(grant)),
    );
  }

  login(credentials: LoginRequest): Observable<AuthResponse> {
    this.clearSession();
    return this.http.post<AuthResponse>('/api/auth/login', credentials).pipe(
      tap((tokens) => this.tokenStorage.save(tokens)),
    );
  }

  register(details: RegisterRequest): Observable<AuthResponse> {
    this.clearSession();
    return this.http.post<AuthResponse>('/api/auth/register', details).pipe(
      tap((tokens) => this.tokenStorage.save(tokens)),
    );
  }

  loadCurrentUser(): Observable<CurrentUser> {
    const cachedUser = this.currentUser();
    if (cachedUser) return of(cachedUser);

    if (!this.currentUserRequest$) {
      this.currentUserRequest$ = this.http.get<CurrentUser>('/api/auth/me').pipe(
        tap((user) => this.currentUser.set(user)),
        finalize(() => { this.currentUserRequest$ = null; }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }

    return this.currentUserRequest$;
  }

  updateProfile(details: EditProfileRequest): Observable<CurrentUser> {
    return this.http.patch<CurrentUser>('/api/auth/me', details).pipe(
      tap((user) => this.currentUser.set(user)),
    );
  }

  changePassword(details: ChangePasswordRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/change-password', details).pipe(
      tap((tokens) => this.tokenStorage.save(tokens)),
    );
  }

  refresh(): Observable<AuthResponse> {
    const refreshToken = this.tokenStorage.refreshToken;
    if (!refreshToken) throw new Error('نشست شما پایان یافته است.');

    if (!this.refreshRequest$) {
      this.refreshRequest$ = this.http
        .post<AuthResponse>('/api/auth/refresh', { refreshToken })
        .pipe(
          tap((tokens) => this.tokenStorage.save(tokens)),
          finalize(() => { this.refreshRequest$ = null; }),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
    }

    return this.refreshRequest$;
  }

  logout(): Observable<void> {
    const refreshToken = this.tokenStorage.refreshToken;
    if (!refreshToken) {
      this.clearSession();
      return of(void 0);
    }

    return this.http.post<void>('/api/auth/logout', { refreshToken }).pipe(
      finalize(() => this.clearSession()),
    );
  }

  logoutAll(): Observable<void> {
    return this.http.post<void>('/api/auth/logout-all', null).pipe(
      tap(() => this.clearSession()),
    );
  }

  clearSession(): void {
    this.tokenStorage.clear();
    this.currentUser.set(null);
    this.currentUserRequest$ = null;
    this.refreshRequest$ = null;
  }
}
