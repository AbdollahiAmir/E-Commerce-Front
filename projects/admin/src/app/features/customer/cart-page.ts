import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartApiService } from '../../core/customer/cart-api.service';
import { CustomerCart, CustomerCartItem } from '../../core/customer/cart.models';
import { MediaApiService } from '../../core/media/media-api.service';

@Component({
  selector: 'app-customer-cart-page',
  imports: [RouterLink],
  template: `
    <section>
      <div class="mb-6"><p class="text-sm font-semibold text-indigo-600">خرید</p><h1 class="mt-2 text-2xl font-bold text-slate-900">سبد خرید</h1></div>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</div> }
      @if (isLoading()) { <p class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت سبد خرید...</p> }
      @else if (!cart()?.items?.length) { <div class="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center"><div class="text-4xl text-slate-300">▢</div><h2 class="mt-4 font-bold text-slate-900">سبد خرید شما خالی است</h2><p class="mt-2 text-sm text-slate-500">پس از اضافه‌کردن محصولات، آن‌ها را اینجا می‌بینید.</p><a routerLink="/" class="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">بازگشت به فروشگاه</a></div> }
      @else {
        <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section class="space-y-3">@for (item of cart()!.items; track item.variantId) { <article class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"><div class="flex gap-4">@if (item.imageMediaId) { <img [src]="imageUrl(item.imageMediaId)" [alt]="item.productName" loading="lazy" decoding="async" class="size-24 shrink-0 rounded-xl bg-slate-100 object-cover sm:size-28"> } @else { <div class="flex size-24 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-2xl text-slate-300 sm:size-28">▧</div> }<div class="min-w-0 flex-1"><div class="flex flex-wrap items-start justify-between gap-2"><div><h2 class="font-bold text-slate-900">{{ item.productName }} @if (item.isDownloadable) { <span class="ms-2 rounded-full bg-violet-50 px-2 py-1 text-[10px] text-violet-700">دانلودی</span> }</h2><p class="mt-1 text-xs text-slate-500">{{ item.variantTitle || 'نوع محصول' }}</p><p class="mt-1 text-[11px] text-slate-400" dir="ltr">{{ item.sku }}</p></div><button type="button" (click)="removeItem(item)" [disabled]="busyVariantId() !== null" class="text-xs font-semibold text-rose-600 disabled:opacity-40">{{ busyVariantId() === item.variantId ? 'در حال حذف...' : 'حذف' }}</button></div><div class="mt-4 flex flex-wrap items-center justify-between gap-3"><div class="flex items-center gap-2 rounded-lg border border-slate-200 p-1"><button type="button" (click)="changeQuantity(item, item.quantity-1)" [disabled]="busyVariantId() !== null || item.quantity <= 1" aria-label="کاهش تعداد" class="flex size-8 items-center justify-center rounded-md text-lg disabled:opacity-30">−</button><span class="min-w-7 text-center text-sm font-bold">{{ item.quantity }}</span><button type="button" (click)="changeQuantity(item, item.quantity+1)" [disabled]="busyVariantId() !== null || item.isDownloadable || item.quantity >= 100 || item.quantity >= item.availableQuantity || !item.isAvailable" aria-label="افزایش تعداد" class="flex size-8 items-center justify-center rounded-md text-lg disabled:opacity-30">+</button></div><div class="text-left"><p class="text-[11px] text-slate-400">قیمت واحد {{ formatMoney(item.unitPrice) }}</p><p class="mt-1 font-bold text-slate-900">{{ formatMoney(item.lineTotal) }}</p></div></div>@if (!item.isAvailable || item.quantity > item.availableQuantity) { <p class="mt-3 rounded-lg bg-amber-50 p-2 text-xs leading-5 text-amber-800">این نوع محصول در حال حاضر موجود نیست یا تعداد انتخابی بیشتر از موجودی فعلی است.</p> }</div></div></article> }</section>
          <aside class="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 class="font-bold text-slate-900">خلاصه سبد</h2><div class="mt-4 flex justify-between text-sm"><span class="text-slate-500">جمع اقلام</span><b>{{ formatMoney(cart()!.itemsTotal) }}</b></div><p class="mt-3 text-xs leading-6 text-slate-400">هزینه ارسال و تخفیف در مرحله بعد محاسبه می‌شود. فایل محصولات دانلودی پس از پرداخت در بخش دانلودهای من قرار می‌گیرد. محصولات دانلودی پس از پرداخت در بخش دانلودهای من در دسترس خواهند بود.</p><div class="mt-5 border-t border-slate-100 pt-4"><a routerLink="/checkout" [class.pointer-events-none]="!cart()!.canCheckout || busyVariantId() !== null" [class.opacity-40]="!cart()!.canCheckout || busyVariantId() !== null" class="flex h-11 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">ادامه به پرداخت</a>@if (!cart()!.canCheckout) { <p class="mt-2 text-xs leading-5 text-amber-700">برای ادامه، اقلام ناموجود یا تعدادهای نامعتبر را اصلاح کنید.</p> }</div><button type="button" (click)="clearCart()" [disabled]="clearBusy() || busyVariantId() !== null" class="mt-3 w-full rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-600 disabled:opacity-40">{{ clearBusy() ? 'در حال خالی‌کردن...' : clearConfirm() ? 'تأیید خالی‌کردن سبد' : 'خالی‌کردن سبد خرید' }}</button></aside>
        </div>
      }
    </section>
  `,
})
export class CartPage {
  private readonly api = inject(CartApiService);
  private readonly mediaApi = inject(MediaApiService);
  protected readonly cart = signal<CustomerCart | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly busyVariantId = signal<number | null>(null);
  protected readonly clearBusy = signal(false);
  protected readonly clearConfirm = signal(false);

