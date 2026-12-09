import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { catchError, of } from 'rxjs';
import { CartApiService } from '../../../../admin/src/app/core/customer/cart-api.service';
import { CartBadgeService } from '../../../../admin/src/app/core/customer/cart-badge.service';
import { GuestCartService } from '../../../../admin/src/app/core/customer/guest-cart.service';
import { AuthService } from '../../../../admin/src/app/core/auth/auth.service';
import { ThemeToggleComponent } from '../../../../admin/src/app/core/theme/theme-toggle.component';
import { SiteSettingsApiService } from '../../../../admin/src/app/core/settings/site-settings-api.service';
import { CartDrawerComponent } from './cart-drawer.component';
import { IconComponent } from '../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-storefront-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ThemeToggleComponent, CartDrawerComponent, IconComponent],
  template: `
    <div class="min-h-screen bg-slate-50 text-slate-900" dir="rtl">
      <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a routerLink="/" class="flex min-h-10 max-w-40 shrink-0 items-center gap-2 font-bold text-slate-900" aria-label="صفحه اصلی">
            @if (logoUrl()) { <img [src]="logoUrl()" [alt]="publicSite()?.logoAlt || 'لوگوی سایت'" class="max-h-10 max-w-40 object-contain"> }
            @else { <span>فروشگاه</span> }
          </a>
          <nav class="hidden items-center gap-5 text-sm font-semibold text-slate-600 md:flex">
            <a routerLink="/" routerLinkActive="text-indigo-700" [routerLinkActiveOptions]="{ exact: true }" class="transition hover:text-indigo-700">خانه</a>
            <a routerLink="/products" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">محصولات</a>
            <a routerLink="/blog" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">مقالات</a>

          </nav>
          <div class="flex items-center gap-2">
            <app-cart-drawer />
            <app-theme-toggle />
            <button type="button" class="flex size-10 items-center justify-center border border-slate-200 text-slate-700 transition hover:bg-slate-50 md:hidden" (click)="mobileMenuOpen.update(open => !open)" [attr.aria-expanded]="mobileMenuOpen()" aria-controls="storefront-mobile-menu" [attr.aria-label]="mobileMenuOpen() ? 'بستن منو' : 'باز کردن منو'">
              <svg viewBox="0 0 24 24" class="size-5 transition-transform duration-300 ease-out" [class.rotate-90]="mobileMenuOpen()" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                <path d="M4 7h16" class="origin-center transition-all duration-300 ease-in-out" [class.translate-y-1.5]="mobileMenuOpen()" [class.rotate-45]="mobileMenuOpen()"/>
                <path d="M4 12h16" class="transition-all duration-200 ease-in-out" [class.scale-x-0]="mobileMenuOpen()" [class.opacity-0]="mobileMenuOpen()"/>
                <path d="M4 17h16" class="origin-center transition-all duration-300 ease-in-out" [class.-translate-y-1.5]="mobileMenuOpen()" [class.-rotate-45]="mobileMenuOpen()"/>
              </svg>
            </button>
            @if (isCustomer()) {
              <a routerLink="/account" aria-label="حساب کاربری" title="حساب کاربری" class="hidden size-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 sm:inline-flex"><svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg></a>
            } @else if (isStaff()) {
              <a routerLink="/admin" class="hidden rounded-xl border sm:inline-flex border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">پنل مدیریت</a>
            } @else {
              <a routerLink="/login" class="hidden rounded-xl bg-indigo-600 sm:inline-flex px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700">ورود / ثبت‌نام</a>
            }
          </div>
        </div>
        @if (mobileMenuOpen()) {
          <nav id="storefront-mobile-menu" class="absolute inset-x-0 top-full z-50 border-t border-slate-200 bg-white px-4 py-3 shadow-lg md:hidden" aria-label="ناوبری فروشگاه">
            <div class="mx-auto grid max-w-7xl gap-1 text-sm font-semibold text-slate-700">
              <a routerLink="/" (click)="closeMobileMenu()" routerLinkActive="text-indigo-700" [routerLinkActiveOptions]="{ exact: true }" class="px-3 py-3 hover:bg-slate-50">خانه</a>
              <a routerLink="/products" (click)="closeMobileMenu()" routerLinkActive="text-indigo-700" class="px-3 py-3 hover:bg-slate-50">محصولات</a>
              <a routerLink="/blog" (click)="closeMobileMenu()" routerLinkActive="text-indigo-700" class="px-3 py-3 hover:bg-slate-50">مقالات</a>
              @if (isCustomer()) { <a routerLink="/account" (click)="closeMobileMenu()" class="px-3 py-3 hover:bg-slate-50">حساب من</a> }
              @else if (isStaff()) { <a routerLink="/admin" (click)="closeMobileMenu()" class="px-3 py-3 hover:bg-slate-50">پنل مدیریت</a> }
              @else { <a routerLink="/login" (click)="closeMobileMenu()" class="px-3 py-3 hover:bg-slate-50">ورود / ثبت‌نام</a> }
            </div>
          </nav>
        }
      </header>
      <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <router-outlet />
      </main>
      <footer class="mt-16 border-t border-slate-200 bg-white">
        <div class="mx-auto grid max-w-7xl gap-9 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr] md:py-12">
          <div class="max-w-sm">
            <a routerLink="/" aria-label="صفحه اصلی" class="inline-flex min-h-10 items-center">
              @if (logoUrl()) { <img [src]="logoUrl()" [alt]="publicSite()?.logoAlt || 'لوگوی فروشگاه'" class="max-h-10 max-w-40 object-contain"> }
              @else { <span class="text-base font-extrabold text-slate-900">فروشگاه</span> }
            </a>
            <p class="mt-3 text-sm leading-7 text-slate-500">برای یک انتخاب بهتر، محصولات را بررسی و با آگاهی بیشتری خرید کنید.</p>
          </div>
          <div>
            <h2 class="text-sm font-bold text-slate-900">دسترسی سریع</h2>
            <nav class="mt-3 grid gap-3 text-sm text-slate-600">
              <a routerLink="/" class="hover:text-indigo-700">صفحه اصلی</a>
              <a routerLink="/products" class="hover:text-indigo-700">همه محصولات</a>
              <a routerLink="/blog" class="hover:text-indigo-700">مقالات</a>
            </nav>
          </div>
          <div>
            <h2 class="text-sm font-bold text-slate-900">حساب و خرید</h2>
            <nav class="mt-3 grid gap-3 text-sm text-slate-600">
              <a routerLink="/cart" class="hover:text-indigo-700">سبد خرید</a>
              @if (isCustomer()) { <a routerLink="/account" class="hover:text-indigo-700">حساب من</a> }
              @else if (isStaff()) { <a routerLink="/admin" class="hover:text-indigo-700">پنل مدیریت</a> }
              @else { <a routerLink="/login" class="hover:text-indigo-700">ورود / ثبت‌نام</a> }
            </nav>
          </div>
        </div>
        <div class="border-t border-slate-200">
          <div class="mx-auto max-w-7xl px-4 py-4 text-xs text-slate-500 sm:px-6">تمام حقوق این فروشگاه محفوظ است.</div>
        </div>
      </footer>
    </div>
  `,
})
export class StorefrontLayout {
  protected readonly mobileMenuOpen = signal(false);

