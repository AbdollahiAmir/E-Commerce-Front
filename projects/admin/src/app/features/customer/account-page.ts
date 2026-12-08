import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-customer-account-page',
  imports: [RouterLink],
  template: `
    <section>
      <div class="rounded-3xl bg-gradient-to-l from-indigo-800 to-violet-700 p-7 text-white sm:p-9"><p class="text-sm font-semibold text-indigo-200">حساب کاربری</p><h1 class="mt-2 text-2xl font-bold">سلام {{ user()?.fullName || 'مشتری عزیز' }}</h1><p class="mt-2 text-sm text-indigo-100">از این بخش می‌توانید سفارش‌ها، نشانی‌ها و درخواست‌های مرجوعی خود را مدیریت کنید.</p></div>
      <div class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <a routerLink="/account/orders" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span class="text-2xl text-indigo-600">▧</span><h2 class="mt-3 font-bold text-slate-900">سفارش‌های من</h2><p class="mt-2 text-sm leading-6 text-slate-500">مشاهده وضعیت، پرداخت و کد رهگیری سفارش‌ها.</p></a>
        <a routerLink="/account/addresses" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span class="text-2xl text-indigo-600">⌖</span><h2 class="mt-3 font-bold text-slate-900">نشانی‌ها</h2><p class="mt-2 text-sm leading-6 text-slate-500">ثبت و ویرایش نشانی‌های تحویل سفارش.</p></a>
        <a routerLink="/account/returns" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span class="text-2xl text-indigo-600">↩</span><h2 class="mt-3 font-bold text-slate-900">مرجوعی‌های من</h2><p class="mt-2 text-sm leading-6 text-slate-500">پیگیری درخواست مرجوعی و بازپرداخت.</p></a>
        <a routerLink="/cart" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span class="text-2xl text-indigo-600">▢</span><h2 class="mt-3 font-bold text-slate-900">سبد خرید</h2><p class="mt-2 text-sm leading-6 text-slate-500">بررسی اقلام و ادامه فرایند خرید.</p></a>
      </div>
      <section class="mt-6 rounded-2xl border border-slate-200 bg-white p-5"><h2 class="font-bold text-slate-900">اطلاعات حساب</h2><dl class="mt-4 grid gap-4 sm:grid-cols-2"><div><dt class="text-xs text-slate-400">نام</dt><dd class="mt-1 text-sm font-semibold text-slate-700">{{ user()?.fullName }}</dd></div><div><dt class="text-xs text-slate-400">شماره موبایل</dt><dd class="mt-1 text-sm font-semibold text-slate-700" dir="ltr">{{ user()?.phoneNumber }}</dd></div><div><dt class="text-xs text-slate-400">عضویت از</dt><dd class="mt-1 text-sm font-semibold text-slate-700">{{ user()?.createdAt ? formatDate(user()!.createdAt) : '—' }}</dd></div></dl><p class="mt-4 border-t border-slate-100 pt-4 text-xs leading-6 text-slate-400">ویرایش اطلاعات هویتی حساب از طریق API فعلی در دسترس نیست؛ این بخش فعلاً اطلاعات حساب را فقط نمایش می‌دهد.</p></section>
    </section>
  `,
})
export class AccountPage {
  private readonly auth = inject(AuthService);
  protected readonly user = computed(() => this.auth.currentUser());
  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(date);
  }
}
