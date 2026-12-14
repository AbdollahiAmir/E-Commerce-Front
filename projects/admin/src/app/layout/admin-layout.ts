import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { ThemeToggleComponent } from '../core/theme/theme-toggle.component';
import { SiteSettingsApiService } from '../core/settings/site-settings-api.service';
import { IconComponent } from '../shared/ui/icon.component';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ThemeToggleComponent, IconComponent],
  template: `
    <div class="admin-shell min-h-screen">
      @if (isMobileMenuOpen()) {
        <button
          type="button"
          class="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          aria-label="بستن منوی کناری"
          (click)="closeMobileMenu()"
        ></button>
      }

      <aside
        class="admin-sidebar fixed inset-y-0 right-0 z-50 flex w-72 flex-col transition-transform duration-200 lg:translate-x-0"
        [class.translate-x-full]="!isMobileMenuOpen()"
      >
        <div class="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
          <div class="flex h-11 min-w-11 items-center justify-center overflow-hidden rounded-xl bg-slate-100 px-2">
            @if (logoUrl()) { <img [src]="logoUrl()" alt="لوگوی سایت" class="max-h-10 max-w-36 object-contain"> }
            @else { <span class="text-xs font-bold text-slate-500">مدیریت</span> }
          </div>
          <div><p class="text-base font-bold text-slate-900">مدیریت فروشگاه</p></div>
        </div>

        <nav class="flex-1 space-y-1 overflow-y-auto px-4 py-6" aria-label="منوی اصلی">
          <p class="mb-3 px-3 text-xs font-semibold text-slate-400">منوی اصلی</p>
          <a routerLink="/admin" routerLinkActive="bg-indigo-50 text-indigo-700" [routerLinkActiveOptions]="{ exact: true }" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50" (click)="closeMobileMenu()"><app-icon name="dashboard" size="19" /><span>داشبورد</span></a>

          <p class="mb-3 mt-8 px-3 text-xs font-semibold text-slate-400">مدیریت فروشگاه</p>
          @if (hasPermission(['orders.view', 'products.view', 'users.view', 'discounts.view']) || hasPermission(['seo.manage', 'products.view', 'brands.manage', 'categories.manage', 'blog.write', 'blog.publish', 'blog.delete', 'blog.manage_all', 'blog.categories.manage'])) {
            <details class="admin-nav-group">
              <summary><span class="flex items-center gap-3"><app-icon name="chart" size="19" /><span>گزارش‌ها</span></span><span class="admin-nav-group__indicator text-slate-400" aria-hidden="true"></span></summary>
              <div class="admin-nav-group__items">
                @if (hasPermission(['orders.view', 'products.view', 'users.view', 'discounts.view'])) { <a routerLink="/admin/reports" routerLinkActive="active" (click)="closeMobileMenu()">نمای کلی گزارش‌ها</a> }
          @if (hasPermission(['seo.manage', 'products.view', 'brands.manage', 'categories.manage', 'blog.write', 'blog.publish', 'blog.delete', 'blog.manage_all', 'blog.categories.manage'])) { <a routerLink="/admin/reports/views" routerLinkActive="active" (click)="closeMobileMenu()">آمار بازدید صفحات</a> }
              </div>
            </details>
          }
          @if (hasPermission(['pages.view', 'pages.manage']) || hasPermission(['contact.view', 'contact.manage'])) {
            <p class="mb-3 mt-8 px-3 text-xs font-semibold text-slate-400">محتوا</p>
            @if (hasPermission(['pages.view', 'pages.manage'])) { <a routerLink="/admin/pages" routerLinkActive="bg-indigo-50 text-indigo-700" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50" (click)="closeMobileMenu()"><app-icon name="file" size="19" /><span>مدیریت صفحات</span></a> }
            @if (hasPermission(['contact.view', 'contact.manage'])) { <a routerLink="/admin/contact-messages" routerLinkActive="bg-indigo-50 text-indigo-700" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50" (click)="closeMobileMenu()"><app-icon name="message" size="19" /><span>پیام‌های تماس</span></a> }
          }

          @if (hasPermission(['products.view', 'discounts.manage', 'blog.write', 'seo.manage']) || hasPermission('products.view') || hasPermission(['categories.manage', 'products.view', 'seo.manage']) || hasPermission(['brands.manage', 'products.view', 'seo.manage'])) {
            <details class="admin-nav-group">
              <summary><span class="flex items-center gap-3"><app-icon name="boxes" size="19" /><span>مدیریت محصولات</span></span><span class="admin-nav-group__indicator text-slate-400" aria-hidden="true"></span></summary>
              <div class="admin-nav-group__items">
                @if (hasPermission(['products.view', 'discounts.manage', 'blog.write', 'seo.manage'])) { <a routerLink="/admin/products" routerLinkActive="active" (click)="closeMobileMenu()">محصولات</a> }
                @if (hasPermission('products.view')) { <a routerLink="/admin/attributes" routerLinkActive="active" (click)="closeMobileMenu()">ویژگی‌های محصولات</a> }
                @if (hasPermission(['categories.manage', 'products.view', 'seo.manage'])) { <a routerLink="/admin/categories" routerLinkActive="active" (click)="closeMobileMenu()">دسته‌بندی‌ها</a> }
                @if (hasPermission(['brands.manage', 'products.view', 'seo.manage'])) { <a routerLink="/admin/brands" routerLinkActive="active" (click)="closeMobileMenu()">برندها</a> }
              </div>
            </details>
          }
          @if (hasPermission(['media.manage', 'files.manage', 'products.create', 'products.edit', 'brands.manage', 'categories.manage', 'blog.write', 'settings.manage', 'seo.manage'])) {
            <a routerLink="/admin/media" routerLinkActive="bg-indigo-50 text-indigo-700" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50" (click)="closeMobileMenu()"><app-icon name="image" size="19" /><span>مدیا سنتر</span></a>
          }
          @if (hasPermission('orders.view')) {
            <details class="admin-nav-group">
              <summary><span class="flex items-center gap-3"><app-icon name="shopping-bag" size="19" /><span>سفارشات</span></span><span class="admin-nav-group__indicator text-slate-400" aria-hidden="true"></span></summary>
              <div class="admin-nav-group__items">
                <a routerLink="/admin/orders" routerLinkActive="active" (click)="closeMobileMenu()">همه سفارشات</a>
                <a routerLink="/admin/returns" routerLinkActive="active" (click)="closeMobileMenu()">مرجوعی‌ها</a>
              </div>
            </details>
          }
          @if (hasPermission('discounts.view')) {
            <a routerLink="/admin/discounts" routerLinkActive="bg-indigo-50 text-indigo-700" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50" (click)="closeMobileMenu()"><app-icon name="tag" size="19" /><span>کدهای تخفیف</span></a>
          }
          @if (hasPermission(['blog.write', 'blog.publish', 'blog.delete', 'blog.manage_all', 'seo.manage', 'blog.categories.manage']) || hasPermission('blog.comments.moderate')) {
            <details class="admin-nav-group">
              <summary><span class="flex items-center gap-3"><app-icon name="newspaper" size="19" /><span>بلاگ</span></span><span class="admin-nav-group__indicator text-slate-400" aria-hidden="true"></span></summary>
              <div class="admin-nav-group__items">
                @if (hasPermission(['blog.write', 'blog.publish', 'blog.delete', 'blog.manage_all', 'seo.manage'])) {
                  <a routerLink="/admin/blog" routerLinkActive="active" (click)="closeMobileMenu()">مقالات</a>
                }
                @if (hasPermission(['blog.categories.manage', 'blog.write', 'blog.publish', 'blog.delete', 'blog.manage_all', 'seo.manage'])) {
                  <a routerLink="/admin/blog/categories" routerLinkActive="active" (click)="closeMobileMenu()">دسته‌بندی و تگ‌ها</a>
                }
                @if (hasPermission('blog.comments.moderate')) { <a routerLink="/admin/blog/comments" routerLinkActive="active" (click)="closeMobileMenu()">دیدگاه‌ها</a> }
              </div>
            </details>
          }
          @if (hasPermission(['seo.manage', 'products.view', 'brands.manage', 'categories.manage', 'blog.write', 'blog.publish', 'blog.delete', 'blog.manage_all', 'blog.categories.manage'])) {
            <a routerLink="/admin/seo" routerLinkActive="bg-indigo-50 text-indigo-700" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50" (click)="closeMobileMenu()"><app-icon name="search" size="19" /><span>مدیریت SEO</span></a>
          }
          @if (hasPermission('shipping.manage')) {
            <a routerLink="/admin/shipping" routerLinkActive="bg-indigo-50 text-indigo-700" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50" (click)="closeMobileMenu()"><app-icon name="truck" size="19" /><span>تنظیمات ارسال</span></a>
          }
          @if (hasPermission('users.view') || hasPermission('users.manage')) {
            <details class="admin-nav-group">
              <summary><span class="flex items-center gap-3"><app-icon name="users" size="19" /><span>کاربران و دسترسی‌ها</span></span><span class="admin-nav-group__indicator text-slate-400" aria-hidden="true"></span></summary>
              <div class="admin-nav-group__items">
                @if (hasPermission('users.view')) { <a routerLink="/admin/users" routerLinkActive="active" (click)="closeMobileMenu()">کاربران</a> }
                @if (hasPermission('users.manage')) { <a routerLink="/admin/roles" routerLinkActive="active" (click)="closeMobileMenu()">نقش‌ها و مجوزها</a> }
              </div>
            </details>
          }
          @if (hasPermission('security.view')) {
            <a routerLink="/admin/security" routerLinkActive="bg-indigo-50 text-indigo-700" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50" (click)="closeMobileMenu()"><app-icon name="shield-check" size="19" /><span>امنیت و سوابق</span></a>
          }
          @if (hasPermission('settings.manage')) {
            <a routerLink="/admin/settings" routerLinkActive="bg-indigo-50 text-indigo-700" class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50" (click)="closeMobileMenu()"><app-icon name="settings" size="19" /><span>تنظیمات سایت</span></a>
          }
        </nav>

        <div class="border-t border-slate-100 p-4">
          <div class="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div class="flex size-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">{{ currentUser()?.fullName?.charAt(0) ?? 'م' }}</div>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold text-slate-800">{{ currentUser()?.fullName ?? 'کاربر پنل' }}</p>
              <p class="mt-1 truncate text-xs text-slate-400">{{ userRoleLabel }}</p>
              <a routerLink="/admin/profile" class="mt-1 inline-flex text-xs font-semibold text-indigo-600 hover:text-indigo-700">حساب من</a>
            </div>
            <button type="button" class="admin-logout" (click)="logout()">خروج</button>
          </div>
        </div>
      </aside>

      <div class="min-h-screen lg:pr-72">
        <header class="admin-topbar sticky top-0 z-30 flex h-20 items-center justify-between px-4 backdrop-blur sm:px-8">
          <div class="flex items-center gap-3">
            <button type="button" class="flex size-10 items-center justify-center rounded-xl border border-slate-200 text-xl text-slate-600 lg:hidden" aria-label="باز کردن منو" [attr.aria-expanded]="isMobileMenuOpen()" (click)="toggleMobileMenu()"><app-icon name="menu" size="21" /></button>
            <div><p class="text-sm font-bold text-slate-900 sm:text-base">پنل مدیریت</p><p class="mt-1 hidden text-xs text-slate-400 sm:block">نمای کلی وضعیت فروشگاه شما</p></div>
          </div>
          <div class="flex items-center gap-2 sm:gap-4">
            <span class="hidden text-sm text-slate-500 sm:inline">{{ currentUser()?.fullName ?? 'خوش آمدید!' }}</span>
            <a routerLink="/" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">مشاهده فروشگاه</a>
            <app-theme-toggle />
            <div class="flex size-10 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">{{ currentUser()?.fullName?.charAt(0) ?? 'م' }}</div>
          </div>
        </header>
        <main class="mx-auto w-full max-w-7xl p-4 sm:p-8"><router-outlet /></main>
      </div>
    </div>
  `,
  styles: [`
    .admin-shell { background: var(--color-background); color: var(--color-text); }
    .admin-sidebar { border-inline-start: 1px solid var(--color-card-border); background: var(--color-card-background); color: var(--color-text); box-shadow: 4px 0 26px var(--color-shadow); }
    .admin-topbar { border-bottom: 1px solid var(--color-card-border); background: color-mix(in srgb, var(--color-header-background) 94%, transparent); color: var(--color-header-text); }
    .admin-logout { border:0; border-radius:0; background:transparent; padding:.5rem .65rem; color:var(--color-danger,var(--color-primary)); font-size:.75rem; font-weight:700; transition:background .2s; cursor:pointer; }
    .admin-logout:hover { background:color-mix(in srgb, var(--color-danger,var(--color-primary)) 8%, transparent); }
    .admin-nav-group { border-radius: .8rem; }
    .admin-nav-group > summary { display:flex; align-items:center; justify-content:space-between; gap:.75rem; padding:.75rem .75rem; border-radius:.75rem; color:var(--color-text); font-size:.875rem; font-weight:650; cursor:pointer; list-style:none; transition:background .18s ease,color .18s ease; }
    .admin-nav-group > summary::-webkit-details-marker { display:none; }
    .admin-nav-group > summary:hover { background:var(--color-surface-hover,var(--color-surface-alt)); }
    .admin-nav-group__indicator::before { content:'+'; display:inline-block; min-width:1rem; text-align:center; font-size:1.15rem; font-weight:500; line-height:1; }
    .admin-nav-group[open] > summary .admin-nav-group__indicator::before { content:'−'; }
    .admin-nav-group__items { margin:.2rem 0 .5rem; padding-inline-start:.65rem; border-inline-start:1px solid var(--color-card-border); margin-inline-start:.9rem; display:grid; gap:.2rem; }
    .admin-nav-group__items a { display:flex; align-items:center; gap:.65rem; border-radius:.65rem; padding:.62rem .7rem; color:var(--color-text-muted); font-size:.8rem; font-weight:600; transition:background .18s ease,color .18s ease; }
    .admin-nav-group__items a:hover { background:var(--color-surface-hover,var(--color-surface-alt)); color:var(--color-text); }
    .admin-nav-group__items a.active { background:var(--color-selected-background,var(--color-surface-alt)); color:var(--color-primary); }
    @media (prefers-reduced-motion: reduce) { .admin-nav-group > summary, .admin-nav-group__items a { transition:none; } }
  `],
})
export class AdminLayout {
  private readonly auth = inject(AuthService);
  private readonly siteSettings = inject(SiteSettingsApiService);
  protected readonly publicSite = this.siteSettings.publicSite;
  private readonly router = inject(Router);

  protected readonly currentUser = this.auth.currentUser;
  protected readonly isMobileMenuOpen = signal(false);

  constructor() {
    this.siteSettings.getPublicSite().subscribe({ error: () => undefined });
  }

  protected logoUrl(): string | null {
    const id = this.publicSite()?.logoMediaId;
    return id ? `${this.siteSettings.mediaFileUrl(id)}?thumbnail=true` : null;
  }

  protected get userRoleLabel(): string {
    return this.isAdmin() ? 'مدیر سیستم' : 'کاربر مدیریتی';
  }

  protected isAdmin(): boolean {
    return this.currentUser()?.isAdmin ?? false;
  }

  protected hasPermission(required: string | readonly string[]): boolean {
    return this.auth.hasPermission(required);
  }


  protected toggleMobileMenu(): void { this.isMobileMenuOpen.update((isOpen) => !isOpen); }
  protected closeMobileMenu(): void { this.isMobileMenuOpen.set(false); }

  protected logout(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
      error: () => void this.router.navigateByUrl('/login'),
    });
  }
}