  protected closeMobileMenu(): void { this.mobileMenuOpen.set(false); }
  private readonly auth = inject(AuthService);
  private readonly cartApi = inject(CartApiService);
  private readonly cartBadge = inject(CartBadgeService);
  private readonly guestCart = inject(GuestCartService);
  private readonly siteSettings = inject(SiteSettingsApiService);
  protected readonly publicSite = this.siteSettings.publicSite;
  protected logoUrl(): string | null {
    const id = this.publicSite()?.logoMediaId;
    return id ? `${this.siteSettings.mediaFileUrl(id)}?thumbnail=true` : null;
  }

  protected readonly cartCount = computed(() => this.auth.currentUser() ? this.isCustomer() ? this.cartBadge.count() : 0 : this.guestCart.quantityCount());
  protected readonly isCustomer = computed(() => {
    const roles = this.auth.currentUser()?.roles ?? [];
    return roles.length === 1 && roles[0] === 'Customer';
  });
  protected readonly isStaff = computed(() => {
    const roles = this.auth.currentUser()?.roles ?? [];
    return roles.length > 0 && !roles.every((role) => role === 'Customer');
  });

  constructor() {
    if (this.auth.isAuthenticated) {
      this.auth.loadCurrentUser().pipe(catchError(() => { this.auth.clearSession(); return of(null); })).subscribe(user => {
        if (user?.roles.length === 1 && user.roles[0] === 'Customer') {
          this.cartApi.getCart().subscribe({ next: cart => this.cartBadge.update(cart), error: () => this.cartBadge.count.set(0) });
        }
      });
    }
  }
}
