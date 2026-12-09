import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';
import { AuthResponse, CurrentUser } from './auth.models';
import { TokenStorageService } from './token-storage.service';

const tokens: AuthResponse = {
  tokenType: 'Bearer',
  accessToken: 'access-token',
  accessTokenExpiresAt: '2026-12-08T12:00:00Z',
  refreshToken: 'refresh-token',
  refreshTokenExpiresAt: '2026-12-15T12:00:00Z',
};

const user: CurrentUser = {
  id: 10,
  fullName: 'کاربر آزمایشی',
  phoneNumber: '09120000000',
  roles: ['Customer'],
  isAdmin: false,
  permissions: [],
  createdAt: '2026-01-01T00:00:00Z',
};

describe('AuthService', () => {
  let service: AuthService;
  let tokenStorage: TokenStorageService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    tokenStorage = TestBed.inject(TokenStorageService);
    http = TestBed.inject(HttpTestingController);
    tokenStorage.clear();
  });

  afterEach(() => {
    http.verify();
    tokenStorage.clear();
  });

  it('stores tokens after successful login', async () => {
    const result = firstValueFrom(service.login({ phoneNumber: user.phoneNumber, password: 'secret' }));
    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    request.flush(tokens);

    await result;
    expect(tokenStorage.accessToken).toBe(tokens.accessToken);
    expect(tokenStorage.refreshToken).toBe(tokens.refreshToken);
  });

  it('shares concurrent current-user requests', async () => {
    const first = firstValueFrom(service.loadCurrentUser());
    const second = firstValueFrom(service.loadCurrentUser());

    const request = http.expectOne('/api/auth/me');
    expect(request.request.method).toBe('GET');
    request.flush(user);

    expect(await first).toEqual(user);
    expect(await second).toEqual(user);
    expect(service.currentUser()).toEqual(user);
  });


  it('checks permissions from the Me response', () => {
    service.currentUser.set({ ...user, permissions: ['products.view', 'orders.view'] });

    expect(service.hasPermission('products.view')).toBe(true);
    expect(service.hasPermission(['products.edit', 'orders.view'])).toBe(true);
    expect(service.hasPermission('products.delete')).toBe(false);
  });

  it('shares a single refresh request between concurrent callers', async () => {
    const { firstValueFrom } = await import('rxjs');
    tokenStorage.save(tokens);

    const first = firstValueFrom(service.refresh());
    const second = firstValueFrom(service.refresh());
    const request = http.expectOne('/api/auth/refresh');

    expect(request.request.body).toEqual({ refreshToken: tokens.refreshToken });
    request.flush({ ...tokens, accessToken: 'new-access-token', refreshToken: 'new-refresh-token' });

    await first;
    await second;
    expect(tokenStorage.accessToken).toBe('new-access-token');
    expect(tokenStorage.refreshToken).toBe('new-refresh-token');
  });

  it('stores the new tokens after changing password', async () => {
    const { firstValueFrom } = await import('rxjs');
    const result = firstValueFrom(service.changePassword({
      currentPassword: 'old-secret',
      newPassword: 'new-secret',
    }));
    const request = http.expectOne('/api/auth/change-password');
    expect(request.request.method).toBe('POST');
    request.flush(tokens);

    await result;
    expect(tokenStorage.accessToken).toBe(tokens.accessToken);
  });

  it('clears the local session after successful logout from all devices', async () => {
    const { firstValueFrom } = await import('rxjs');
    tokenStorage.save(tokens);
    service.currentUser.set(user);

    const result = firstValueFrom(service.logoutAll());
    const request = http.expectOne('/api/auth/logout-all');
    expect(request.request.method).toBe('POST');
    request.flush(null);

    await result;
    expect(tokenStorage.accessToken).toBeNull();
    expect(service.currentUser()).toBeNull();
  });
});
