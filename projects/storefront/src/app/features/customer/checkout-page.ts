import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartApiService } from '../../../../../admin/src/app/core/customer/cart-api.service';
import { CartBadgeService } from '../../../../../admin/src/app/core/customer/cart-badge.service';
import { CustomerApiService } from '../../../../../admin/src/app/core/customer/customer-api.service';
import { CustomerAddress } from '../../../../../admin/src/app/core/customer/customer.models';
import { CheckoutPreview, CustomerOrdersApiService } from '../../../../../admin/src/app/core/customer/customer-orders-api.service';
import { CustomerCart } from '../../../../../admin/src/app/core/customer/cart.models';

@Component({
  selector: 'app-customer-checkout-page',
  imports: [RouterLink],
  template: `
    <section>
      <div class="mb-6"><p class="text-sm font-semibold text-indigo-600">خرید</p><h1 class="mt-2 text-2xl font-bold text-slate-900">تکمیل سفارش</h1><p class="mt-2 text-sm text-slate-500">اطلاعات لازم برای تکمیل سفارش را بررسی کنید.</p></div>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ pageError() }}</div> }
      @if (isLoading()) { <p class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال آماده‌سازی مرحله پرداخت...</p> }
      @else if (!cart()?.items?.length) { <div class="rounded-2xl border border-slate-200 bg-white p-10 text-center"><h2 class="font-bold text-slate-900">سبد خرید خالی است</h2><a routerLink="/cart" class="mt-4 inline-flex text-sm font-semibold text-indigo-600">بازگشت به سبد خرید</a></div> }
      @else {
        <nav aria-label="مراحل تکمیل سفارش" class="mb-5 grid grid-cols-3 gap-2">
          <div class="flex items-center gap-2 border-b-2 border-[var(--color-primary)] bg-[var(--color-card-background)] px-2 py-3 sm:px-4"><span class="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--color-primary)] text-xs font-bold text-[var(--color-on-primary)]">۱</span><span class="text-[11px] font-semibold text-[var(--color-heading)] sm:text-sm">{{ cart()?.requiresShipping ? 'نشانی تحویل' : 'بررسی سفارش' }}</span></div>
          <div class="flex items-center gap-2 border-b-2 border-[var(--color-border)] bg-[var(--color-card-background)] px-2 py-3 sm:px-4"><span class="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--color-surface-alt)] text-xs font-bold text-[var(--color-text)]">۲</span><span class="text-[11px] font-semibold text-[var(--color-text-muted)] sm:text-sm">کد تخفیف</span></div>
          <div class="flex items-center gap-2 border-b-2 border-[var(--color-border)] bg-[var(--color-card-background)] px-2 py-3 sm:px-4"><span class="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--color-surface-alt)] text-xs font-bold text-[var(--color-text)]">۳</span><span class="text-[11px] font-semibold text-[var(--color-text-muted)] sm:text-sm">تأیید و پرداخت</span></div>
        </nav>
        <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section class="space-y-5">
            @if (cart()?.requiresShipping) { <section class="rounded-2xl border border-slate-200 bg-white p-5"><div class="flex items-center justify-between gap-3"><div><h2 class="font-bold text-slate-900">۱. نشانی تحویل</h2><p class="mt-1 text-xs text-slate-500">یک نشانی قابل ارسال انتخاب کنید.</p></div><a routerLink="/account/addresses" class="text-xs font-semibold text-indigo-600">مدیریت نشانی‌ها</a></div>
              @if (addresses().length) { <div class="mt-4 space-y-2">@for (address of addresses(); track address.id) { <label class="flex cursor-pointer items-start gap-3 rounded-xl border p-4" [class.border-indigo-400]="selectedAddressId() === address.id" [class.bg-indigo-50]="selectedAddressId() === address.id" [class.border-slate-200]="selectedAddressId() !== address.id"><input type="radio" name="address" [value]="address.id" [checked]="selectedAddressId() === address.id" (change)="selectAddress(address)" [disabled]="!address.isDeliverable || creating()" class="mt-1 size-4 accent-indigo-600"><span class="min-w-0 flex-1"><span class="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">{{ address.receiverName }}<span class="text-xs font-normal text-slate-500" dir="ltr">{{ address.receiverPhone }}</span></span><span class="mt-1 block text-xs leading-6 text-slate-600">{{ address.provinceName }}، {{ address.cityName }}، {{ address.line }}</span><span class="mt-1 block text-[11px] text-slate-400">هزینه ارسال: {{ formatMoney(address.shippingCost) }}</span></span>@if (!address.isDeliverable) { <span class="text-[10px] text-amber-700">غیرقابل ارسال</span> }</label> }</div> }
              @else { <div class="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">برای ثبت سفارش ابتدا باید نشانی اضافه کنید. <a routerLink="/account/addresses" class="font-bold underline">ثبت نشانی</a></div> }
            </section> } @else { <section class="rounded-2xl border border-violet-100 bg-violet-50 p-5"><h2 class="font-bold text-violet-900">سفارش دانلودی</h2><p class="mt-2 text-sm leading-7 text-violet-800">تمام اقلام این سبد دیجیتال هستند؛ نیازی به ثبت نشانی یا هزینه ارسال نیست. پس از پرداخت، فایل‌ها در بخش «دانلودهای من» قرار می‌گیرند.</p></section> }
            <section class="rounded-2xl border border-slate-200 bg-white p-5"><h2 class="font-bold text-slate-900">۲. کد تخفیف</h2><div class="mt-3 flex gap-2"><input [value]="discountCode()" (input)="discountCode.set($any($event.target).value)"  [disabled]="creating()" placeholder="کد تخفیف را وارد کنید" class="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm uppercase" dir="ltr"><button type="button" (click)="refreshPreview()" [disabled]="previewLoading() || creating()" class="rounded-xl border border-slate-200 px-4 text-xs font-semibold disabled:opacity-40">{{ previewLoading() ? 'در حال بررسی...' : 'اعمال کد' }}</button></div><p class="mt-2 text-[11px] text-slate-400">اعتبار و محدودیت کد تخفیف در سرور بررسی می‌شود.</p></section>
          </section>
          <aside class="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 class="font-bold text-slate-900">۳. بررسی و پرداخت</h2><p class="mt-1 text-xs text-slate-500">پیش از ثبت سفارش، مبلغ نهایی را بررسی کنید.</p>@if (previewLoading()) { <p class="mt-4 text-sm text-slate-500">در حال محاسبه مبلغ نهایی...</p> } @else if (preview(); as summary) { <dl class="mt-4 space-y-3 text-sm"><div class="flex justify-between"><dt class="text-slate-500">جمع اقلام</dt><dd class="font-semibold">{{ formatMoney(summary.itemsTotal) }}</dd></div><div class="flex justify-between"><dt class="text-slate-500">هزینه ارسال</dt><dd class="font-semibold">{{ formatMoney(summary.shippingCost) }}</dd></div><div class="flex justify-between"><dt class="text-slate-500">تخفیف</dt><dd class="font-semibold text-emerald-700">− {{ formatMoney(summary.discountAmount) }}</dd></div><div class="border-t border-slate-100 pt-3 flex justify-between text-base"><dt class="font-bold text-slate-900">مبلغ نهایی</dt><dd class="font-bold text-[var(--color-price)]">{{ formatMoney(summary.total) }}</dd></div></dl>@if (summary.discountCode) { <p class="mt-3 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-700">کد {{ summary.discountCode }} اعمال شد.</p> }<button type="button" (click)="createOrder()" [disabled]="creating() || previewLoading() || !cart()?.canCheckout || !previewMatchesInput()" class="mt-5 h-11 w-full rounded-xl bg-indigo-600 text-sm font-bold text-white disabled:opacity-40">{{ creating() ? 'در حال ثبت سفارش...' : 'ثبت سفارش و ادامه به پرداخت' }}</button><p class="mt-3 text-[11px] leading-5 text-slate-400">موجودی و قیمت در زمان ثبت سفارش مجدداً توسط سرور بررسی می‌شود.</p> } @else { <p class="mt-4 text-sm leading-6 text-slate-500">برای محاسبه مبلغ، اطلاعات لازم را تکمیل کنید.</p> }</aside>
        </div>
      }
    </section>
  `,
})
export class CheckoutPage {
  private readonly cartApi = inject(CartApiService);
  private readonly cartBadge = inject(CartBadgeService);
  private readonly customerApi = inject(CustomerApiService);
  private readonly ordersApi = inject(CustomerOrdersApiService);
  private readonly router = inject(Router);
  protected readonly cart = signal<CustomerCart | null>(null);
  protected readonly addresses = signal<CustomerAddress[]>([]);
  protected readonly selectedAddressId = signal<number | null>(null);
  protected readonly discountCode = signal('');
  protected readonly preview = signal<CheckoutPreview | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly previewLoading = signal(false);
  protected readonly creating = signal(false);
  protected readonly pageError = signal('');
  private previewRequestNumber = 0;

