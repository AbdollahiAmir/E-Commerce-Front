import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../../admin/src/app/core/auth/auth.service';

@Component({
  selector: 'app-customer-account-page',
  imports: [RouterLink],
  template: `
    <section>
      <div class="rounded-3xl bg-gradient-to-l from-indigo-800 to-violet-700 p-7 text-white sm:p-9"><p class="text-sm font-semibold text-indigo-200">حساب کاربری</p><h1 class="mt-2 text-2xl font-bold">سلام {{ user()?.fullName || 'مشتری عزیز' }}</h1><p class="mt-2 text-sm text-indigo-100">سفارش‌ها، نشانی‌ها و اطلاعات حساب خود را مدیریت کنید.</p><button type="button" (click)="logout()" class="mt-5 rounded-xl border border-white/30 px-4 py-2 text-sm font-bold text-white transition hover:bg-white/10">خروج از حساب</button></div>
      <div class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <a routerLink="/account/orders" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span class="text-2xl text-indigo-600">▧</span><h2 class="mt-3 font-bold text-slate-900">سفارش‌های من</h2><p class="mt-2 text-sm leading-6 text-slate-500">مشاهده وضعیت، پرداخت و کد رهگیری سفارش‌ها.</p></a>
        <a routerLink="/account/addresses" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span class="text-2xl text-indigo-600">⌖</span><h2 class="mt-3 font-bold text-slate-900">نشانی‌ها</h2><p class="mt-2 text-sm leading-6 text-slate-500">ثبت و ویرایش نشانی‌های تحویل سفارش.</p></a>
        <a routerLink="/account/returns" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span class="text-2xl text-indigo-600">↩</span><h2 class="mt-3 font-bold text-slate-900">مرجوعی‌های من</h2><p class="mt-2 text-sm leading-6 text-slate-500">پیگیری درخواست مرجوعی و بازپرداخت.</p></a>
        <a routerLink="/account/downloads" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span class="text-2xl text-indigo-600">⇩</span><h2 class="mt-3 font-bold text-slate-900">دانلودهای من</h2><p class="mt-2 text-sm leading-6 text-slate-500">دسترسی به فایل‌های محصولات خریداری‌شده.</p></a>
      </div>
      <section class="mt-6 rounded-2xl border border-slate-200 bg-white p-5"><h2 class="font-bold text-slate-900">اطلاعات حساب</h2><dl class="mt-4 grid gap-4 sm:grid-cols-2"><div><dt class="text-xs text-slate-400">نام</dt><dd class="mt-1 text-sm font-semibold text-slate-700">{{ user()?.fullName }}</dd></div><div><dt class="text-xs text-slate-400">شماره موبایل</dt><dd class="mt-1 text-sm font-semibold text-slate-700" dir="ltr">{{ user()?.phoneNumber }}</dd></div><div><dt class="text-xs text-slate-400">عضویت از</dt><dd class="mt-1 text-sm font-semibold text-slate-700">{{ user()?.createdAt ? formatDate(user()!.createdAt) : '—' }}</dd></div></dl><a routerLink="/account/security" class="mt-5 inline-flex h-10 items-center rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white transition hover:bg-indigo-700">ویرایش اطلاعات و امنیت حساب</a></section>
    </section>
  `,
})
export class AccountPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly user = computed(() => this.auth.currentUser());
  protected logout(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
      error: () => void this.router.navigateByUrl('/login'),
    });
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date);
  }
}
