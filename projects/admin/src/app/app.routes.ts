import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { DashboardPage } from './features/dashboard/dashboard-page';
import { LoginPage } from './features/auth/login-page';
import { ProductsPage } from './features/products/products-page';
import { AdminLayout } from './layout/admin-layout';
import { StorefrontEntryPage } from './features/storefront/storefront-entry-page';

export const routes: Routes = [
  { path: 'login', component: LoginPage },
  { path: 'admin', component: AdminLayout, canActivate: [authGuard], children: [
    { path: '', component: DashboardPage },
    { path: 'products', component: ProductsPage },
    { path: 'attributes', loadComponent: () => import('./features/products/attributes-page').then(m => m.AttributesPage) },
    { path: 'brands', loadComponent: () => import('./features/products/brands-page').then(m => m.BrandsPage) },
    { path: 'media', loadComponent: () => import('./shared/media-center/media-center.component').then(m => m.MediaCenterComponent), data: { mediaCenterPage: true } },
    { path: 'categories', loadComponent: () => import('./features/products/categories-page').then(m => m.CategoriesPage) },
    { path: 'products/new', loadComponent: () => import('./features/products/product-editor-page').then(m => m.ProductEditorPage) },
    { path: 'products/:id/edit', loadComponent: () => import('./features/products/product-editor-page').then(m => m.ProductEditorPage) },
    { path: 'products/:id/variants', loadComponent: () => import('./features/products/product-variants-page').then(m => m.ProductVariantsPage) },
    { path: 'products/:id', loadComponent: () => import('./features/products/product-detail-page').then(m => m.ProductDetailPage) },
    { path: 'settings', loadComponent: () => import('./features/settings/settings-page').then(m => m.SettingsPage) },
  ]},
  { path: '', component: StorefrontEntryPage },
  { path: '**', redirectTo: '' },
];
