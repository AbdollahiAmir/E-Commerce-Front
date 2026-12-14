import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { catchError, of } from 'rxjs';
import { CartApiService } from '../../../../admin/src/app/core/customer/cart-api.service';
import { CartBadgeService } from '../../../../admin/src/app/core/customer/cart-badge.service';
import { GuestCartService } from '../../../../admin/src/app/core/customer/guest-cart.service';
import { AuthService } from '../../../../admin/src/app/core/auth/auth.service';
import { ThemeToggleComponent } from '../../../../admin/src/app/core/theme/theme-toggle.component';
import { SiteSettingsApiService } from '../../../../admin/src/app/core/settings/site-settings-api.service';
import { PagesApiService } from '../../../../admin/src/app/core/pages/pages-api.service';
import { PageMenuItem } from '../../../../admin/src/app/core/pages/pages.models';
import { CartDrawerComponent } from './cart-drawer.component';
import { IconComponent } from '../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-storefront-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ThemeToggleComponent, CartDrawerComponent, IconComponent],
  template: `
    <div class="storefront-shell min-h-screen w-full min-w-0 max-w-full" dir="rtl">
      <header class="storefront-header sticky top-0 z-40 border-b shadow-sm backdrop-blur">
        <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a routerLink="/" class="flex min-h-10 max-w-40 shrink-0 items-center gap-2 font-bold text-slate-900" aria-label="صفحه اصلی">
            @if (logoUrl()) { <img [src]="logoUrl()" [alt]="publicSite()?.logoAlt || publicSite()?.profile?.shortName || publicSite()?.profile?.name || 'لوگوی سایت'" class="max-h-10 max-w-40 object-contain"> }
            @else { <span>{{ publicSite()?.profile?.shortName || publicSite()?.profile?.name || 'فروشگاه' }}</span> }
          </a>
          <nav class="hidden min-w-0 flex-1 flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-semibold text-slate-600 md:flex">
            <a routerLink="/" routerLinkActive="text-indigo-700" [routerLinkActiveOptions]="{ exact: true }" class="transition hover:text-indigo-700">خانه</a>
            <a routerLink="/products" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">محصولات</a>
            <a routerLink="/blog" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">مقالات</a>
            @for (item of headerPages(); track item.slug) { <a [routerLink]="'/' + item.slug" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">{{ item.title }}</a> }
          </nav>
          <div class="flex items-center gap-2">
            @if (showCart()) { <app-cart-drawer /> }
            <app-theme-toggle />
            <button type="button" class="flex size-10 items-center justify-center border border-slate-200 text-slate-700 transition hover:bg-slate-50 md:hidden" (click)="mobileMenuOpen.update(open => !open)" [attr.aria-expanded]="mobileMenuOpen()" aria-controls="storefront-mobile-menu" [attr.aria-label]="mobileMenuOpen() ? 'بستن منو' : 'باز کردن منو'">
              <app-icon [name]="mobileMenuOpen() ? 'close' : 'menu'" size="21" />
            </button>
            @if (isCustomer()) {
              <a routerLink="/account" aria-label="حساب کاربری" title="حساب کاربری" class="hidden size-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 sm:inline-flex"><app-icon name="user" size="20" /></a>
            } @else if (isStaff()) {
              <a routerLink="/admin" class="hidden rounded-xl border sm:inline-flex border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">پنل مدیریت</a>
            } @else {
              <a routerLink="/login" class="hidden rounded-xl bg-indigo-600 sm:inline-flex px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700">ورود / ثبت‌نام</a>
            }
          </div>
        </div>
        @if (mobileMenuOpen()) {
          <nav id="storefront-mobile-menu" class="storefront-header absolute inset-x-0 top-full z-50 border-t px-4 py-3 shadow-lg md:hidden" aria-label="ناوبری فروشگاه">
            <div class="mx-auto grid max-w-7xl gap-1 text-sm font-semibold text-slate-700">
              <a routerLink="/" (click)="closeMobileMenu()" routerLinkActive="text-indigo-700" [routerLinkActiveOptions]="{ exact: true }" class="px-3 py-3 hover:bg-slate-50">خانه</a>
              <a routerLink="/products" (click)="closeMobileMenu()" routerLinkActive="text-indigo-700" class="px-3 py-3 hover:bg-slate-50">محصولات</a>
              <a routerLink="/blog" (click)="closeMobileMenu()" routerLinkActive="text-indigo-700" class="px-3 py-3 hover:bg-slate-50">مقالات</a>
              @for (item of headerPages(); track item.slug) { <a [routerLink]="'/' + item.slug" (click)="closeMobileMenu()" routerLinkActive="text-indigo-700" class="px-3 py-3 hover:bg-slate-50">{{ item.title }}</a> }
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
      <footer class="storefront-footer mt-16 border-t">
        <div class="mx-auto grid max-w-7xl gap-9 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1.2fr] md:py-12">
          <div class="max-w-sm">
            <a routerLink="/" aria-label="صفحه اصلی" class="inline-flex min-h-10 items-center">
              @if (logoUrl()) { <img [src]="logoUrl()" [alt]="publicSite()?.logoAlt || publicSite()?.profile?.shortName || publicSite()?.profile?.name || 'لوگوی فروشگاه'" class="max-h-10 max-w-40 object-contain"> }
              @else { <span class="text-base font-extrabold text-slate-900">{{ publicSite()?.profile?.shortName || publicSite()?.profile?.name || 'فروشگاه' }}</span> }
            </a>
            <p class="mt-3 text-sm leading-7 text-slate-500">{{ publicSite()?.profile?.shortDescription || publicSite()?.profile?.tagline || 'برای یک انتخاب بهتر، محصولات را بررسی و با آگاهی بیشتری خرید کنید.' }}</p>
          </div>
          <div>
            <h2 class="text-sm font-bold text-slate-900">دسترسی سریع</h2>
            <nav class="mt-3 grid gap-3 text-sm text-slate-600">
              <a routerLink="/" class="hover:text-indigo-700">صفحه اصلی</a>
              <a routerLink="/products" class="hover:text-indigo-700">همه محصولات</a>
              <a routerLink="/blog" class="hover:text-indigo-700">مقالات</a>
              @for (item of footerPages(); track item.slug) { <a [routerLink]="'/' + item.slug" class="hover:text-indigo-700">{{ item.title }}</a> }
            </nav>
          </div>
          <div>
            <h2 class="text-sm font-bold text-slate-900">حساب و خرید</h2>
            <nav class="mt-3 grid gap-3 text-sm text-slate-600">
              @if (showCart()) { <a routerLink="/cart" class="hover:text-indigo-700">سبد خرید</a> }
              @if (isCustomer()) { <a routerLink="/account" class="hover:text-indigo-700">حساب من</a> }
              @else if (isStaff()) { <a routerLink="/admin" class="hover:text-indigo-700">پنل مدیریت</a> }
              @else { <a routerLink="/login" class="hover:text-indigo-700">ورود / ثبت‌نام</a> }
            </nav>
          </div>
          <div>
            <h2 class="text-sm font-bold text-slate-900">ارتباط با ما</h2>
            @if (publicSite()?.profile; as profile) {
              <div class="mt-3 grid gap-3 text-sm text-slate-600">
                @if (profile.phone) { <a [href]="'tel:' + profile.phone" class="w-fit hover:text-indigo-700" dir="ltr">{{ profile.phone }}</a> }
                @if (profile.email) { <a [href]="'mailto:' + profile.email" class="w-fit hover:text-indigo-700" dir="ltr">{{ profile.email }}</a> }
                @if (profile.address) { <p class="leading-7">{{ profile.address }}</p> }
                @if (profile.responseHours) { <p class="text-xs leading-6 text-slate-500">ساعات پاسخ‌گویی: {{ profile.responseHours }}</p> }
                @if (profile.socialLinks.length) {
                  <nav class="flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-100 pt-3" aria-label="شبکه‌های اجتماعی">
                    @for (link of profile.socialLinks; track link.platform) {
                      <a [href]="link.url" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold hover:text-indigo-700">{{ socialPlatformLabel(link.platform) }}</a>
                    }
                  </nav>
                }
              </div>
            } @else {
              <p class="mt-3 text-sm text-slate-500">اطلاعات تماس ثبت نشده است.</p>
            }
          </div>
        </div>
        @if (publicSite()?.enamad; as enamad) {
          <div class="border-t border-slate-200">
            <div class="mx-auto flex max-w-7xl flex-col items-center gap-3 px-4 py-6 sm:px-6">
              <span class="text-xs font-semibold text-slate-500">نماد اعتماد الکترونیکی</span>
              <a [href]="enamad.linkUrl" target="_blank" rel="noopener" referrerpolicy="origin" aria-label="مشاهده شناسنامه و اعتبار نماد اعتماد الکترونیکی">
                <img [src]="enamad.imageUrl" alt="نماد اعتماد الکترونیکی" referrerpolicy="origin" loading="lazy" decoding="async" class="h-auto w-24 object-contain">
              </a>
            </div>
          </div>
        }
        <div class="border-t border-slate-200">
          <div class="mx-auto max-w-7xl px-4 py-4 text-xs text-slate-500 sm:px-6">تمام حقوق این فروشگاه محفوظ است.</div>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    :host { display: block; width: 100%; min-width: 0; max-width: 100%; }
    :host > .storefront-shell { box-sizing: border-box; width: 100%; min-width: 0; max-width: 100%; background: var(--color-background, #f8fafc); color: var(--color-text, #0f172a); }
    .storefront-header { background: var(--color-header-background, #fff); border-color: var(--color-border, #e2e8f0); color: var(--color-header-text, var(--color-text, #0f172a)); }
    .storefront-header nav { color: var(--color-header-text, var(--color-text-muted, #475569)); }
    .storefront-header a:hover { color: var(--color-link-hover, #1d4ed8); }
    .storefront-footer { background: var(--color-footer-background, #111827); border-color: var(--color-border, #e2e8f0); color: var(--color-footer-text, #d1d5db); }
    .storefront-footer h2, .storefront-footer p, .storefront-footer nav, .storefront-footer > div > div > p { color: var(--color-footer-text, #d1d5db); }
    .storefront-footer a:hover { color: var(--color-link-hover, #8ab4ff); }
    .storefront-footer .border-t { border-color: var(--color-border, #2e3440); }
  `],
})
export class StorefrontLayout {
  protected readonly mobileMenuOpen = signal(false);