  constructor() {
    this.cartApi.getCart().subscribe({
      next: (cart) => {
        this.cart.set(cart);
        if (!cart.canCheckout) { this.isLoading.set(false); this.pageError.set('سبد خرید شامل کالای ناموجود یا تعداد نامعتبر است. ابتدا سبد را اصلاح کنید.'); return; }
        if (!cart.requiresShipping) { this.isLoading.set(false); this.refreshPreview(); return; }
        this.customerApi.getAddresses().subscribe({
          next: (addresses) => { this.addresses.set(addresses); const deliverable = addresses.find((address) => address.isDeliverable); if (deliverable) this.selectedAddressId.set(deliverable.id); this.isLoading.set(false); this.refreshPreview(); },
          error: (error: unknown) => { this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت نشانی‌ها انجام نشد.')); },
        });
      },
      error: (error: unknown) => { this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'آماده‌سازی پرداخت انجام نشد.')); },
    });
  }

  protected selectAddress(address: CustomerAddress): void {
    if (!address.isDeliverable || this.creating()) return;
    this.selectedAddressId.set(address.id);
    this.preview.set(null);
    this.refreshPreview();
  }

  protected refreshPreview(): void {
    const addressId = this.cart()?.requiresShipping ? this.selectedAddressId() : null;
    if (this.creating()) return;
    const requestId = ++this.previewRequestNumber;
    this.previewLoading.set(true);
    this.pageError.set('');
    this.ordersApi.preview(addressId, this.discountCode()).subscribe({
      next: (preview) => { if (requestId !== this.previewRequestNumber) return; this.preview.set(preview); this.previewLoading.set(false); },
      error: (error: unknown) => { if (requestId !== this.previewRequestNumber) return; this.preview.set(null); this.previewLoading.set(false); this.pageError.set(this.errorMessage(error, 'محاسبه مبلغ سفارش انجام نشد.')); },
    });
  }

  protected previewMatchesInput(): boolean {
    const preview = this.preview();
    return !!preview && this.discountCode().trim().toUpperCase() === (preview.discountCode ?? '');
  }

  protected createOrder(): void {
    const cart = this.cart();
    const preview = this.preview();
    const addressId = cart?.requiresShipping ? this.selectedAddressId() : null;
    if (this.creating() || this.previewLoading() || !cart?.canCheckout || !preview || !this.previewMatchesInput()) return;
    this.creating.set(true);
    this.pageError.set('');
    this.ordersApi.create({ ...(addressId ? { addressId } : {}), expectedTotal: preview.total, discountCode: preview.discountCode }).subscribe({
      next: (order) => {
        this.creating.set(false);
        this.cartBadge.count.set(0);
        void this.router.navigate(['/account/orders', order.id]);
      },
      error: (error: unknown) => { this.creating.set(false); this.pageError.set(this.errorMessage(error, 'ثبت سفارش انجام نشد. مبلغ یا موجودی ممکن است تغییر کرده باشد؛ دوباره محاسبه کنید.')); this.preview.set(null); },
    });
  }

  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'این عملیات فقط برای حساب مشتری در دسترس است.';
      if (error.status === 409) return error.error?.detail ?? 'قیمت یا موجودی تغییر کرده است؛ دوباره مبلغ سفارش را محاسبه کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با API برقرار نشد. اجرای بک‌اند روی https://localhost:7269 را بررسی کنید.';
    }
    return fallback;
  }
}
