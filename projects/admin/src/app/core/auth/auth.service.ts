import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, finalize, of, shareReplay, tap } from 'rxjs';
import { AuthResponse, CurrentUser, LoginRequest } from './auth.models';
import { TokenStorageService } from './token-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenStorage = inject(TokenStorageService);
  private refreshRequest$: Observable<AuthResponse> | null = null;

  readonly currentUser = signal<CurrentUser | null>(null);

  get isAuthenticated(): boolean {
    return this.tokenStorage.accessToken !== null;
  }

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', credentials).pipe(
      tap((tokens) => this.tokenStorage.save(tokens)),
    );
  }

  loadCurrentUser(): Observable<CurrentUser> {
    const cachedUser = this.currentUser();

    if (cachedUser) {
      return of(cachedUser);
    }

    return this.http.get<CurrentUser>('/api/auth/me').pipe(
      tap((user) => this.currentUser.set(user)),
    );
  }

  refresh(): Observable<AuthResponse> {
    const refreshToken = this.tokenStorage.refreshToken;

    if (!refreshToken) {
      throw new Error('نشست شما پایان یافته است.');
    }

    if (!this.refreshRequest$) {
      this.refreshRequest$ = this.http
        .post<AuthResponse>('/api/auth/refresh', { refreshToken })
        .pipe(
          tap((tokens) => this.tokenStorage.save(tokens)),
          shareReplay(1),
          finalize(() => {
            this.refreshRequest$ = null;
          }),
        );
    }

    return this.refreshRequest$!;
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

  clearSession(): void {
    this.tokenStorage.clear();
    this.currentUser.set(null);
  }
}
