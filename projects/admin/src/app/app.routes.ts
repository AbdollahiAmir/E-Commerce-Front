import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { customerGuard } from './core/auth/customer.guard';
import { guestGuard } from './core/auth/guest.guard';
import { AdminLayout } from './layout/admin-layout';
import { StorefrontLayout } from './layout/storefront-layout';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register-page').then((m) => m.RegisterPage),
  },
  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./features/dashboard/dashboard-page').then((m) => m.DashboardPage),
      },
      {
        path: 'reports',
        loadComponent: () => import('./features/reports/reports-page').then((m) => m.ReportsPage),
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/customer/account-security-page').then((m) => m.AccountSecurityPage),
      },
      {
        path: 'products',
        loadComponent: () => import('./features/products/products-page').then((m) => m.ProductsPage),
      },
      {
        path: 'attributes',
        loadComponent: () => import('./features/products/attributes-page').then((m) => m.AttributesPage),
      },
      {
        path: 'brands',
        loadComponent: () => import('./features/products/brands-page').then((m) => m.BrandsPage),
      },
      {
        path: 'media',
        loadComponent: () => import('./features/media/media-center-page').then((m) => m.MediaCenterPage),
      },
      {
        path: 'categories',
        loadComponent: () => import('./features/products/categories-page').then((m) => m.CategoriesPage),
      },
      {
        path: 'products/new',
        loadComponent: () => import('./features/products/product-editor-page').then((m) => m.ProductEditorPage),
      },
      {
        path: 'products/:id/edit',
        loadComponent: () => import('./features/products/product-editor-page').then((m) => m.ProductEditorPage),
      },
      {
        path: 'products/:id/variants',
        loadComponent: () => import('./features/products/product-variants-page').then((m) => m.ProductVariantsPage),
      },
      {
        path: 'products/:id',
        loadComponent: () => import('./features/products/product-detail-page').then((m) => m.ProductDetailPage),
      },
      {
        path: 'users',
        loadComponent: () => import('./features/users/users-page').then((m) => m.UsersPage),
      },
      {
        path: 'roles',
        loadComponent: () => import('./features/users/roles-page').then((m) => m.RolesPage),
      },
      {
        path: 'orders',
        loadComponent: () => import('./features/orders/orders-page').then((m) => m.OrdersPage),
      },
      {
        path: 'returns',
        loadComponent: () => import('./features/orders/returns-page').then((m) => m.ReturnsPage),
      },
      {
        path: 'discounts',
        loadComponent: () => import('./features/discounts/discounts-page').then((m) => m.DiscountsPage),
      },
      {
        path: 'blog',
        loadComponent: () => import('./features/blog/blog-posts-page').then((m) => m.BlogPostsPage),
      },
      {
        path: 'blog/categories',
        loadComponent: () => import('./features/blog/blog-taxonomy-page').then((m) => m.BlogTaxonomyPage),
      },
      {
        path: 'blog/comments',
        loadComponent: () => import('./features/blog/blog-comments-page').then((m) => m.BlogCommentsPage),
      },
      {
        path: 'seo',
        loadComponent: () => import('./features/seo/seo-page').then((m) => m.SeoPage),
      },
      {
        path: 'shipping',
        loadComponent: () => import('./features/shipping/shipping-page').then((m) => m.ShippingPage),
      },
      {
        path: 'settings',
        loadComponent: () => import('./features/settings/settings-page').then((m) => m.SettingsPage),
      },
    ],
  },
  {
    path: '',
    component: StorefrontLayout,
    children: [
      {
        path: '',
        loadComponent: () => import('./features/storefront/storefront-entry-page').then((m) => m.StorefrontEntryPage),
      },
      {
        path: 'blog',
        loadComponent: () => import('./features/storefront/blog-index-page').then((m) => m.BlogIndexPage),
      },
      {
        path: 'blog/:slug',
        loadComponent: () => import('./features/storefront/blog-detail-page').then((m) => m.BlogDetailPage),
      },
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
          { path: 'security', loadComponent: () => import('./features/customer/account-security-page').then((m) => m.AccountSecurityPage) },
        ],
      },
      {
        path: 'cart',
        canActivate: [customerGuard],
        loadComponent: () => import('./features/customer/cart-page').then((m) => m.CartPage),
      },
      {
        path: 'checkout',
        canActivate: [customerGuard],
        loadComponent: () => import('./features/customer/checkout-page').then((m) => m.CheckoutPage),
      },
      {
        path: 'payment/result',
        loadComponent: () => import('./features/customer/payment-result-page').then((m) => m.PaymentResultPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