  protected closeMobileMenu(): void { this.mobileMenuOpen.set(false); }
  private readonly auth = inject(AuthService);
  private readonly cartApi = inject(CartApiService);
  private readonly cartBadge = inject(CartBadgeService);
  private readonly guestCart = inject(GuestCartService);
  private readonly siteSettings = inject(SiteSettingsApiService);
  private readonly pagesApi = inject(PagesApiService);
  protected readonly publicSite = this.siteSettings.publicSite;
  protected readonly pageMenu = signal<PageMenuItem[]>([]);
  protected readonly headerPages = computed(() => this.pageMenu().filter(item => item.showInHeader).sort((a, b) => a.menuOrder - b.menuOrder));
  protected readonly footerPages = computed(() => this.pageMenu().filter(item => item.showInFooter).sort((a, b) => a.menuOrder - b.menuOrder));
  protected socialPlatformLabel(platform: string): string {
    const labels: Record<string, string> = {
      instagram: 'اینستاگرام',
      telegram: 'تلگرام',
      whatsapp: 'واتس‌اپ',
      eitaa: 'ایتا',
      bale: 'بله',
      rubika: 'روبیکا',
      aparat: 'آپارات',
      linkedin: 'لینکدین',
      x: 'ایکس',
      youtube: 'یوتیوب',
    };
    return labels[platform] ?? platform;
  }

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
  protected readonly showCart = computed(() => !this.auth.isAuthenticated || this.isCustomer());

  constructor() {
    this.siteSettings.getPublicSite().subscribe({ error: () => undefined });
    this.pagesApi.getMenu().pipe(catchError(() => of([] as PageMenuItem[]))).subscribe(items => this.pageMenu.set(items));
    if (this.auth.isAuthenticated) {
      this.auth.loadCurrentUser().pipe(catchError(() => { this.auth.clearSession(); return of(null); })).subscribe(user => {
        if (user?.roles.length === 1 && user.roles[0] === 'Customer') {
          this.cartApi.getCart().subscribe({ next: cart => this.cartBadge.update(cart), error: () => this.cartBadge.count.set(0) });
        }
      });
    }
  }
}
