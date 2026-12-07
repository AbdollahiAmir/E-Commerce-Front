import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { DashboardPage } from './features/dashboard/dashboard-page';
import { LoginPage } from './features/auth/login-page';
import { AccessDeniedPage } from './features/auth/access-denied-page';
import { ProductsPage } from './features/products/products-page';
import { AdminLayout } from './layout/admin-layout';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPage,
  },
  {
    path: 'access-denied',
    component: AccessDeniedPage,
  },
  {
    path: '',
    component: AdminLayout,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        component: DashboardPage,
      },
      {
        path: 'products',
        component: ProductsPage,
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
