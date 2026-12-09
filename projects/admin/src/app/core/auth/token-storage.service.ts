import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AuthResponse } from './auth.models';

const ACCESS_TOKEN_KEY = 'admin.access-token';
const REFRESH_TOKEN_KEY = 'admin.refresh-token';

@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  get accessToken(): string | null {
    return this.isBrowser ? sessionStorage.getItem(ACCESS_TOKEN_KEY) : null;
  }

  get refreshToken(): string | null {
    return this.isBrowser ? sessionStorage.getItem(REFRESH_TOKEN_KEY) : null;
  }

  save(tokens: AuthResponse): void {
    if (!this.isBrowser) return;
    sessionStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    sessionStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  }

  clear(): void {
    if (!this.isBrowser) return;
    sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}
