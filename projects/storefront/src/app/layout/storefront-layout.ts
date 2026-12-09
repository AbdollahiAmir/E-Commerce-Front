import { DOCUMENT } from '@angular/common';
import { Component, OnDestroy, OnInit, Renderer2, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { catchError, of } from 'rxjs';
import { AuthService } from '../../../../admin/src/app/core/auth/auth.service';
import { ThemeToggleComponent } from '../../../../admin/src/app/core/theme/theme-toggle.component';
import { SiteSettingsApiService } from '../../../../admin/src/app/core/settings/site-settings-api.service';

@Component({
  selector: 'app-storefront-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ThemeToggleComponent],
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
            <a routerLink="/blog" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">مجله</a>
            @if (isCustomer()) {
              <a routerLink="/cart" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">سبد خرید</a>
              <a routerLink="/account/orders" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">سفارش‌های من</a>
              <a routerLink="/account/downloads" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">دانلودهای من</a>
              <a routerLink="/account/addresses" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">نشانی‌ها</a>
              <a routerLink="/account/returns" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">مرجوعی‌ها</a>
            }
          </nav>
          <div class="flex items-center gap-2">
            <app-theme-toggle />
            @if (isCustomer()) {
              <a routerLink="/account" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">حساب من</a>
            } @else if (isStaff()) {
              <a routerLink="/admin" class="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">پنل مدیریت</a>
            } @else {
              <a routerLink="/login" class="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700">ورود / ثبت‌نام</a>
            }
          </div>
        </div>
        <nav class="flex gap-5 overflow-x-auto border-t border-slate-100 px-4 py-2 text-xs font-semibold text-slate-600 md:hidden" aria-label="ناوبری فروشگاه"><a routerLink="/" class="shrink-0">خانه</a><a routerLink="/products" class="shrink-0">محصولات</a><a routerLink="/blog" class="shrink-0">مجله</a>@if (isCustomer()) { <a routerLink="/cart" class="shrink-0">سبد خرید</a><a routerLink="/account" class="shrink-0">حساب من</a> }</nav>
      </header>
      <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <router-outlet />
      </main>
      <footer class="mt-12 border-t border-slate-200 bg-white"><div class="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">@if (logoUrl()) { <img [src]="logoUrl()" [alt]="publicSite()?.logoAlt || 'لوگوی سایت'" class="max-h-9 max-w-36 object-contain"> } @else { <span>فروشگاه</span> }<a routerLink="/blog" class="font-semibold text-indigo-600">مجله و مطالب آموزشی</a></div></footer>
    </div>
  `,
})
export class StorefrontLayout implements OnInit, OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly renderer = inject(Renderer2);
  private themeStylesheet: HTMLLinkElement | null = null;
  private readonly auth = inject(AuthService);
  private readonly siteSettings = inject(SiteSettingsApiService);
  protected readonly publicSite = this.siteSettings.publicSite;
  protected logoUrl(): string | null {
    const id = this.publicSite()?.logoMediaId;
    return id ? `${this.siteSettings.mediaFileUrl(id)}?thumbnail=true` : null;
  }

  protected readonly isCustomer = computed(() => {
    const roles = this.auth.currentUser()?.roles ?? [];
    return roles.length === 1 && roles[0] === 'Customer';
  });
  protected readonly isStaff = computed(() => {
    const roles = this.auth.currentUser()?.roles ?? [];
    return roles.length > 0 && !roles.every((role) => role === 'Customer');
  });

  ngOnInit(): void {
    this.themeStylesheet = this.renderer.createElement('link') as HTMLLinkElement;
    this.renderer.setAttribute(this.themeStylesheet, 'rel', 'stylesheet');
    this.renderer.setAttribute(this.themeStylesheet, 'href', '/api/site/theme.css');
    this.renderer.appendChild(this.document.head, this.themeStylesheet);
  }

  ngOnDestroy(): void {
    if (this.themeStylesheet) this.renderer.removeChild(this.document.head, this.themeStylesheet);
  }

  constructor() {
    if (this.auth.isAuthenticated && !this.auth.currentUser()) {
      this.auth.loadCurrentUser().pipe(catchError(() => { this.auth.clearSession(); return of(null); })).subscribe();
    }
  }
}
