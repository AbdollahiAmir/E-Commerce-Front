import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

type PaymentResult = 'paid' | 'failed' | 'pending' | 'refund_required' | 'unknown';

import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-payment-result-page',
  imports: [IconComponent, RouterLink],
  template: `
    <section class="mx-auto flex min-h-[55vh] max-w-2xl items-center justify-center">
      <article class="w-full rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-9">
        @if (result() === 'paid') {
          <div class="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><app-icon name="check" size="30" /></div>
          <h1 class="mt-5 text-2xl font-bold text-slate-900">پرداخت با موفقیت انجام شد</h1>
          <p class="mt-3 text-sm leading-7 text-slate-500">درگاه پرداخت، نتیجه موفق را به فروشگاه اعلام کرده است. برای مشاهده وضعیت نهایی سفارش، جزئیات آن را بررسی کنید.</p>
        } @else if (result() === 'failed') {
          <div class="mx-auto flex size-16 items-center justify-center rounded-full bg-rose-50 text-3xl text-rose-700">!</div>
          <h1 class="mt-5 text-2xl font-bold text-slate-900">پرداخت ناموفق بود</h1>
          <p class="mt-3 text-sm leading-7 text-slate-500">پرداخت تأیید نشده است. می‌توانید وضعیت سفارش را بررسی کرده و در صورت امکان دوباره اقدام کنید.</p>
        } @else if (result() === 'pending') {
          <div class="mx-auto flex size-16 items-center justify-center rounded-full bg-amber-50 text-3xl text-amber-700">…</div>
          <h1 class="mt-5 text-2xl font-bold text-slate-900">نتیجه پرداخت هنوز قطعی نیست</h1>
          <p class="mt-3 text-sm leading-7 text-slate-500">درگاه نتوانسته نتیجه نهایی را تأیید کند. از پرداخت مجدد خودداری کنید تا وضعیت سفارش را بررسی کنید.</p>
        } @else if (result() === 'refund_required') {
          <div class="mx-auto flex size-16 items-center justify-center rounded-full bg-amber-50 text-3xl text-amber-700">!</div>
          <h1 class="mt-5 text-2xl font-bold text-slate-900">پرداخت نیازمند بررسی است</h1>
          <p class="mt-3 text-sm leading-7 text-slate-500">پرداخت دریافت شده، اما سفارش در وضعیت عادی پرداخت قرار نگرفته است و نیاز به پیگیری بازگشت وجه دارد.</p>
        } @else {
          <div class="mx-auto flex size-16 items-center justify-center rounded-full bg-slate-100 text-3xl text-slate-500">?</div>
          <h1 class="mt-5 text-2xl font-bold text-slate-900">نتیجه پرداخت مشخص نیست</h1>
          <p class="mt-3 text-sm leading-7 text-slate-500">اطلاعات بازگشتی از درگاه کامل یا معتبر نیست. برای اطمینان، وضعیت سفارش را از حساب کاربری بررسی کنید.</p>
        }

        @if (orderId(); as id) {
          <p class="mt-5 text-xs text-slate-400">شماره سفارش: {{ id.toLocaleString('fa-IR') }}</p>
          <div class="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <a [routerLink]="['/account/orders', id]" class="inline-flex h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white">مشاهده سفارش</a>
            <a routerLink="/" class="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600">بازگشت به فروشگاه</a>
          </div>
        } @else {
          <a routerLink="/" class="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white">بازگشت به فروشگاه</a>
        }
        <p class="mt-5 text-[11px] leading-6 text-slate-400">این پیام صرفاً نتیجه بازگشتی درگاه را نمایش می‌دهد؛ وضعیت قطعی سفارش در سوابق سفارش شما ثبت می‌شود.</p>
      </article>
    </section>
  `,
})
export class PaymentResultPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly result = signal<PaymentResult>('unknown');
  protected readonly orderId = signal<number | null>(null);

  constructor() {
    const query = this.route.snapshot.queryParamMap;
    const rawResult = query.get('result')?.toLowerCase() ?? '';
    const allowed: PaymentResult[] = ['paid', 'failed', 'pending', 'refund_required'];
    this.result.set(allowed.includes(rawResult as PaymentResult) ? rawResult as PaymentResult : 'unknown');

    const rawOrderId = Number(query.get('orderId'));
    this.orderId.set(Number.isSafeInteger(rawOrderId) && rawOrderId > 0 ? rawOrderId : null);
  }
}
