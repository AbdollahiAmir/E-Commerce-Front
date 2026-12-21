import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CustomerOrdersApiService } from '../../../../../admin/src/app/core/customer/customer-orders-api.service';
import { CustomerReturnsApiService } from '../../../../../admin/src/app/core/customer/customer-returns-api.service';
import { OrderDetails, OrderItem, OrderStatus } from '../../../../../admin/src/app/core/orders/orders.models';

import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-customer-order-detail-page',
  imports: [IconComponent, RouterLink],
  template: `
    <section class="account-page"><a routerLink="/account/orders" class="text-sm font-semibold text-[var(--color-primary)]"><app-icon name="arrow-left" size="15" /> بازگشت به سفارش‌ها</a>
      @if (isLoading()) { <p class="mt-5 rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-8 text-sm text-[var(--color-text-muted)]">در حال دریافت سفارش...</p> }
      @else if (pageError()) { <p role="alert" class="mt-5 rounded-[4px] bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</p> }
      @else if (order(); as item) {
        <div class="mt-5 flex flex-wrap items-start justify-between gap-3"><div><p class="text-sm font-semibold text-[var(--color-primary)]">حساب مشتری</p><h1 class="mt-1 text-2xl font-bold text-[var(--color-heading)]">سفارش #{{ item.id }}</h1><p class="mt-1 text-xs text-[var(--color-text-muted)]">{{ formatDate(item.createdAt) }}</p></div><span [class]="statusClass(item.status)" class="rounded-full px-3 py-1.5 text-xs font-semibold">{{ statusLabel(item.status) }}</span></div>
        @if (actionError()) { <p role="alert" class="mt-4 rounded-[4px] bg-rose-50 p-3 text-sm text-rose-700">{{ actionError() }}</p> }
        @if (actionMessage()) { <p class="mt-4 rounded-[4px] bg-emerald-50 p-3 text-sm text-emerald-700">{{ actionMessage() }}</p> }
        <div class="mt-5 grid gap-4 lg:grid-cols-2">@if (!item.isDigitalOnly) { <section class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-5"><h2 class="font-bold text-[var(--color-heading)]">نشانی تحویل</h2><p class="mt-3 text-sm font-semibold text-[var(--color-heading)]">{{ item.receiverName }} · <span dir="ltr">{{ item.receiverPhone }}</span></p><p class="mt-2 text-sm leading-7 text-[var(--color-text)]">{{ item.provinceName }}، {{ item.cityName }}، {{ item.addressLine }}</p><p class="mt-2 text-xs text-[var(--color-text-muted)]">کد پستی: {{ item.postalCode }}</p>@if (item.trackingCode) { <p class="mt-3 rounded-[4px] bg-indigo-50 p-3 text-sm text-indigo-800">کد رهگیری: <b dir="ltr">{{ item.trackingCode }}</b></p> }</section> } @else { <section class="rounded-[4px] border border-violet-100 bg-violet-50 p-5"><h2 class="font-bold text-violet-900">سفارش دیجیتال</h2><p class="mt-2 text-sm leading-7 text-violet-800">این سفارش فقط شامل محصولات دانلودی است و به نشانی یا ارسال فیزیکی نیاز ندارد. فایل‌های خریداری‌شده را از بخش دانلودهای من دریافت کنید.</p><a routerLink="/account/downloads" class="mt-3 inline-flex text-sm font-bold text-violet-900 underline">مشاهده دانلودهای من</a></section> }<section class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-5"><h2 class="font-bold text-[var(--color-heading)]">خلاصه پرداخت</h2><dl class="mt-3 space-y-2 text-sm"><div class="flex justify-between"><dt class="text-[var(--color-text-muted)]">جمع اقلام</dt><dd>{{ formatMoney(item.itemsTotal) }}</dd></div><div class="flex justify-between"><dt class="text-[var(--color-text-muted)]">هزینه ارسال</dt><dd>{{ formatMoney(item.shippingCost) }}</dd></div><div class="flex justify-between"><dt class="text-[var(--color-text-muted)]">تخفیف</dt><dd>{{ formatMoney(item.discountAmount) }}</dd></div><div class="flex justify-between border-t border-[var(--color-border)] pt-3 text-base"><dt class="font-bold">مبلغ نهایی</dt><dd class="font-bold text-[var(--color-price)]">{{ formatMoney(item.total) }}</dd></div></dl>@if (item.expiresAt && item.status === 'PendingPayment') { <p class="mt-3 text-[11px] text-amber-700">مهلت پرداخت: {{ formatDate(item.expiresAt) }}</p> }</section></div>
        <section class="mt-5 rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-5"><h2 class="font-bold text-[var(--color-heading)]">اقلام سفارش</h2><div class="mt-3 divide-y divide-slate-100">@for (line of item.items; track line.id) { <div class="flex flex-wrap items-center justify-between gap-3 py-3"><div><p class="text-sm font-semibold text-[var(--color-heading)]">{{ line.productName }} @if (line.isDownloadable) { <span class="ms-2 rounded-full bg-violet-50 px-2 py-1 text-[10px] text-violet-700">دانلودی</span> }</p><p class="mt-1 text-[11px] text-[var(--color-text-muted)]" dir="ltr">{{ line.sku }}{{ line.variantTitle ? ' · ' + line.variantTitle : '' }}</p></div><div class="text-left text-xs"><p class="font-semibold text-[var(--color-price)]">{{ line.quantity }} × {{ formatMoney(line.unitPrice) }}</p><p class="mt-1 text-[var(--color-text-muted)]">تخفیف: {{ formatMoney(line.discountAmount) }}</p></div></div> }</div></section>
        <section class="mt-5 rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-5"><h2 class="font-bold text-[var(--color-heading)]">اقدامات سفارش</h2><div class="mt-3 flex flex-wrap gap-2">@if (item.status === 'PendingPayment') { <button type="button" (click)="pay()" [disabled]="payBusy() || cancelBusy()" class="rounded-[4px] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">{{ payBusy() ? 'در حال اتصال به درگاه...' : 'پرداخت سفارش' }}</button><button type="button" (click)="cancel()" [disabled]="payBusy() || cancelBusy()" class="rounded-[4px] border border-rose-200 px-5 py-2.5 text-sm font-semibold text-rose-600 disabled:opacity-40">{{ cancelBusy() ? 'در حال لغو...' : cancelConfirm() ? 'تأیید لغو سفارش' : 'لغو سفارش' }}</button> } @if (item.returnDeadline) { <button type="button" (click)="showReturnForm.set(true)" [disabled]="returnBusy()" class="rounded-[4px] border border-amber-200 px-5 py-2.5 text-sm font-semibold text-amber-800 disabled:opacity-40">درخواست مرجوعی</button> } </div>@if (item.status === 'Delivered' && item.returnDeadline) { <p class="mt-3 text-xs text-[var(--color-text-muted)]">مهلت ثبت درخواست مرجوعی: {{ formatDate(item.returnDeadline) }}</p> }</section>
      }
      @if (showReturnForm() && order(); as item) { <div class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="درخواست مرجوعی"><section class="my-6 w-full max-w-xl rounded-[4px] bg-[var(--color-card-background)] p-6 shadow-xl"><div class="flex items-center justify-between"><h2 class="text-lg font-bold text-[var(--color-heading)]">درخواست مرجوعی سفارش #{{ item.id }}</h2><button type="button" (click)="showReturnForm.set(false)" [disabled]="returnBusy()" class="rounded-[4px] border border-[var(--color-border)] px-3 py-2 text-sm">بستن</button></div><p class="mt-2 text-xs leading-6 text-[var(--color-text-muted)]">اقلام و تعداد موردنظر را برای ثبت درخواست انتخاب کنید.</p><div class="mt-4 space-y-2">@for (line of item.items; track line.id) { <div class="flex items-center gap-3 rounded-[4px] border border-[var(--color-border)] p-3"><input type="checkbox" [checked]="selectedReturnItems().some((x) => x.orderItemId === line.id)" (change)="toggleReturnItem(line, $any($event.target).checked)" [disabled]="returnBusy()" class="size-4 accent-indigo-600"><span class="min-w-0 flex-1"><span class="block text-sm font-semibold text-[var(--color-heading)]">{{ line.productName }}</span><span class="text-[11px] text-[var(--color-text-muted)]" dir="ltr">{{ line.sku }} · تعداد خرید: {{ line.quantity }}</span></span>@if (selectedReturnItems().some((x) => x.orderItemId === line.id)) { <input type="number" step="any"   [value]="returnQuantity(line.id)" (input)="setReturnQuantity(line, Number($any($event.target).value))" [disabled]="returnBusy()" class="h-9 w-16 rounded-[4px] border border-[var(--color-border)] px-2 text-center text-xs" dir="ltr"> }</div> }</div><label class="mt-4 block text-xs font-semibold text-[var(--color-text)]">دلیل مرجوعی<textarea [value]="returnReason()" (input)="returnReason.set($any($event.target).value)"  rows="3" class="mt-2 w-full rounded-[4px] border border-[var(--color-border)] p-3 text-sm font-normal"></textarea></label><div class="mt-4 flex justify-end gap-2"><button type="button" (click)="showReturnForm.set(false)" [disabled]="returnBusy()" class="rounded-[4px] border border-[var(--color-border)] px-4 py-2.5 text-sm">انصراف</button><button type="button" (click)="submitReturn()" [disabled]="returnBusy() || selectedReturnItems().length === 0" class="rounded-[4px] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">{{ returnBusy() ? 'در حال ثبت...' : 'ثبت درخواست مرجوعی' }}</button></div></section></div> }
    </section>
  `,
  styles: [`
    :host { display:block; min-width:0; }
    .account-page { color:var(--color-text); }
    .account-page > div:first-child { margin-bottom:1.5rem !important; padding:.5rem .25rem 1.2rem; border-bottom:1px solid var(--color-border); }
    .account-page > div:nth-child(2) { margin-bottom:1.5rem; padding:.5rem .25rem 1.2rem; border-bottom:1px solid var(--color-border); }
    .account-page > div:first-child > p:first-child { color:var(--color-primary) !important; font-size:.7rem !important; font-weight:700; }
    .account-page h1 { margin-top:.25rem !important; color:var(--color-heading) !important; font-size:clamp(1.35rem,2.4vw,1.7rem) !important; font-weight:800; line-height:1.6; }
    .account-page > div:first-child > p:last-child { color:var(--color-text-muted) !important; font-size:.8rem; line-height:1.9; }
    .account-page [class*="rounded-2xl"], .account-page [class*="rounded-xl"], .account-page [class*="rounded-lg"] { border-radius:4px !important; box-shadow:none !important; }
    .account-page [class*="bg-white"] { background:var(--color-card-background) !important; }
    .account-page [class*="border-slate-200"], .account-page [class*="border-slate-100"] { border-color:var(--color-border) !important; }
    .account-page [class*="text-slate-900"], .account-page [class*="text-slate-800"] { color:var(--color-heading) !important; }
    .account-page [class*="text-slate-700"], .account-page [class*="text-slate-600"] { color:var(--color-text) !important; }
    .account-page [class*="text-slate-500"], .account-page [class*="text-slate-400"] { color:var(--color-text-muted) !important; }
    .account-page [class*="bg-indigo-600"] { background:var(--color-primary) !important; color:var(--color-on-primary) !important; }
    .account-page [class*="text-indigo-600"], .account-page [class*="text-indigo-700"] { color:var(--color-primary) !important; }
    .account-page [class*="border-indigo-"] { border-color:var(--color-border) !important; }
    .account-page input, .account-page select, .account-page textarea { border-radius:4px !important; border-color:var(--color-border) !important; background:var(--color-card-background); color:var(--color-text); }
`],
})
export class CustomerOrderDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(CustomerOrdersApiService);
  private readonly returnsApi = inject(CustomerReturnsApiService);
  protected readonly order = signal<OrderDetails | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly actionError = signal('');
  protected readonly actionMessage = signal('');
  protected readonly payBusy = signal(false);
  protected readonly cancelBusy = signal(false);
  protected readonly cancelConfirm = signal(false);
  protected readonly showReturnForm = signal(false);
  protected readonly returnBusy = signal(false);
  protected readonly returnReason = signal('');
  protected readonly selectedReturnItems = signal<{ orderItemId: number; quantity: number }[]>([]);
  protected readonly Number = Number;
  private orderId = 0;
  private readonly statuses: Record<OrderStatus, string> = {
    PendingPayment: 'در انتظار پرداخت', Paid: 'پرداخت‌شده', Processing: 'در حال پردازش', Shipped: 'ارسال‌شده', Delivered: 'تحویل‌شده', Cancelled: 'لغوشده', Expired: 'منقضی‌شده',
  };

  constructor() {
    this.orderId = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(this.orderId) || this.orderId < 1) { this.isLoading.set(false); this.pageError.set('شناسه سفارش معتبر نیست.'); return; }
    this.loadOrder();
  }

  private loadOrder(): void {
    this.isLoading.set(true);
    this.api.getById(this.orderId).subscribe({
      next: (order) => { this.order.set(order); this.isLoading.set(false); },
      error: (error: unknown) => { this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت سفارش انجام نشد.')); },
    });
  }

  protected pay(): void {
    const order = this.order();
    if (!order || this.payBusy() || this.cancelBusy()) return;
    this.payBusy.set(true);
    this.actionError.set('');
    this.api.pay(order.id).subscribe({
      next: (result) => {
        this.payBusy.set(false);
        if (result.paymentUrl) window.location.assign(result.paymentUrl);
        else this.actionError.set('درگاه پرداخت آدرس معتبری برنگرداند. لطفاً بعداً دوباره تلاش کنید.');
      },
      error: (error: unknown) => { this.payBusy.set(false); this.actionError.set(this.errorMessage(error, 'شروع پرداخت انجام نشد.')); },
    });
  }

  protected cancel(): void {
    const order = this.order();
    if (!order || this.payBusy() || this.cancelBusy()) return;
    if (!this.cancelConfirm()) { this.cancelConfirm.set(true); return; }
    this.cancelBusy.set(true);
    this.actionError.set('');
    this.api.cancel(order.id).subscribe({
      next: (updated) => { this.cancelBusy.set(false); this.cancelConfirm.set(false); this.order.set(updated); this.actionMessage.set('سفارش با موفقیت لغو شد.'); },
      error: (error: unknown) => { this.cancelBusy.set(false); this.cancelConfirm.set(false); this.actionError.set(this.errorMessage(error, 'لغو سفارش انجام نشد.')); },
    });
  }

  protected toggleReturnItem(item: OrderItem, checked: boolean): void {
    if (this.returnBusy()) return;
    this.selectedReturnItems.update((current) => checked
      ? current.some((x) => x.orderItemId === item.id) ? current : [...current, { orderItemId: item.id, quantity: 1 }]
      : current.filter((x) => x.orderItemId !== item.id));
  }

  protected returnQuantity(orderItemId: number): number { return this.selectedReturnItems().find((item) => item.orderItemId === orderItemId)?.quantity ?? 1; }

  protected setReturnQuantity(item: OrderItem, quantity: number): void {
    if (this.returnBusy()) return;
    this.selectedReturnItems.update((current) => current.map((selected) => selected.orderItemId === item.id ? { ...selected, quantity } : selected));
  }

  protected submitReturn(): void {
    const order = this.order();
    if (!order || this.returnBusy() || !this.selectedReturnItems().length) return;
    this.returnBusy.set(true);
    this.actionError.set('');
    this.returnsApi.create(order.id, { reason: this.returnReason().trim(), items: this.selectedReturnItems() }).subscribe({
      next: () => { this.returnBusy.set(false); this.showReturnForm.set(false); this.returnReason.set(''); this.selectedReturnItems.set([]); this.actionMessage.set('درخواست مرجوعی ثبت شد. وضعیت آن را از بخش مرجوعی‌های من پیگیری کنید.'); },
      error: (error: unknown) => { this.returnBusy.set(false); this.actionError.set(this.errorMessage(error, 'ثبت درخواست مرجوعی انجام نشد.')); },
    });
  }

  protected statusLabel(status: OrderStatus): string { return this.statuses[status]; }
  protected statusClass(status: OrderStatus): string { if (status === 'Delivered' || status === 'Paid') return 'bg-emerald-50 text-emerald-700'; if (status === 'Cancelled' || status === 'Expired') return 'bg-slate-100 text-[var(--color-text)]'; if (status === 'PendingPayment') return 'bg-amber-50 text-amber-700'; if (status === 'Shipped') return 'bg-sky-50 text-sky-700'; return 'bg-indigo-50 text-[var(--color-primary)]'; }
  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(date); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'این عملیات فقط برای مالک سفارش و حساب مشتری مجاز است.';
      if (error.status === 409) return error.error?.detail ?? 'وضعیت سفارش تغییر کرده یا مهلت این عملیات پایان یافته است.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با API برقرار نشد.';
    }
    return fallback;
  }
}
