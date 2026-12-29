import { Component, computed, HostListener, inject, signal } from '@angular/core';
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
        <div class="storefront-header__inner mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a routerLink="/" class="storefront-brand flex min-h-10 max-w-40 shrink-0 items-center gap-2 font-bold text-slate-900" aria-label="صفحه اصلی">
            @if (logoUrl()) { <img [src]="logoUrl()" [alt]="publicSite()?.logoAlt || publicSite()?.profile?.shortName || publicSite()?.profile?.name || 'لوگوی سایت'" class="max-h-10 max-w-40 object-contain"> }
            @else { <span>{{ publicSite()?.profile?.shortName || publicSite()?.profile?.name || 'فروشگاه' }}</span> }
          </a>
          <nav class="storefront-primary-nav hidden min-w-0 flex-1 flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-semibold text-slate-600 md:flex">
            <a routerLink="/" routerLinkActive="text-indigo-700" [routerLinkActiveOptions]="{ exact: true }" class="transition hover:text-indigo-700">خانه</a>
            <a routerLink="/products" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">محصولات</a>
            <a routerLink="/blog" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">مقالات</a>
            @for (item of headerPages(); track item.slug) { <a [routerLink]="'/' + item.slug" routerLinkActive="text-indigo-700" class="transition hover:text-indigo-700">{{ item.title }}</a> }
          </nav>
          <div class="storefront-header__actions flex items-center gap-2">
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
          <nav id="storefront-mobile-menu" class="storefront-mobile-panel absolute inset-x-0 top-full z-50 border-t px-4 py-3 shadow-lg md:hidden" aria-label="ناوبری فروشگاه">
            <div class="storefront-mobile-panel__links mx-auto grid max-w-7xl gap-1 text-sm font-semibold text-slate-700">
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
      <main class="storefront-main mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <router-outlet />
      </main>
      @if (showBackToTop()) {
        <button type="button" class="storefront-back-to-top is-visible" (click)="scrollToTop()" aria-label="بازگشت به ابتدای صفحه" title="بازگشت به بالا">
          <app-icon name="arrow-up" size="20" />
        </button>
      }
      <footer class="storefront-footer mt-16 border-t">
        <div class="storefront-footer__accent" aria-hidden="true"></div>
        <div class="storefront-footer__grid mx-auto grid max-w-7xl gap-9 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1.2fr] md:py-12">
          <div class="storefront-footer__brand max-w-sm">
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
        <div class="storefront-footer__bottom border-t border-slate-200">
          <div class="mx-auto max-w-7xl px-4 py-4 text-xs text-slate-500 sm:px-6">تمام حقوق این فروشگاه محفوظ است.</div>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    :host { display: block; width: 100%; min-width: 0; max-width: 100%; }
    :host > .storefront-shell { box-sizing: border-box; width: 100%; min-width: 0; max-width: 100%; background: var(--color-background); color: var(--color-text); }
    .storefront-header { background: var(--color-header-background); border-color: var(--color-border); color: var(--color-header-text); }
    .storefront-header nav { color: var(--color-header-text); }
    .storefront-header a:hover { color: var(--color-link-hover); }
    .storefront-footer { background: var(--color-footer-background); border-color: var(--color-border); color: var(--color-footer-text); }
    .storefront-footer h2, .storefront-footer p, .storefront-footer nav, .storefront-footer > div > div > p { color: var(--color-footer-text); }
    .storefront-footer a:hover { color: var(--color-link-hover); }
    .storefront-footer .border-t { border-color: var(--color-border); }
    .storefront-header { isolation:isolate; border-bottom-width:1px; box-shadow:0 5px 22px color-mix(in srgb,var(--color-shadow) 12%,transparent); }
    .storefront-header__inner { min-height:76px; }
    .storefront-brand { color:var(--color-header-text); letter-spacing:-.025em; transition:opacity .2s ease; }
    .storefront-brand:hover { opacity:.78; }
    .storefront-brand img { max-height:42px; }
    .storefront-primary-nav { gap:.25rem; }
    .storefront-primary-nav a { position:relative; display:inline-flex; min-height:42px; align-items:center; padding:.55rem .85rem; border-radius:5px; color:var(--color-header-text); transition:color .2s ease,background-color .2s ease; }
    .storefront-primary-nav a:hover,.storefront-primary-nav a.router-link-active { background:color-mix(in srgb,var(--color-primary) 9%,var(--color-header-background)); color:var(--color-primary); }
    .storefront-primary-nav a.router-link-active::after { position:absolute; inset-inline:.85rem; bottom:3px; height:2px; background:var(--color-primary); content:""; }
    .storefront-header__actions { flex-shrink:0; }
    .storefront-header__actions > a,.storefront-header__actions > button { min-width:42px; min-height:42px; border-color:var(--color-border); border-radius:5px; color:var(--color-header-text); transition:background-color .2s ease,border-color .2s ease,color .2s ease,transform .2s ease; }
    .storefront-header__actions > a:hover,.storefront-header__actions > button:hover { border-color:var(--color-primary); background:var(--color-surface-alt); color:var(--color-primary); }
    .storefront-header__actions > a[routerLink="/login"],.storefront-header__actions > a[routerLink="/admin"] { border:1px solid var(--color-primary); background:var(--color-primary); color:var(--color-on-primary); }
    .storefront-header__actions > a[routerLink="/login"]:hover,.storefront-header__actions > a[routerLink="/admin"]:hover { background:var(--color-primary-hover); color:var(--color-on-primary); }
    .storefront-mobile-panel { border-color:var(--color-border); background:var(--color-header-background); box-shadow:0 18px 32px color-mix(in srgb,var(--color-shadow) 22%,transparent); }
    .storefront-mobile-panel__links a { min-height:46px; display:flex; align-items:center; border-radius:4px; color:var(--color-header-text); transition:background-color .18s ease,color .18s ease,padding .18s ease; }
    .storefront-mobile-panel__links a:hover,.storefront-mobile-panel__links a.router-link-active { padding-inline-start:1rem; background:color-mix(in srgb,var(--color-primary) 9%,var(--color-header-background)); color:var(--color-primary); }
    .storefront-footer { position:relative; margin-top:clamp(4rem,7vw,6.5rem); border-color:var(--color-border); }
    .storefront-footer__accent { width:100%; height:3px; background:linear-gradient(90deg,transparent,var(--color-primary),transparent); opacity:.7; }
    .storefront-footer__grid { padding-top:clamp(2.5rem,5vw,4rem); padding-bottom:clamp(2.5rem,5vw,4rem); }
    .storefront-footer__brand > a { margin-bottom:.35rem; }
    .storefront-footer h2 { position:relative; width:fit-content; margin-bottom:.9rem; padding-bottom:.65rem; color:var(--color-footer-text); font-size:.88rem; font-weight:850; }
    .storefront-footer h2::after { position:absolute; right:0; bottom:0; width:26px; height:2px; background:var(--color-primary); content:""; }
    .storefront-footer nav a,.storefront-footer > div a { width:fit-content; color:color-mix(in srgb,var(--color-footer-text) 78%,transparent); transition:color .18s ease,transform .18s ease; }
    .storefront-footer nav a:hover,.storefront-footer > div a:hover { color:var(--color-primary); transform:translateX(-2px); }
    .storefront-footer__bottom { border-color:var(--color-border); }
    .storefront-back-to-top {
      position:fixed;
      z-index:60;
      inset-inline-end:max(1.25rem,env(safe-area-inset-right));
      bottom:max(1.25rem,env(safe-area-inset-bottom));
      display:grid;
      width:46px;
      height:46px;
      place-items:center;
      border:1px solid color-mix(in srgb,var(--color-primary) 28%,var(--color-border));
      border-radius:50%;
      background:var(--color-primary);
      color:var(--color-on-primary);
      box-shadow:0 7px 22px color-mix(in srgb,var(--color-shadow) 24%,transparent);
      opacity:0;
      transform:translateY(10px);
      pointer-events:none;
      transition:opacity .2s ease,transform .2s ease,background-color .2s ease;
    }
    .storefront-back-to-top.is-visible { opacity:1; transform:translateY(0); pointer-events:auto; }
    .storefront-back-to-top:hover { background:var(--color-primary-hover); }
    .storefront-back-to-top:focus-visible { outline:3px solid var(--color-focus-ring); outline-offset:3px; }
    @media (max-width:767px) {
      .storefront-back-to-top { inset-inline-end:max(1rem,env(safe-area-inset-right)); bottom:max(1rem,env(safe-area-inset-bottom)); width:44px; height:44px; }
    }
    @media (max-width:767px) {
      .storefront-header__inner { min-height:66px; gap:.55rem; padding-block:.65rem; }
      .storefront-header__actions { gap:.35rem; }
      .storefront-brand { max-width:112px; font-size:.88rem; }
      .storefront-brand img { max-width:112px; max-height:36px; }
      .storefront-mobile-panel { max-height:calc(100dvh - 66px); overflow-y:auto; overscroll-behavior:contain; }
      .storefront-footer__grid { gap:2rem; }
      .storefront-footer__brand { max-width:none; }
    }
    @media (prefers-reduced-motion:reduce) {
      .storefront-brand,.storefront-primary-nav a,.storefront-header__actions > a,.storefront-header__actions > button,.storefront-mobile-panel__links a,.storefront-footer a,.storefront-back-to-top { transition:none !important; }
    }

    .storefront-main { min-height:42vh; }
    :host ::ng-deep .storefront-main > :not(router-outlet) { display:block; min-width:0; animation:storefront-page-enter .42s cubic-bezier(.2,.7,.25,1) both; }
    :host ::ng-deep .storefront-main h1,
    :host ::ng-deep .storefront-main h2,
    :host ::ng-deep .storefront-main h3 { color:var(--color-heading); letter-spacing:-.025em; }
    :host ::ng-deep .storefront-main .text-slate-900,
    :host ::ng-deep .storefront-main .text-slate-800 { color:var(--color-heading)!important; }
    :host ::ng-deep .storefront-main .text-slate-700,
    :host ::ng-deep .storefront-main .text-slate-600 { color:var(--color-text)!important; }
    :host ::ng-deep .storefront-main .text-slate-500,
    :host ::ng-deep .storefront-main .text-slate-400 { color:var(--color-text-muted)!important; }
    :host ::ng-deep .storefront-main .text-indigo-600,
    :host ::ng-deep .storefront-main .text-indigo-700 { color:var(--color-primary)!important; }
    :host ::ng-deep .storefront-main .bg-indigo-600 { background-color:var(--color-primary)!important; color:var(--color-on-primary)!important; }
    :host ::ng-deep .storefront-main .bg-indigo-50 { background-color:color-mix(in srgb,var(--color-primary) 8%,var(--color-card-background))!important; }
    :host ::ng-deep .storefront-main .text-indigo-800 { color:var(--color-primary)!important; }
    :host ::ng-deep .storefront-main .border-indigo-100,
    :host ::ng-deep .storefront-main .border-indigo-200 { border-color:color-mix(in srgb,var(--color-primary) 28%,var(--color-border))!important; }
    :host ::ng-deep .storefront-main .accent-indigo-600 { accent-color:var(--color-primary)!important; }
    :host ::ng-deep .storefront-main .bg-indigo-700,
    :host ::ng-deep .storefront-main .hover\\:bg-indigo-700:hover { background-color:var(--color-primary-hover)!important; }
    :host ::ng-deep .storefront-main .hover\\:bg-indigo-50:hover { background-color:color-mix(in srgb,var(--color-primary) 8%,var(--color-card-background))!important; }
    :host ::ng-deep .storefront-main .hover\\:border-indigo-200:hover,
    :host ::ng-deep .storefront-main .hover\\:border-indigo-300:hover { border-color:var(--color-primary)!important; }
    :host ::ng-deep .storefront-main .hover\\:text-indigo-700:hover { color:var(--color-primary)!important; }
    :host ::ng-deep .storefront-main .focus\\:border-indigo-500:focus { border-color:var(--color-primary)!important; }
    :host ::ng-deep .storefront-main .focus-visible\\:outline-indigo-600:focus-visible { outline-color:var(--color-focus-ring)!important; }
    :host ::ng-deep .storefront-main .bg-slate-950\\/50,
    :host ::ng-deep .storefront-shell .bg-slate-950\\/50 { background-color:color-mix(in srgb,var(--color-overlay) 50%,transparent)!important; }
    :host ::ng-deep .storefront-main .bg-amber-700 { background-color:var(--color-primary)!important; color:var(--color-on-primary)!important; }
    :host ::ng-deep .storefront-main .border-indigo-300,
    :host ::ng-deep .storefront-main .border-indigo-400,
    :host ::ng-deep .storefront-main .border-indigo-500 { border-color:var(--color-primary)!important; }
    :host ::ng-deep .storefront-main .border-slate-400 { border-color:var(--color-border-strong)!important; }
    :host ::ng-deep .storefront-main .ring-indigo-600 { --tw-ring-color:var(--color-focus-ring)!important; }
    :host ::ng-deep .storefront-main .outline-indigo-600 { outline-color:var(--color-focus-ring)!important; }
    :host ::ng-deep .storefront-main .bg-slate-200 { background-color:var(--color-disabled-background)!important; }
    :host ::ng-deep .storefront-main .bg-slate-950\\/40 { background-color:color-mix(in srgb,var(--color-overlay) 40%,transparent)!important; }
    :host ::ng-deep .storefront-main .bg-violet-50,
    :host ::ng-deep .storefront-main .bg-sky-50 { background-color:var(--color-info-background)!important; }
    :host ::ng-deep .storefront-main .text-violet-800,
    :host ::ng-deep .storefront-main .text-violet-900,
    :host ::ng-deep .storefront-main .text-violet-700,
    :host ::ng-deep .storefront-main .text-sky-700 { color:var(--color-info)!important; }
    :host ::ng-deep .storefront-main .border-violet-100 { border-color:var(--color-info)!important; }
    :host ::ng-deep .storefront-main .bg-slate-100 { background-color:var(--color-surface-alt)!important; }
    :host ::ng-deep .storefront-main .text-slate-300 { color:var(--color-text-muted)!important; }
    :host ::ng-deep .storefront-main .text-white { color:var(--color-on-primary)!important; }
    :host ::ng-deep .storefront-shell .bg-slate-950\\/40 { background-color:color-mix(in srgb,var(--color-overlay) 40%,transparent)!important; }
    :host ::ng-deep .storefront-main .hover\\:bg-indigo-700:hover { background-color:var(--color-primary-hover)!important; }
    :host ::ng-deep .storefront-main .border-slate-100,
    :host ::ng-deep .storefront-main .border-slate-200 { border-color:var(--color-border)!important; }
    :host ::ng-deep .storefront-main .bg-slate-50,
    :host ::ng-deep .storefront-main .hover\\:bg-slate-50:hover { background-color:var(--color-surface)!important; }
    :host ::ng-deep .storefront-main .bg-white { background-color:var(--color-card-background)!important; }
    :host ::ng-deep .storefront-main .bg-rose-50 { background-color:var(--color-error-background)!important; }
    :host ::ng-deep .storefront-main .text-rose-600,
    :host ::ng-deep .storefront-main .text-rose-700 { color:var(--color-error)!important; }
    :host ::ng-deep .storefront-main .border-rose-200 { border-color:var(--color-error-border)!important; }
    :host ::ng-deep .storefront-main .bg-emerald-50 { background-color:var(--color-success-background)!important; }
    :host ::ng-deep .storefront-main .text-emerald-700 { color:var(--color-success)!important; }
    :host ::ng-deep .storefront-main .border-emerald-200 { border-color:var(--color-success-border)!important; }
    :host ::ng-deep .storefront-main .bg-amber-50 { background-color:var(--color-warning-background)!important; }
    :host ::ng-deep .storefront-main .text-amber-700,
    :host ::ng-deep .storefront-main .text-amber-800 { color:var(--color-warning)!important; }
    :host ::ng-deep .storefront-main .border-amber-200 { border-color:var(--color-warning)!important; }
    :host ::ng-deep .storefront-main input:not([type=checkbox]):not([type=radio]):not([type=range]),
    :host ::ng-deep .storefront-main select,
    :host ::ng-deep .storefront-main textarea { border-color:var(--color-input-border); background-color:var(--color-input-background); color:var(--color-input-text); transition:border-color .18s ease,box-shadow .18s ease; }
    :host ::ng-deep .storefront-main input::placeholder,
    :host ::ng-deep .storefront-main textarea::placeholder { color:var(--color-input-placeholder); }
    :host ::ng-deep .storefront-main input:focus-visible,
    :host ::ng-deep .storefront-main select:focus-visible,
    :host ::ng-deep .storefront-main textarea:focus-visible { border-color:var(--color-primary); outline:2px solid var(--color-focus-ring); outline-offset:1px; }
    :host ::ng-deep .storefront-main button,
    :host ::ng-deep .storefront-main a { -webkit-tap-highlight-color:transparent; }
    :host ::ng-deep .storefront-main button:not(:disabled) { transition:background-color .18s ease,border-color .18s ease,color .18s ease,transform .18s ease,box-shadow .18s ease; }
    :host ::ng-deep .storefront-main button:not(:disabled):active { transform:translateY(1px); }
    :host ::ng-deep .storefront-main article,
    :host ::ng-deep .storefront-main aside { border-color:var(--color-border); }
    :host ::ng-deep .storefront-main article:has(a) { transition:border-color .2s ease,box-shadow .2s ease,transform .2s ease; }
    :host ::ng-deep .storefront-main article:has(a):hover { border-color:var(--color-primary); box-shadow:0 10px 24px color-mix(in srgb,var(--color-shadow) 12%,transparent); transform:translateY(-2px); }
    :host ::ng-deep .storefront-main article:has(a) img { transition:transform .28s ease; }
    :host ::ng-deep .storefront-main article:has(a):hover img { transform:scale(1.025); }
    :host ::ng-deep .storefront-main .account-page > div:first-child,
    :host ::ng-deep .storefront-main .cart-page__heading { border-color:var(--color-border); }
    :host ::ng-deep .storefront-main app-store-collection-page header { border-color:var(--color-border); border-radius:0; background:var(--color-surface); }
    :host ::ng-deep .storefront-main app-store-collection-page header img { border-color:var(--color-border); border-radius:0; background:var(--color-card-background); }
    :host ::ng-deep .storefront-main app-store-collection-page nav a { border-color:var(--color-border); border-radius:2px; background:var(--color-card-background); color:var(--color-text); transition:border-color .18s ease,color .18s ease,background-color .18s ease; }
    :host ::ng-deep .storefront-main app-store-collection-page nav a:hover { border-color:var(--color-primary); color:var(--color-primary); background:var(--color-surface); }
    @keyframes storefront-page-enter { from { opacity:0; transform:translateY(9px); } to { opacity:1; transform:translateY(0); } }

    :host ::ng-deep .storefront-main > app-store-collection-page header { padding:clamp(1.25rem,3vw,2rem); }
    :host ::ng-deep .storefront-main > app-store-collection-page form,
    :host ::ng-deep .storefront-main > app-store-collection-page details,
    :host ::ng-deep .storefront-main > app-store-collection-page > section > div.mt-6 { border-radius:2px; }
    :host ::ng-deep .storefront-main > app-store-collection-page details { border-color:var(--color-border); background:var(--color-card-background); }
    :host ::ng-deep .storefront-main > app-store-collection-page details summary { color:var(--color-heading); }
    :host ::ng-deep .storefront-main > app-store-collection-page a.overflow-hidden { border-radius:2px; border-color:var(--color-border); background:var(--color-card-background); transition:transform .2s ease,border-color .2s ease,box-shadow .2s ease; }
    :host ::ng-deep .storefront-main > app-store-collection-page a.overflow-hidden:hover { transform:translateY(-3px); border-color:var(--color-primary); box-shadow:0 10px 24px color-mix(in srgb,var(--color-shadow) 12%,transparent); }
    :host ::ng-deep .storefront-main > app-store-collection-page a.overflow-hidden img { transition:transform .28s ease; }
    :host ::ng-deep .storefront-main > app-store-collection-page a.overflow-hidden:hover img { transform:scale(1.035); }
    :host ::ng-deep .storefront-main > app-blog-detail-page > article > img { border-radius:2px; background:var(--color-surface); }
    :host ::ng-deep .storefront-main > app-blog-detail-page > article > header h1 { font-size:clamp(1.7rem,3.8vw,2.7rem); line-height:1.55; }
    :host ::ng-deep .storefront-main > app-blog-detail-page .blog-content { color:var(--color-text); line-height:2.15; }
    :host ::ng-deep .storefront-main > app-blog-detail-page .blog-content h2,
    :host ::ng-deep .storefront-main > app-blog-detail-page .blog-content h3 { margin:2rem 0 .8rem; font-weight:800; }
    :host ::ng-deep .storefront-main > app-blog-detail-page .blog-content img { max-width:100%; height:auto; }
    :host ::ng-deep .storefront-main > app-blog-detail-page .rounded-xl,
    :host ::ng-deep .storefront-main > app-blog-detail-page .rounded-2xl { border-radius:2px!important; }
    :host ::ng-deep .storefront-main > app-customer-checkout-page > section > div:first-child { margin-bottom:1.5rem; padding:.5rem .25rem 1.2rem; border-bottom:1px solid var(--color-border); }
    :host ::ng-deep .storefront-main > app-customer-checkout-page > section > div:first-child > p:first-child { color:var(--color-primary); font-size:.7rem; font-weight:750; }
    :host ::ng-deep .storefront-main > app-customer-checkout-page > section > div:first-child h1 { margin-top:.25rem; font-size:clamp(1.4rem,2.5vw,1.8rem); font-weight:800; }
    :host ::ng-deep .storefront-main > app-customer-checkout-page section.rounded-2xl,
    :host ::ng-deep .storefront-main > app-customer-checkout-page aside { border-radius:2px; border-color:var(--color-border); box-shadow:none; }
    :host ::ng-deep .storefront-main > app-customer-checkout-page label.rounded-xl { border-radius:2px; transition:border-color .18s ease,background-color .18s ease; }
    :host ::ng-deep .storefront-main > app-customer-checkout-page label.rounded-xl:hover { border-color:var(--color-primary); }
    :host ::ng-deep .storefront-main > app-customer-checkout-page aside { position:sticky; top:6rem; }
    :host ::ng-deep .storefront-main > app-payment-result-page article { border-radius:2px; border-color:var(--color-border); background:var(--color-card-background); box-shadow:none; }
    :host ::ng-deep .storefront-main > app-payment-result-page article a { border-radius:2px; transition:transform .18s ease,border-color .18s ease,background-color .18s ease; }
    :host ::ng-deep .storefront-main > app-public-page .public-page-content { max-width:72rem; margin-inline:auto; color:var(--color-text); }
    :host ::ng-deep .storefront-main > app-public-page .public-page-content h1 { margin:0 0 2rem; padding-bottom:1rem; border-bottom:1px solid var(--color-border); font-size:clamp(1.5rem,3vw,2.1rem); font-weight:850; line-height:1.6; }
    :host ::ng-deep .storefront-main > app-public-page .public-page-content article { color:var(--color-text); line-height:2.1; }
    :host ::ng-deep .storefront-main > app-public-page .public-page-content article h2,
    :host ::ng-deep .storefront-main > app-public-page .public-page-content article h3 { margin:1.8rem 0 .7rem; font-weight:800; }
    @media(max-width:1023px) {
      :host ::ng-deep .storefront-main > app-customer-checkout-page aside { position:static; }
    }
    @media(max-width:640px) {
      .storefront-main { padding-top:1.15rem; padding-bottom:1.5rem; }
      :host ::ng-deep .storefront-main article:has(a):hover { transform:none; box-shadow:none; }
    }
    @media(prefers-reduced-motion:reduce) {
      :host ::ng-deep .storefront-main > :not(router-outlet) { animation:none!important; }
      :host ::ng-deep .storefront-main article,
      :host ::ng-deep .storefront-main article img,
      :host ::ng-deep .storefront-main button { transition:none!important; }
      :host ::ng-deep .storefront-main article:has(a):hover { transform:none; box-shadow:none; }
    }

  `],
})
export class StorefrontLayout {
  protected readonly mobileMenuOpen = signal(false);
  protected readonly showBackToTop = signal(false);

  @HostListener('window:scroll')
  protected onWindowScroll(): void {
    this.showBackToTop.set(window.scrollY > 400);
  }

  protected scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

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
