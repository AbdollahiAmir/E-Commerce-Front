import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../../../admin/src/app/core/auth/auth.interceptor';
import { storefrontRoutes } from './app.routes';

export const storefrontConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(storefrontRoutes),
    provideHttpClient(withInterceptors([authInterceptor])),
  ],
};
