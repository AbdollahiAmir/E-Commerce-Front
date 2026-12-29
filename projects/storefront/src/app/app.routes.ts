import { Routes } from '@angular/router';
import { customerGuard } from '../../../admin/src/app/core/auth/customer.guard';
import { guestGuard } from '../../../admin/src/app/core/auth/guest.guard';
import { adminAreaRoutes } from '../../../admin/src/app/app.routes';
import { StorefrontLayout } from './layout/storefront-layout';

export const storefrontRoutes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('../../../admin/src/app/features/auth/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('../../../admin/src/app/features/auth/register-page').then((m) => m.RegisterPage),
  },
  {
    path: 'access-denied',
    loadComponent: () => import('../../../admin/src/app/features/auth/access-denied-page').then((m) => m.AccessDeniedPage),
  },

  // Admin routes are evaluated before the empty-path storefront shell.
  ...adminAreaRoutes,

  {
    path: '',
    component: StorefrontLayout,
    children: [
      { path: '', data: { systemKey: 'home' }, loadComponent: () => import('./features/storefront/public-page.component').then((m) => m.PublicPageComponent) },
      { path: 'products', pathMatch: 'full', data: { systemKey: 'products' }, loadComponent: () => import('./features/storefront/public-page.component').then((m) => m.PublicPageComponent) },
      { path: 'products/:slug', loadComponent: () => import('./features/storefront/store-product-detail-page').then((m) => m.StoreProductDetailPage) },
      { path: 'brands/:slug', data: { collectionType: 'brand' }, loadComponent: () => import('./features/storefront/store-collection-page').then((m) => m.StoreCollectionPage) },
      { path: 'categories/:slug', data: { collectionType: 'category' }, loadComponent: () => import('./features/storefront/store-collection-page').then((m) => m.StoreCollectionPage) },
      { path: 'blog', pathMatch: 'full', data: { systemKey: 'blog' }, loadComponent: () => import('./features/storefront/public-page.component').then((m) => m.PublicPageComponent) },
      { path: 'blog/:slug', loadComponent: () => import('./features/storefront/blog-detail-page').then((m) => m.BlogDetailPage) },
      {
        path: 'account',
        canActivate: [customerGuard],
        children: [
          { path: '', loadComponent: () => import('./features/customer/account-page').then((m) => m.AccountPage) },
          { path: 'addresses', loadComponent: () => import('./features/customer/addresses-page').then((m) => m.AddressesPage) },
          { path: 'orders', loadComponent: () => import('./features/customer/customer-orders-page').then((m) => m.CustomerOrdersPage) },
          { path: 'downloads', loadComponent: () => import('./features/customer/customer-downloads-page').then((m) => m.CustomerDownloadsPage) },
          { path: 'orders/:id', loadComponent: () => import('./features/customer/customer-order-detail-page').then((m) => m.CustomerOrderDetailPage) },
          { path: 'returns', loadComponent: () => import('./features/customer/customer-returns-page').then((m) => m.CustomerReturnsPage) },
          { path: 'security', loadComponent: () => import('../../../admin/src/app/features/customer/account-security-page').then((m) => m.AccountSecurityPage) },
        ],
      },
      { path: 'cart', loadComponent: () => import('./features/customer/cart-page').then((m) => m.CartPage) },
      { path: 'checkout', canActivate: [customerGuard], loadComponent: () => import('./features/customer/checkout-page').then((m) => m.CheckoutPage) },
      { path: 'payment/result', loadComponent: () => import('./features/customer/payment-result-page').then((m) => m.PaymentResultPage) },
      
      { path: ':slug', loadComponent: () => import('./features/storefront/public-page.component').then((m) => m.PublicPageComponent) },
    ],
  },
  { path: '**', redirectTo: '' },
];
