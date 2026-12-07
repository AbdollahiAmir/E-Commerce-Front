import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { LoginPage } from './features/auth/login-page';
import { AdminLayout } from './layout/admin-layout';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPage,
  },
  {
    path: '',
    component: AdminLayout,
    canActivate: [authGuard],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
