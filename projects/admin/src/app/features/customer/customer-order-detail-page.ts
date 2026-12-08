import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CustomerOrdersApiService } from '../../core/customer/customer-orders-api.service';
import { CustomerReturnsApiService } from '../../core/customer/customer-returns-api.service';
import { OrderDetails, OrderItem, OrderStatus } from '../../core/orders/orders.models';

@Component({
  selector: 'app-customer-order-detail-page',
  imports: [RouterLink],
  template: `
    <section><a routerLink="/account/orders" class="text-sm font-semibold text-indigo-600">← بازگشت به سفارش‌ها</a>
      @if (isLoading()) { <p class="mt-5 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت سفارش...</p> }
      @else if (pageError()) { <p role="alert" class="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</p> }
      @else if (order(); as item) {
        <div class="mt-5 flex flex-wrap items-start justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">حساب مشتری</p><h1 class="mt-1 text-2xl font-bold text-slate-900">سفارش #{{ item.id }}</h1><p class="mt-1 text-xs text-slate-500">{{ formatDate(item.createdAt) }}</p></div><span [class]="statusClass(item.status)" class="rounded-full px-3 py-1.5 text-xs font-semibold">{{ statusLabel(item.status) }}</span></div>
        @if (actionError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{{ actionError() }}</p> }
        @if (actionMessage()) { <p class="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{{ actionMessage() }}</p> }
        <div class="mt-5 grid gap-4 lg:grid-cols-2">@if (!item.isDigitalOnly) { <section class="rounded-2xl border border-slate-200 bg-white p-5"><h2 class="font-bold text-slate-900">نشانی تحویل</h2><p class="mt-3 text-sm font-semibold text-slate-800">{{ item.receiverName }} · <span dir="ltr">{{ item.receiverPhone }}</span></p><p class="mt-2 text-sm leading-7 text-slate-600">{{ item.provinceName }}، {{ item.cityName }}، {{ item.addressLine }}</p><p class="mt-2 text-xs text-slate-400">کد پستی: {{ item.postalCode }}</p>@if (item.trackingCode) { <p class="mt-3 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-800">کد رهگیری: <b dir="ltr">{{ item.trackingCode }}</b></p> }</section> } @else { <section class="rounded-2xl border border-violet-100 bg-violet-50 p-5"><h2 class="font-bold text-violet-900">سفارش دیجیتال</h2><p class="mt-2 text-sm leading-7 text-violet-800">این سفارش فقط شامل محصولات دانلودی است و به نشانی یا ارسال فیزیکی نیاز ندارد. فایل‌های خریداری‌شده را از بخش دانلودهای من دریافت کنید.</p><a routerLink="/account/downloads" class="mt-3 inline-flex text-sm font-bold text-violet-900 underline">مشاهده دانلودهای من</a></section> }<section class="rounded-2xl border border-slate-200 bg-white p-5"><h2 class="font-bold text-slate-900">خلاصه پرداخت</h2><dl class="mt-3 space-y-2 text-sm"><div class="flex justify-between"><dt class="text-slate-500">جمع اقلام</dt><dd>{{ formatMoney(item.itemsTotal) }}</dd></div><div class="flex justify-between"><dt class="text-slate-500">هزینه ارسال</dt><dd>{{ formatMoney(item.shippingCost) }}</dd></div><div class="flex justify-between"><dt class="text-slate-500">تخفیف</dt><dd>{{ formatMoney(item.discountAmount) }}</dd></div><div class="flex justify-between border-t border-slate-100 pt-3 text-base"><dt class="font-bold">مبلغ نهایی</dt><dd class="font-bold text-indigo-700">{{ formatMoney(item.total) }}</dd></div></dl>@if (item.expiresAt && item.status === 'PendingPayment') { <p class="mt-3 text-[11px] text-amber-700">مهلت پرداخت: {{ formatDate(item.expiresAt) }}</p> }</section></div>
        <section class="mt-5 rounded-2xl border border-slate-200 bg-white p-5"><h2 class="font-bold text-slate-900">اقلام سفارش</h2><div class="mt-3 divide-y divide-slate-100">@for (line of item.items; track line.id) { <div class="flex flex-wrap items-center justify-between gap-3 py-3"><div><p class="text-sm font-semibold text-slate-800">{{ line.productName }} @if (line.isDownloadable) { <span class="ms-2 rounded-full bg-violet-50 px-2 py-1 text-[10px] text-violet-700">دانلودی</span> }</p><p class="mt-1 text-[11px] text-slate-400" dir="ltr">{{ line.sku }}{{ line.variantTitle ? ' · ' + line.variantTitle : '' }}</p></div><div class="text-left text-xs"><p class="font-semibold">{{ line.quantity }} × {{ formatMoney(line.unitPrice) }}</p><p class="mt-1 text-slate-400">تخفیف: {{ formatMoney(line.discountAmount) }}</p></div></div> }</div></section>
        <section class="mt-5 rounded-2xl border border-slate-200 bg-white p-5"><h2 class="font-bold text-slate-900">اقدامات سفارش</h2><div class="mt-3 flex flex-wrap gap-2">@if (item.status === 'PendingPayment') { <button type="button" (click)="pay()" [disabled]="payBusy() || cancelBusy()" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">{{ payBusy() ? 'در حال اتصال به درگاه...' : 'پرداخت سفارش' }}</button><button type="button" (click)="cancel()" [disabled]="payBusy() || cancelBusy()" class="rounded-xl border border-rose-200 px-5 py-2.5 text-sm font-semibold text-rose-600 disabled:opacity-40">{{ cancelBusy() ? 'در حال لغو...' : cancelConfirm() ? 'تأیید لغو سفارش' : 'لغو سفارش' }}</button> } @if (canRequestReturn(item)) { <button type="button" (click)="showReturnForm.set(true)" [disabled]="returnBusy()" class="rounded-xl border border-amber-200 px-5 py-2.5 text-sm font-semibold text-amber-800 disabled:opacity-40">درخواست مرجوعی</button> } @if (item.status !== 'PendingPayment' && !canRequestReturn(item)) { <p class="text-xs leading-6 text-slate-500">در حال حاضر اقدام دیگری برای این سفارش در دسترس نیست.</p> }</div>@if (item.status === 'Delivered' && item.returnDeadline) { <p class="mt-3 text-xs text-slate-400">مهلت ثبت درخواست مرجوعی: {{ formatDate(item.returnDeadline) }}</p> }</section>
      }
      @if (showReturnForm() && order(); as item) { <div class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="درخواست مرجوعی"><section class="my-6 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl"><div class="flex items-center justify-between"><h2 class="text-lg font-bold text-slate-900">درخواست مرجوعی سفارش #{{ item.id }}</h2><button type="button" (click)="showReturnForm.set(false)" [disabled]="returnBusy()" class="rounded-lg border border-slate-200 px-3 py-2 text-sm">بستن</button></div><p class="mt-2 text-xs leading-6 text-slate-500">اقلام و تعداد موردنظر را انتخاب کنید. هر قلم حداکثر تا تعداد خریداری‌شده قابل ثبت است.</p><div class="mt-4 space-y-2">@for (line of item.items; track line.id) { <div class="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><input type="checkbox" [checked]="selectedReturnItems().some((x) => x.orderItemId === line.id)" (change)="toggleReturnItem(line, $any($event.target).checked)" [disabled]="returnBusy()" class="size-4 accent-indigo-600"><span class="min-w-0 flex-1"><span class="block text-sm font-semibold text-slate-800">{{ line.productName }}</span><span class="text-[11px] text-slate-400" dir="ltr">{{ line.sku }} · تعداد خرید: {{ line.quantity }}</span></span>@if (selectedReturnItems().some((x) => x.orderItemId === line.id)) { <input type="number" min="1" [max]="line.quantity" [value]="returnQuantity(line.id)" (input)="setReturnQuantity(line, Number($any($event.target).value))" [disabled]="returnBusy()" class="h-9 w-16 rounded-lg border border-slate-200 px-2 text-center text-xs" dir="ltr"> }</div> }</div><label class="mt-4 block text-xs font-semibold text-slate-600">دلیل مرجوعی<textarea [value]="returnReason()" (input)="returnReason.set($any($event.target).value)" maxlength="500" rows="3" class="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal"></textarea></label><div class="mt-4 flex justify-end gap-2"><button type="button" (click)="showReturnForm.set(false)" [disabled]="returnBusy()" class="rounded-xl border border-slate-200 px-4 py-2.5 text-sm">انصراف</button><button type="button" (click)="submitReturn()" [disabled]="returnBusy() || selectedReturnItems().length === 0 || returnReason().trim().length < 5" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">{{ returnBusy() ? 'در حال ثبت...' : 'ثبت درخواست مرجوعی' }}</button></div></section></div> }
    </section>
  `,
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
    if (!order || order.status !== 'PendingPayment' || this.payBusy() || this.cancelBusy()) return;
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
    if (!order || order.status !== 'PendingPayment' || this.payBusy() || this.cancelBusy()) return;
    if (!this.cancelConfirm()) { this.cancelConfirm.set(true); return; }
    this.cancelBusy.set(true);
    this.actionError.set('');
    this.api.cancel(order.id).subscribe({
      next: (updated) => { this.cancelBusy.set(false); this.cancelConfirm.set(false); this.order.set(updated); this.actionMessage.set('سفارش با موفقیت لغو شد.'); },
      error: (error: unknown) => { this.cancelBusy.set(false); this.cancelConfirm.set(false); this.actionError.set(this.errorMessage(error, 'لغو سفارش انجام نشد.')); },
    });
  }

  protected canRequestReturn(order: OrderDetails): boolean {
    return order.status === 'Delivered' && !!order.returnDeadline && new Date(order.returnDeadline).getTime() > Date.now();
  }

  protected toggleReturnItem(item: OrderItem, checked: boolean): void {
    if (this.returnBusy()) return;
    this.selectedReturnItems.update((current) => checked
      ? current.some((x) => x.orderItemId === item.id) ? current : [...current, { orderItemId: item.id, quantity: 1 }]
      : current.filter((x) => x.orderItemId !== item.id));
  }

  protected returnQuantity(orderItemId: number): number { return this.selectedReturnItems().find((item) => item.orderItemId === orderItemId)?.quantity ?? 1; }

  protected setReturnQuantity(item: OrderItem, quantity: number): void {
    if (this.returnBusy() || !Number.isInteger(quantity) || quantity < 1 || quantity > item.quantity) return;
    this.selectedReturnItems.update((current) => current.map((selected) => selected.orderItemId === item.id ? { ...selected, quantity } : selected));
  }

  protected submitReturn(): void {
    const order = this.order();
    if (!order || !this.canRequestReturn(order) || this.returnBusy() || this.returnReason().trim().length < 5 || !this.selectedReturnItems().length) return;
    this.returnBusy.set(true);
    this.actionError.set('');
    this.returnsApi.create(order.id, { reason: this.returnReason().trim(), items: this.selectedReturnItems() }).subscribe({
      next: () => { this.returnBusy.set(false); this.showReturnForm.set(false); this.returnReason.set(''); this.selectedReturnItems.set([]); this.actionMessage.set('درخواست مرجوعی ثبت شد. وضعیت آن را از بخش مرجوعی‌های من پیگیری کنید.'); },
      error: (error: unknown) => { this.returnBusy.set(false); this.actionError.set(this.errorMessage(error, 'ثبت درخواست مرجوعی انجام نشد.')); },
    });
  }

  protected statusLabel(status: OrderStatus): string { return this.statuses[status]; }
  protected statusClass(status: OrderStatus): string { if (status === 'Delivered' || status === 'Paid') return 'bg-emerald-50 text-emerald-700'; if (status === 'Cancelled' || status === 'Expired') return 'bg-slate-100 text-slate-600'; if (status === 'PendingPayment') return 'bg-amber-50 text-amber-700'; if (status === 'Shipped') return 'bg-sky-50 text-sky-700'; return 'bg-indigo-50 text-indigo-700'; }
  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(date); }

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
