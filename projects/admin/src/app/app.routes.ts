import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { customerGuard } from './core/auth/customer.guard';
import { guestGuard } from './core/auth/guest.guard';
import { permissionGuard } from './core/auth/permission.guard';
import { AdminLayout } from './layout/admin-layout';
import { StorefrontLayout } from './layout/storefront-layout';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'access-denied',
    loadComponent: () => import('./features/auth/access-denied-page').then((m) => m.AccessDeniedPage),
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
        canActivate: [permissionGuard],
        data: { permission: 'reports.view' },
        loadComponent: () => import('./features/reports/reports-page').then((m) => m.ReportsPage),
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/customer/account-security-page').then((m) => m.AccountSecurityPage),
      },
      {
        path: 'products',
        canActivate: [permissionGuard],
        data: { permission: ['products.view', 'discounts.manage', 'blog.write', 'seo.manage'] },
        loadComponent: () => import('./features/products/products-page').then((m) => m.ProductsPage),
      },
      {
        path: 'attributes',
        canActivate: [permissionGuard],
        data: { permission: 'products.view' },
        loadComponent: () => import('./features/products/attributes-page').then((m) => m.AttributesPage),
      },
      {
        path: 'brands',
        canActivate: [permissionGuard],
        data: { permission: ["brands.manage","products.view","seo.manage"] },
        loadComponent: () => import('./features/products/brands-page').then((m) => m.BrandsPage),
      },
      {
        path: 'files',
        canActivate: [permissionGuard],
        data: { permission: 'products.edit' },
        loadComponent: () => import('./features/media/file-manager-page').then((m) => m.FileManagerPage),
      },
      {
        path: 'media',
        canActivate: [permissionGuard],
        data: { permission: ["media.manage","products.create","products.edit","brands.manage","categories.manage","blog.write","settings.manage","seo.manage"] },
        loadComponent: () => import('./features/media/media-center-page').then((m) => m.MediaCenterPage),
      },
      {
        path: 'categories',
        canActivate: [permissionGuard],
        data: { permission: ["categories.manage","products.view","seo.manage"] },
        loadComponent: () => import('./features/products/categories-page').then((m) => m.CategoriesPage),
      },
      {
        path: 'products/new',
        canActivate: [permissionGuard],
        data: { permission: 'products.create' },
        loadComponent: () => import('./features/products/product-editor-page').then((m) => m.ProductEditorPage),
      },
      {
        path: 'products/:id/edit',
        canActivate: [permissionGuard],
        data: { permission: 'products.edit' },
        loadComponent: () => import('./features/products/product-editor-page').then((m) => m.ProductEditorPage),
      },
      {
        path: 'products/:id/variants',
        canActivate: [permissionGuard],
        data: { permission: 'products.view' },
        loadComponent: () => import('./features/products/product-variants-page').then((m) => m.ProductVariantsPage),
      },
      {
        path: 'products/:id',
        canActivate: [permissionGuard],
        data: { permission: 'products.view' },
        loadComponent: () => import('./features/products/product-detail-page').then((m) => m.ProductDetailPage),
      },
      {
        path: 'users',
        canActivate: [permissionGuard],
        data: { permission: 'users.view' },
        loadComponent: () => import('./features/users/users-page').then((m) => m.UsersPage),
      },
      {
        path: 'roles',
        canActivate: [permissionGuard],
        data: { permission: 'users.manage' },
        loadComponent: () => import('./features/users/roles-page').then((m) => m.RolesPage),
      },
      {
        path: 'orders',
        canActivate: [permissionGuard],
        data: { permission: 'orders.view' },
        loadComponent: () => import('./features/orders/orders-page').then((m) => m.OrdersPage),
      },
      {
        path: 'returns',
        canActivate: [permissionGuard],
        data: { permission: 'orders.view' },
        loadComponent: () => import('./features/orders/returns-page').then((m) => m.ReturnsPage),
      },
      {
        path: 'discounts',
        canActivate: [permissionGuard],
        data: { permission: 'discounts.view' },
        loadComponent: () => import('./features/discounts/discounts-page').then((m) => m.DiscountsPage),
      },
      {
        path: 'blog',
        canActivate: [permissionGuard],
        data: { permission: ["blog.write","blog.publish","blog.delete","blog.manage_all","seo.manage"] },
        loadComponent: () => import('./features/blog/blog-posts-page').then((m) => m.BlogPostsPage),
      },
      {
        path: 'blog/categories',
        canActivate: [permissionGuard],
        data: { permission: ["blog.write","blog.publish","blog.delete","blog.manage_all","seo.manage"] },
        loadComponent: () => import('./features/blog/blog-taxonomy-page').then((m) => m.BlogTaxonomyPage),
      },
      {
        path: 'blog/comments',
        canActivate: [permissionGuard],
        data: { permission: 'blog.comments.moderate' },
        loadComponent: () => import('./features/blog/blog-comments-page').then((m) => m.BlogCommentsPage),
      },
      {
        path: 'seo',
        canActivate: [permissionGuard],
        data: { permission: ["seo.manage","products.view","brands.manage","categories.manage","blog.write","blog.publish","blog.delete","blog.manage_all","blog.categories.manage"] },
        loadComponent: () => import('./features/seo/seo-page').then((m) => m.SeoPage),
      },
      {
        path: 'shipping',
        canActivate: [permissionGuard],
        data: { permission: 'shipping.manage' },
        loadComponent: () => import('./features/shipping/shipping-page').then((m) => m.ShippingPage),
      },
      {
        path: 'settings',
        canActivate: [permissionGuard],
        data: { permission: 'settings.manage' },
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
        path: 'products',
        loadComponent: () => import('./features/storefront/store-products-page').then((m) => m.StoreProductsPage),
      },
      {
        path: 'products/:slug',
        loadComponent: () => import('./features/storefront/store-product-detail-page').then((m) => m.StoreProductDetailPage),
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
