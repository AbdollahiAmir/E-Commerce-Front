import { Routes } from '@angular/router';
import { customerGuard } from '../../../admin/src/app/core/auth/customer.guard';
import { guestGuard } from '../../../admin/src/app/core/auth/guest.guard';
import { StorefrontLayout } from '../../../admin/src/app/layout/storefront-layout';

const adminSource = '../../../admin/src/app/features';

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
  {
    path: '',
    component: StorefrontLayout,
    children: [
      { path: '', loadComponent: () => import('../../../admin/src/app/features/storefront/storefront-entry-page').then((m) => m.StorefrontEntryPage) },
      { path: 'products', loadComponent: () => import('../../../admin/src/app/features/storefront/store-products-page').then((m) => m.StoreProductsPage) },
      { path: 'products/:slug', loadComponent: () => import('../../../admin/src/app/features/storefront/store-product-detail-page').then((m) => m.StoreProductDetailPage) },
      { path: 'blog', loadComponent: () => import('../../../admin/src/app/features/storefront/blog-index-page').then((m) => m.BlogIndexPage) },
      { path: 'blog/:slug', loadComponent: () => import('../../../admin/src/app/features/storefront/blog-detail-page').then((m) => m.BlogDetailPage) },
      {
        path: 'account',
        canActivate: [customerGuard],
        children: [
          { path: '', loadComponent: () => import('../../../admin/src/app/features/customer/account-page').then((m) => m.AccountPage) },
          { path: 'addresses', loadComponent: () => import('../../../admin/src/app/features/customer/addresses-page').then((m) => m.AddressesPage) },
          { path: 'orders', loadComponent: () => import('../../../admin/src/app/features/customer/customer-orders-page').then((m) => m.CustomerOrdersPage) },
          { path: 'downloads', loadComponent: () => import('../../../admin/src/app/features/customer/customer-downloads-page').then((m) => m.CustomerDownloadsPage) },
          { path: 'orders/:id', loadComponent: () => import('../../../admin/src/app/features/customer/customer-order-detail-page').then((m) => m.CustomerOrderDetailPage) },
          { path: 'returns', loadComponent: () => import('../../../admin/src/app/features/customer/customer-returns-page').then((m) => m.CustomerReturnsPage) },
          { path: 'security', loadComponent: () => import('../../../admin/src/app/features/customer/account-security-page').then((m) => m.AccountSecurityPage) },
        ],
      },
      { path: 'cart', canActivate: [customerGuard], loadComponent: () => import('../../../admin/src/app/features/customer/cart-page').then((m) => m.CartPage) },
      { path: 'checkout', canActivate: [customerGuard], loadComponent: () => import('../../../admin/src/app/features/customer/checkout-page').then((m) => m.CheckoutPage) },
      { path: 'payment/result', loadComponent: () => import('../../../admin/src/app/features/customer/payment-result-page').then((m) => m.PaymentResultPage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