  constructor() { this.loadCart(); }

  protected loadCart(): void {
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getCart().subscribe({
      next: (cart) => { this.cart.set(cart); this.isLoading.set(false); },
      error: (error: unknown) => { this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت سبد خرید انجام نشد.')); },
    });
  }

  protected changeQuantity(item: CustomerCartItem, quantity: number): void {
    if (this.busyVariantId() !== null || !Number.isInteger(quantity) || quantity < 1 || quantity > 100 || (quantity > item.availableQuantity && quantity >= item.quantity) || (!item.isAvailable && quantity > item.quantity)) return;
    this.busyVariantId.set(item.variantId);
    this.pageError.set('');
    this.api.setItem(item.variantId, { quantity }).subscribe({
      next: (cart) => { this.cart.set(cart); this.busyVariantId.set(null); },
      error: (error: unknown) => { this.busyVariantId.set(null); this.pageError.set(this.errorMessage(error, 'تغییر تعداد انجام نشد.')); },
    });
  }

  protected removeItem(item: CustomerCartItem): void {
    if (this.busyVariantId() !== null) return;
    this.busyVariantId.set(item.variantId);
    this.api.removeItem(item.variantId).subscribe({
      next: (cart) => { this.cart.set(cart); this.busyVariantId.set(null); },
      error: (error: unknown) => { this.busyVariantId.set(null); this.pageError.set(this.errorMessage(error, 'حذف کالا از سبد انجام نشد.')); },
    });
  }

  protected clearCart(): void {
    if (this.clearBusy() || this.busyVariantId() !== null) return;
    if (!this.clearConfirm()) { this.clearConfirm.set(true); return; }
    this.clearBusy.set(true);
    this.api.clear().subscribe({
      next: () => { this.clearBusy.set(false); this.clearConfirm.set(false); this.loadCart(); },
      error: (error: unknown) => { this.clearBusy.set(false); this.clearConfirm.set(false); this.pageError.set(this.errorMessage(error, 'خالی‌کردن سبد خرید انجام نشد.')); },
    });
  }

  protected imageUrl(id: string): string { return this.mediaApi.fileUrl(id, true); }
  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'این عملیات فقط برای حساب مشتری در دسترس است.';
      if (error.status === 409) return error.error?.detail ?? 'موجودی یا اطلاعات کالا تغییر کرده است؛ سبد را تازه‌سازی کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با API برقرار نشد. اجرای بک‌اند روی https://localhost:7269 را بررسی کنید.';
    }
    return fallback;
  }
}
