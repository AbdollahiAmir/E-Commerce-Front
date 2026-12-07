import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen bg-slate-50 text-slate-800">
      @if (isMobileMenuOpen()) {
        <button
          type="button"
          class="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          aria-label="بستن منوی کناری"
          (click)="closeMobileMenu()"
        ></button>
      }

      <aside
        class="fixed inset-y-0 right-0 z-50 flex w-72 flex-col border-l border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0"
        [class.translate-x-full]="!isMobileMenuOpen()"
      >
        <div class="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
          <div class="flex size-11 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white">
            ن
          </div>
          <div>
            <p class="text-base font-bold text-slate-900">فروشگاه شما</p>
            <p class="mt-1 text-xs text-slate-400">مدیریت فروشگاه</p>
          </div>
        </div>

        <nav class="flex-1 space-y-1 overflow-y-auto px-4 py-6" aria-label="منوی اصلی">
          <p class="mb-3 px-3 text-xs font-semibold text-slate-400">منوی اصلی</p>
          <a
            routerLink="/"
            routerLinkActive="bg-indigo-50 text-indigo-700"
            [routerLinkActiveOptions]="{ exact: true }"
            class="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            (click)="closeMobileMenu()"
          >
            <span class="text-lg">▦</span>
            <span>داشبورد</span>
          </a>

          <p class="mb-3 mt-8 px-3 text-xs font-semibold text-slate-400">مدیریت فروشگاه</p>
          @for (item of futureNavigation; track item.label) {
            <div class="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400" aria-disabled="true">
              <span class="text-lg">{{ item.icon }}</span>
              <span>{{ item.label }}</span>
              <span class="ms-auto rounded-md bg-slate-100 px-2 py-0.5 text-[10px]">به‌زودی</span>
            </div>
          }
        </nav>

        <div class="border-t border-slate-100 p-4">
          <div class="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div class="flex size-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
              {{ currentUser()?.fullName?.charAt(0) ?? 'م' }}
            </div>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-semibold text-slate-800">{{ currentUser()?.fullName ?? 'کاربر پنل' }}</p>
              <p class="mt-1 truncate text-xs text-slate-400">{{ currentUser()?.roles?.join('، ') ?? 'حساب کاربری' }}</p>
            </div>
            <button
              type="button"
              class="rounded-lg px-2 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
              (click)="logout()"
            >
              خروج
            </button>
          </div>
        </div>
      </aside>

      <div class="min-h-screen lg:pr-72">
        <header class="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <div class="flex items-center gap-3">
            <button
              type="button"
              class="flex size-10 items-center justify-center rounded-xl border border-slate-200 text-xl text-slate-600 lg:hidden"
              aria-label="باز کردن منو"
              [attr.aria-expanded]="isMobileMenuOpen()"
              (click)="toggleMobileMenu()"
            >
              ☰
            </button>
            <div>
              <p class="text-sm font-bold text-slate-900 sm:text-base">داشبورد</p>
              <p class="mt-1 hidden text-xs text-slate-400 sm:block">نمای کلی وضعیت فروشگاه شما</p>
            </div>
          </div>

          <div class="flex items-center gap-2 sm:gap-4">
            <span class="hidden text-sm text-slate-500 sm:inline">{{ currentUser()?.fullName ?? 'خوش آمدید!' }}</span>
            <button type="button" class="relative flex size-10 items-center justify-center rounded-xl border border-slate-200 text-lg text-slate-600" aria-label="اعلان‌ها">
              ♧
              <span class="absolute right-2 top-2 size-2 rounded-full bg-rose-500"></span>
            </button>
            <div class="flex size-10 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">{{ currentUser()?.fullName?.charAt(0) ?? 'م' }}</div>
          </div>
        </header>

        <main class="mx-auto w-full max-w-7xl p-4 sm:p-8">
          <section class="mb-8 flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-l from-indigo-700 to-indigo-500 p-6 text-white shadow-sm sm:flex-row sm:items-center sm:p-8">
            <div>
              <p class="text-sm text-indigo-100">نمای کلی امروز</p>
              <h1 class="mt-3 text-2xl font-bold sm:text-3xl">سلام، به پنل مدیریت خوش آمدید 👋</h1>
              <p class="mt-3 text-sm leading-7 text-indigo-100">از اینجا می‌توانید فروشگاه و سفارش‌های خود را مدیریت کنید.</p>
            </div>
            <div class="hidden text-6xl opacity-20 sm:block" aria-hidden="true">▦</div>
          </section>

          <section aria-labelledby="overview-title">
            <div class="mb-4 flex items-center justify-between">
              <h2 id="overview-title" class="text-base font-bold text-slate-900">گزارش کلی فروشگاه</h2>
              <span class="text-xs text-slate-400">در انتظار اتصال گزارش‌های API</span>
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              @for (stat of stats; track stat.label) {
                <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div class="flex items-center justify-between">
                    <span class="text-sm text-slate-500">{{ stat.label }}</span>
                    <span class="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-lg text-indigo-600">{{ stat.icon }}</span>
                  </div>
                  <p class="mt-5 text-2xl font-bold text-slate-900">{{ stat.value }}</p>
                  <p class="mt-2 text-xs text-slate-400">{{ stat.note }}</p>
                </article>
              }
            </div>
          </section>

          <section class="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-5">
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">
              <div class="mb-5 flex items-center justify-between">
                <h2 class="font-bold text-slate-900">آخرین فعالیت‌ها</h2>
                <span class="text-xs text-slate-400">وضعیت فعلی</span>
              </div>
              <div class="space-y-5">
                @for (activity of activities; track activity.title) {
                  <div class="flex items-start gap-3">
                    <span class="mt-1 size-2 shrink-0 rounded-full bg-indigo-500"></span>
                    <div>
                      <p class="text-sm font-medium text-slate-700">{{ activity.title }}</p>
                      <p class="mt-1 text-xs text-slate-400">{{ activity.time }}</p>
                    </div>
                  </div>
                }
              </div>
            </article>

            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
              <h2 class="font-bold text-slate-900">شروع سریع</h2>
              <p class="mt-2 text-sm leading-6 text-slate-500">بخش‌های مدیریتی را به‌مرور به این پنل اضافه می‌کنیم.</p>
              <div class="mt-5 rounded-xl bg-slate-50 p-4">
                <p class="text-sm font-semibold text-slate-700">قدم بعدی</p>
                <p class="mt-2 text-sm leading-6 text-slate-500">ساخت منظم بخش محصولات و اتصال آن به API فروشگاه.</p>
              </div>
            </article>
          </section>
        </main>
      </div>
    </div>
  `,
})
export class AdminLayout {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly currentUser = this.auth.currentUser;
  protected readonly isMobileMenuOpen = signal(false);

  protected readonly futureNavigation = [
    { label: 'محصولات', icon: '▣' },
    { label: 'دسته‌بندی‌ها', icon: '▤' },
    { label: 'برندها', icon: '◇' },
    { label: 'سفارش‌ها', icon: '▧' },
    { label: 'مشتریان', icon: '♙' },
    { label: 'تنظیمات', icon: '⚙' },
  ];

  protected readonly stats = [
    { label: 'فروش امروز', value: '—', note: 'endpoint گزارش فروش هنوز موجود نیست', icon: 'ت' },
    { label: 'سفارش‌های جدید', value: '—', note: 'endpoint گزارش سفارش‌ها هنوز موجود نیست', icon: '▧' },
    { label: 'تعداد محصولات', value: '—', note: 'پس از اتصال گزارش محصولات نمایش داده می‌شود', icon: '▣' },
    { label: 'مشتریان', value: '—', note: 'endpoint گزارش مشتریان هنوز موجود نیست', icon: '♙' },
  ];

  protected readonly activities = [
    { title: 'ورود و دریافت اطلاعات حساب از API انجام می‌شود.', time: 'اتصال احراز هویت فعال است' },
    { title: 'فهرست محصولات از API قابل دریافت است.', time: 'در مرحله پیاده‌سازی بعدی' },
    { title: 'برای آمار فروش و فعالیت‌ها هنوز endpoint اختصاصی لازم است.', time: 'نیازمند توسعه بک‌اند' },
  ];

  protected toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((isOpen) => !isOpen);
  }

  protected closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  protected logout(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
      error: () => void this.router.navigateByUrl('/login'),
    });
  }
}
