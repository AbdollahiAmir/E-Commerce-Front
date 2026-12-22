import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { OrdersApiService } from '../../core/orders/orders-api.service';
import { JalaliDatePickerComponent } from '../../shared/date-picker/jalali-date-picker.component';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import {
  OrderDetails,
  OrderListItem,
  OrderStatus,
  OrdersQuery,
  Payment,
} from '../../core/orders/orders.models';

@Component({
  selector: 'app-orders-page',
  imports: [ReactiveFormsModule, JalaliDatePickerComponent, HasPermissionDirective],
  template: `
    <section>
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p class="text-sm font-semibold text-indigo-600">عملیات فروشگاه</p><h1 class="mt-2 text-2xl font-bold text-slate-900">سفارشات</h1><p class="mt-2 text-sm leading-7 text-slate-500">وضعیت سفارشات، اطلاعات ارسال و وضعیت بازگشت وجه را پیگیری کنید.</p></div>
        <button type="button" (click)="loadOrders()" [disabled]="isLoading()" class="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 disabled:opacity-50">تازه‌سازی</button>
      </div>

      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ pageError() }}</div> }

      <section class="orders-filter mb-5 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div><h2 class="text-sm font-bold text-slate-800">فیلتر سفارشات</h2><p class="mt-1 text-xs text-slate-400">برای محدودکردن فهرست، یک یا چند فیلتر را انتخاب کنید.</p></div>
          <span class="text-xs text-slate-400">بازه تاریخ بر اساس تقویم جلالی</span>
        </div>
        <form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="p-5">
          <div class="grid gap-x-4 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
            <label class="block min-w-0 text-xs font-semibold text-slate-600">شماره سفارش
              <input formControlName="orderId" type="number" min="1" step="1" placeholder="مثلاً ۱۲۵" class="orders-filter__control mt-2 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal" dir="ltr">
            </label>
            <label class="block min-w-0 text-xs font-semibold text-slate-600">شماره موبایل گیرنده
              <input formControlName="receiverPhone" type="tel" inputmode="tel" placeholder="09..." class="orders-filter__control mt-2 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal" dir="ltr">
            </label>
            <label class="block min-w-0 text-xs font-semibold text-slate-600">کد رهگیری
              <input formControlName="trackingCode" placeholder="کد رهگیری" class="orders-filter__control mt-2 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal" dir="ltr">
            </label>
            <label class="block min-w-0 text-xs font-semibold text-slate-600">وضعیت سفارش
              <select formControlName="status" class="orders-filter__control mt-2 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="all">همه وضعیت‌ها</option>@for (status of statusOptions; track status.value) { <option [value]="status.value">{{ status.label }}</option> }</select>
            </label>
            <label class="block min-w-0 text-xs font-semibold text-slate-600">شناسه کاربر
              <input formControlName="userId" type="number" min="1" step="1" placeholder="شناسه مشتری" class="orders-filter__control mt-2 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal" dir="ltr">
            </label>
            <label class="block min-w-0 text-xs font-semibold text-slate-600">از تاریخ
              <app-jalali-date-picker class="orders-filter__date mt-2 block w-full" [value]="filterForm.controls.fromDate.value" (valueChange)="filterForm.controls.fromDate.setValue($event)" />
            </label>
            <label class="block min-w-0 text-xs font-semibold text-slate-600">تا تاریخ
              <app-jalali-date-picker class="orders-filter__date mt-2 block w-full" [value]="filterForm.controls.toDate.value" (valueChange)="filterForm.controls.toDate.setValue($event)" />
            </label>
            <label class="block min-w-0 text-xs font-semibold text-slate-600">بازگشت وجه
              <select formControlName="refund" class="orders-filter__control mt-2 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="all">همه</option><option value="yes">نیازمند بازگشت</option><option value="no">بدون بازگشت معوق</option></select>
            </label>
          </div>
          <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p class="text-xs text-slate-400">می‌توانید فیلترها را با هم ترکیب کنید.</p>
            <div class="flex w-full gap-2 sm:w-auto">
              <button type="submit" [disabled]="isLoading()" class="h-10 flex-1 rounded-lg bg-indigo-600 px-6 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none">اعمال فیلترها</button>
              <button type="button" (click)="clearFilters()" [disabled]="isLoading()" class="h-10 rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">پاک‌کردن</button>
            </div>
          </div>
        </form>
      </section>

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 class="font-bold text-slate-900">فهرست سفارشات</h2><span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} سفارش</span></div>
        @if (isLoading()) { <div class="space-y-3 p-5" aria-live="polite"><p class="text-sm text-slate-500">در حال دریافت سفارشات...</p>@for (n of loadingRows; track n) { <div class="h-12 animate-pulse rounded-xl bg-slate-100"></div> }</div> }
        @else if (pageError()) { <div class="px-5 py-12 text-center"><button type="button" (click)="loadOrders()" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">تلاش دوباره</button></div> }
        @else if (orders().length) {
          <div class="hidden overflow-x-auto md:block"><table class="w-full min-w-[800px] text-right"><thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-5 py-4">سفارش</th><th class="px-4 py-4">گیرنده</th><th class="px-4 py-4">تعداد اقلام</th><th class="px-4 py-4">مبلغ کل</th><th class="px-4 py-4">وضعیت</th><th class="px-4 py-4">تاریخ</th><th class="px-5 py-4">جزئیات</th></tr></thead><tbody class="divide-y divide-slate-100">
            @for (order of orders(); track order.id) { <tr><td class="px-5 py-4"><p class="text-sm font-bold text-slate-800">#{{ order.id.toLocaleString('fa-IR') }}</p><p class="mt-1 text-[11px] text-slate-400">کاربر {{ order.userId.toLocaleString('fa-IR') }}</p></td><td class="px-4 py-4 text-sm text-slate-700">{{ order.receiverName }}</td><td class="px-4 py-4 text-sm text-slate-600">{{ order.itemCount.toLocaleString('fa-IR') }}</td><td class="px-4 py-4 text-sm font-semibold text-slate-700">{{ formatMoney(order.total) }}</td><td class="px-4 py-4"><div class="flex flex-col items-start gap-1"><span [class]="statusClass(order.status)" class="rounded-full px-3 py-1 text-xs font-semibold">{{ statusLabel(order.status) }}</span>@if (order.refundRequired) { <span class="text-[10px] font-semibold text-rose-600">بازگشت وجه معوق</span> }</div></td><td class="px-4 py-4 text-xs text-slate-500">{{ formatDate(order.createdAt) }}</td><td class="px-5 py-4"><button type="button" (click)="openOrder(order)" [disabled]="detailLoadingId() !== null" class="rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 disabled:opacity-40">{{ detailLoadingId() === order.id ? 'در حال دریافت...' : 'مشاهده' }}</button></td></tr> }
          </tbody></table></div>
          <div class="space-y-3 p-4 md:hidden">@for (order of orders(); track order.id) { <article class="rounded-xl border border-slate-100 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-800">سفارش #{{ order.id.toLocaleString('fa-IR') }}</p><p class="mt-1 text-xs text-slate-500">{{ order.receiverName }}</p></div><span [class]="statusClass(order.status)" class="rounded-full px-2.5 py-1 text-[11px] font-semibold">{{ statusLabel(order.status) }}</span></div><div class="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs"><div><p class="text-slate-400">مبلغ</p><p class="mt-1 font-semibold">{{ formatMoney(order.total) }}</p></div><div><p class="text-slate-400">تعداد اقلام</p><p class="mt-1 font-semibold">{{ order.itemCount }}</p></div></div>@if (order.refundRequired) { <p class="mt-2 text-xs font-semibold text-rose-600">نیازمند بازگشت وجه</p> }<button type="button" (click)="openOrder(order)" [disabled]="detailLoadingId() !== null" class="mt-3 w-full rounded-lg border border-indigo-200 px-3 py-2.5 text-xs font-semibold text-indigo-700 disabled:opacity-40">{{ detailLoadingId() === order.id ? 'در حال دریافت...' : 'مشاهده جزئیات' }}</button></article> }</div>
          <div class="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row"><p class="text-xs text-slate-500">صفحه {{ currentPage().toLocaleString('fa-IR') }} از {{ totalPages().toLocaleString('fa-IR') }}</p><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage() <= 1 || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage() >= totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-40" aria-label="صفحه بعد">←</button></div></div>
        } @else { <div class="px-5 py-16 text-center"><h3 class="font-bold text-slate-900">سفارشی پیدا نشد</h3><p class="mt-2 text-sm text-slate-500">فیلترها را تغییر دهید یا پاک کنید.</p><button type="button" (click)="clearFilters()" class="mt-4 text-sm font-semibold text-indigo-600">پاک‌کردن فیلترها</button></div> }
      </section>

      @if (selectedOrder(); as order) {
        <div class="fixed inset-0 z-[75] overflow-y-auto bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="جزئیات سفارش">
          <section class="mx-auto my-4 max-w-5xl rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div class="flex flex-wrap items-start justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">جزئیات سفارش</p><h2 class="mt-1 text-xl font-bold text-slate-900">سفارش #{{ order.id.toLocaleString('fa-IR') }}</h2><p class="mt-1 text-xs text-slate-500">ثبت‌شده در {{ formatDate(order.createdAt) }}</p></div><div class="flex items-center gap-2"><span [class]="statusClass(order.status)" class="rounded-full px-3 py-1 text-xs font-semibold">{{ statusLabel(order.status) }}</span><button type="button" (click)="closeOrder()" [disabled]="isOrderBusy()" class="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">بستن</button></div></div>
            @if (detailError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm leading-6 text-rose-700">{{ detailError() }}</p> }
            <div class="mt-5 grid gap-4 lg:grid-cols-2">
              <section class="rounded-xl border border-slate-200 p-4"><h3 class="font-bold text-slate-800">اطلاعات گیرنده و ارسال</h3><div class="mt-3 grid grid-cols-2 gap-3 text-xs"><div><p class="text-slate-400">نام گیرنده</p><p class="mt-1 font-semibold text-slate-700">{{ order.receiverName }}</p></div><div><p class="text-slate-400">شماره تماس</p><p class="mt-1 font-semibold text-slate-700" dir="ltr">{{ order.receiverPhone }}</p></div><div><p class="text-slate-400">استان</p><p class="mt-1 font-semibold text-slate-700">{{ order.provinceName }}</p></div><div><p class="text-slate-400">شهر</p><p class="mt-1 font-semibold text-slate-700">{{ order.cityName }}</p></div><div class="col-span-2"><p class="text-slate-400">نشانی</p><p class="mt-1 leading-6 text-slate-700">{{ order.addressLine }}</p></div><div><p class="text-slate-400">کد پستی</p><p class="mt-1 font-semibold text-slate-700" dir="ltr">{{ order.postalCode }}</p></div><div><p class="text-slate-400">کد رهگیری</p><p class="mt-1 font-semibold text-slate-700" dir="ltr">{{ order.trackingCode || 'ثبت نشده' }}</p></div></div></section>
              <section class="rounded-xl border border-slate-200 p-4"><h3 class="font-bold text-slate-800">خلاصه مالی</h3><dl class="mt-3 space-y-2 text-xs"><div class="flex justify-between"><dt class="text-slate-500">جمع اقلام</dt><dd class="font-semibold">{{ formatMoney(order.itemsTotal) }}</dd></div><div class="flex justify-between"><dt class="text-slate-500">تخفیف {{ order.discountCode ? '(' + order.discountCode + ')' : '' }}</dt><dd class="font-semibold">{{ formatMoney(order.discountAmount) }}</dd></div><div class="flex justify-between"><dt class="text-slate-500">هزینه ارسال</dt><dd class="font-semibold">{{ formatMoney(order.shippingCost) }}</dd></div><div class="flex justify-between border-t border-slate-100 pt-2 text-sm"><dt class="font-bold text-slate-800">مبلغ نهایی</dt><dd class="font-bold text-indigo-700">{{ formatMoney(order.total) }}</dd></div></dl><p class="mt-3 text-[11px] text-slate-400">مهلت پرداخت: {{ formatDate(order.expiresAt) }}</p>@if (order.returnDeadline) { <p class="mt-1 text-[11px] text-slate-400">مهلت مرجوعی: {{ formatDate(order.returnDeadline) }}</p> }</section>
            </div>

            <section class="mt-5 overflow-hidden rounded-xl border border-slate-200"><div class="border-b border-slate-100 px-4 py-3"><h3 class="font-bold text-slate-800">اقلام سفارش</h3></div><div class="divide-y divide-slate-100">@for (item of order.items; track item.id) { <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><div class="min-w-0"><p class="text-sm font-semibold text-slate-800">{{ item.productName }}</p><p class="mt-1 text-[11px] text-slate-400" dir="ltr">{{ item.sku }}{{ item.variantTitle ? ' · ' + item.variantTitle : '' }}</p></div><div class="text-left text-xs"><p class="font-semibold text-slate-700">{{ item.quantity }} × {{ formatMoney(item.unitPrice) }}</p><p class="mt-1 text-slate-400">تخفیف واحد: {{ formatMoney(item.discountAmount) }}</p></div></div> }</div></section>

            <section class="mt-5 rounded-xl border border-slate-200 p-4"><h3 class="font-bold text-slate-800">پرداخت‌ها</h3><div class="mt-3 space-y-3">@for (payment of order.payments; track payment.id) { <div class="rounded-lg bg-slate-50 p-3"><div class="flex flex-wrap items-center justify-between gap-2"><div><p class="text-xs font-semibold text-slate-800">پرداخت #{{ payment.id }} · {{ paymentLabel(payment.status) }}</p><p class="mt-1 text-[11px] text-slate-500">{{ formatMoney(payment.amount) }} · {{ formatDate(payment.createdAt) }}</p></div>@if (payment.cardPan) { <span class="text-xs text-slate-500" dir="ltr">{{ payment.cardPan }}</span> }</div>@if (payment.status === 'RefundRequired') { <div *appHasPermission="'orders.manage'" class="mt-3 flex flex-col gap-2 sm:flex-row"><input [value]="refundReference()" (input)="refundReference.set($any($event.target).value)"  placeholder="شماره پیگیری بازگشت وجه" class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs" dir="ltr"><button *appHasPermission="'orders.manage'" type="button" (click)="markRefunded(payment)" [disabled]="refundBusyPaymentId() !== null" class="h-10 rounded-lg bg-rose-600 px-4 text-xs font-bold text-white disabled:opacity-40">{{ refundBusyPaymentId() === payment.id ? 'در حال ثبت...' : 'ثبت بازگشت وجه' }}</button></div> } @if (payment.status === 'Refunded') { <p class="mt-2 text-[11px] text-emerald-700">بازگشت وجه ثبت شده · {{ payment.refundReference || 'بدون شماره پیگیری' }}</p> }</div> }</div></section>

            @if (allowedStatuses().length) {
              <section class="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4"><h3 class="font-bold text-slate-800">تغییر وضعیت سفارش</h3><p class="mt-1 text-xs leading-5 text-slate-500">همه وضعیت‌ها در فهرست هستند؛ API مجاز بودن تغییر را بررسی می‌کند.</p><form *appHasPermission="'orders.manage'" [formGroup]="statusForm" (ngSubmit)="changeStatus()" class="mt-3 grid gap-3 sm:grid-cols-2"><label class="block text-xs font-semibold text-slate-600">وضعیت جدید<select formControlName="status" class="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">@for (status of allowedStatuses(); track status.value) { <option [value]="status.value">{{ status.label }}</option> }</select></label><label class="block text-xs font-semibold text-slate-600">کد رهگیری<input formControlName="trackingCode"  placeholder="کد رهگیری" class="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal" dir="ltr"></label><label class="block text-xs font-semibold text-slate-600 sm:col-span-2">یادداشت داخلی<textarea formControlName="note"  rows="2" class="mt-2 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm font-normal"></textarea></label><div class="sm:col-span-2"><button type="submit" [disabled]="savingStatus() || statusForm.invalid" class="h-10 rounded-lg bg-indigo-600 px-5 text-xs font-bold text-white disabled:opacity-40">{{ savingStatus() ? 'در حال ثبت...' : 'ثبت تغییر وضعیت' }}</button></div></form></section>
            }

            @if (order.status === 'Shipped') { <section *appHasPermission="'orders.manage'" class="mt-5 rounded-xl border border-slate-200 p-4"><h3 class="font-bold text-slate-800">اصلاح کد رهگیری</h3><div class="mt-3 flex flex-col gap-2 sm:flex-row"><input [value]="trackingDraft()" (input)="trackingDraft.set($any($event.target).value)"  class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-xs" dir="ltr"><button *appHasPermission="'orders.manage'" type="button" (click)="saveTrackingCode()" [disabled]="savingTracking() || trackingDraft().trim() === (order.trackingCode ?? '')" class="h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold disabled:opacity-40">{{ savingTracking() ? 'در حال ذخیره...' : 'ذخیره کد رهگیری' }}</button></div></section> }

            @if (order.history.length) { <section class="mt-5 rounded-xl border border-slate-200 p-4"><h3 class="font-bold text-slate-800">تاریخچه تغییر وضعیت</h3><ol class="mt-3 space-y-3">@for (entry of order.history; track $index) { <li class="flex gap-3"><span class="mt-1 size-2 shrink-0 rounded-full bg-indigo-500"></span><div class="min-w-0"><p class="text-xs font-semibold text-slate-700">{{ statusLabel(entry.toStatus) }} <span class="font-normal text-slate-400">توسط {{ entry.changedByName || 'سامانه' }}</span></p><p class="mt-1 text-[11px] text-slate-400">{{ formatDate(entry.createdAt) }}</p>@if (entry.note) { <p class="mt-1 text-xs leading-5 text-slate-500">{{ entry.note }}</p> }</div></li> }</ol></section> }
          </section>
        </div>
      }
    </section>
  `,
})
export class OrdersPage {
  private readonly api = inject(OrdersApiService);
  private requestNumber = 0;

  protected readonly filterForm = new FormGroup({
    orderId: new FormControl('', { nonNullable: true }),
    userId: new FormControl('', { nonNullable: true }),
    receiverPhone: new FormControl('', { nonNullable: true }),
    trackingCode: new FormControl('', { nonNullable: true }),
    status: new FormControl('all', { nonNullable: true }),
    refund: new FormControl('all', { nonNullable: true }),
    fromDate: new FormControl('', { nonNullable: true }),
    toDate: new FormControl('', { nonNullable: true }),
  });
  protected readonly statusForm = new FormGroup({
    status: new FormControl<OrderStatus>('Processing', { nonNullable: true, validators: [Validators.required] }),
    trackingCode: new FormControl('', { nonNullable: true }),
    note: new FormControl('', { nonNullable: true }),
  });
  protected readonly orders = signal<OrderListItem[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly selectedOrder = signal<OrderDetails | null>(null);
  protected readonly detailLoadingId = signal<number | null>(null);
  protected readonly detailError = signal('');
  protected readonly savingStatus = signal(false);
  protected readonly savingTracking = signal(false);
  protected readonly refundBusyPaymentId = signal<number | null>(null);
  protected readonly refundReference = signal('');
  protected readonly trackingDraft = signal('');
  protected readonly loadingRows = [1, 2, 3, 4, 5];
  protected readonly statusOptions: { value: OrderStatus; label: string }[] = [
    { value: 'PendingPayment', label: 'در انتظار پرداخت' },
    { value: 'Paid', label: 'پرداخت‌شده' },
    { value: 'Processing', label: 'در حال پردازش' },
    { value: 'Shipped', label: 'ارسال‌شده' },
    { value: 'Delivered', label: 'تحویل‌شده' },
    { value: 'Cancelled', label: 'لغوشده' },
    { value: 'Expired', label: 'منقضی‌شده' },
  ];

  constructor() { this.loadOrders(); }

  protected applyFilters(): void { this.currentPage.set(1); this.loadOrders(); }
  protected clearFilters(): void { this.filterForm.reset({ orderId: '', userId: '', receiverPhone: '', trackingCode: '', status: 'all', refund: 'all', fromDate: '', toDate: '' }); this.currentPage.set(1); this.loadOrders(); }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.isLoading()) return; this.currentPage.set(page); this.loadOrders(); }

  protected loadOrders(): void {
    const requestId = ++this.requestNumber;
    const value = this.filterForm.getRawValue();
    const orderId = Number(value.orderId);
    const userId = Number(value.userId);
    const query: OrdersQuery = {
      page: this.currentPage(),
      pageSize: 20,
      ...(value.status !== 'all' ? { status: value.status as OrderStatus } : {}),
      ...(value.refund !== 'all' ? { refundRequired: value.refund === 'yes' } : {}),
      ...(Number.isInteger(orderId) && orderId > 0 ? { orderId } : {}),
      ...(Number.isInteger(userId) && userId > 0 ? { userId } : {}),
      receiverPhone: value.receiverPhone.trim(),
      trackingCode: value.trackingCode.trim(),
      ...(value.fromDate ? { from: this.dateBoundary(value.fromDate, false) } : {}),
      ...(value.toDate ? { to: this.dateBoundary(value.toDate, true) } : {}),
    };
    if (value.fromDate && value.toDate && value.fromDate > value.toDate) {
      this.isLoading.set(false);
      this.pageError.set('تاریخ شروع نمی‌تواند بعد از تاریخ پایان باشد.');
      return;
    }
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getPaged(query).subscribe({
      next: (result) => {
        if (requestId !== this.requestNumber) return;
        this.orders.set(result.items);
        this.totalCount.set(result.totalCount);
        this.totalPages.set(Math.max(1, result.totalPages));
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        if (requestId !== this.requestNumber) return;
        this.isLoading.set(false);
        this.pageError.set(this.errorMessage(error, 'دریافت سفارشات انجام نشد.'));
      },
    });
  }

  protected openOrder(order: OrderListItem): void {
    if (this.detailLoadingId() !== null || this.selectedOrder()) return;
    this.detailLoadingId.set(order.id);
    this.detailError.set('');
    this.api.getById(order.id).subscribe({
      next: (details) => {
        this.detailLoadingId.set(null);
        this.selectedOrder.set(details);
        this.trackingDraft.set(details.trackingCode ?? '');
        this.refundReference.set('');
        this.statusForm.reset({ status: details.status, trackingCode: details.trackingCode ?? '', note: '' });
      },
      error: (error: unknown) => {
        this.detailLoadingId.set(null);
        this.pageError.set(this.errorMessage(error, 'دریافت جزئیات سفارش انجام نشد.'));
      },
    });
  }

  protected allowedStatuses(): { value: OrderStatus; label: string }[] { return this.statusOptions; }

  protected changeStatus(): void {
    const order = this.selectedOrder();
    if (!order || this.savingStatus()) return;
    const value = this.statusForm.getRawValue();
    this.savingStatus.set(true);
    this.detailError.set('');
    this.api.changeStatus(order.id, {
      status: value.status,
      trackingCode: value.trackingCode.trim() || null,
      note: value.note.trim() || null,
      rowVersion: order.rowVersion,
    }).subscribe({
      next: (updated) => {
        this.savingStatus.set(false);
        this.updateSelectedOrder(updated);
        this.loadOrders();
      },
      error: (error: unknown) => {
        this.savingStatus.set(false);
        this.detailError.set(this.errorMessage(error, 'تغییر وضعیت سفارش انجام نشد.'));
      },
    });
  }

  protected saveTrackingCode(): void {
    const order = this.selectedOrder();
    const code = this.trackingDraft().trim();
    if (!order || this.savingTracking() || code === order.trackingCode) return;
    this.savingTracking.set(true);
    this.detailError.set('');
    this.api.editTrackingCode(order.id, { trackingCode: code, rowVersion: order.rowVersion }).subscribe({
      next: (updated) => { this.savingTracking.set(false); this.updateSelectedOrder(updated); this.loadOrders(); },
      error: (error: unknown) => { this.savingTracking.set(false); this.detailError.set(this.errorMessage(error, 'اصلاح کد رهگیری انجام نشد.')); },
    });
  }

  protected markRefunded(payment: Payment): void {
    const order = this.selectedOrder();
    const reference = this.refundReference().trim();
    if (!order || this.refundBusyPaymentId() !== null) return;
    this.refundBusyPaymentId.set(payment.id);
    this.detailError.set('');
    this.api.markRefunded(order.id, payment.id, { reference }).subscribe({
      next: (updated) => { this.refundBusyPaymentId.set(null); this.updateSelectedOrder(updated); this.refundReference.set(''); this.loadOrders(); },
      error: (error: unknown) => { this.refundBusyPaymentId.set(null); this.detailError.set(this.errorMessage(error, 'ثبت بازگشت وجه انجام نشد.')); },
    });
  }

  private updateSelectedOrder(order: OrderDetails): void {
    this.selectedOrder.set(order);
    this.trackingDraft.set(order.trackingCode ?? '');
    this.statusForm.reset({ status: order.status, trackingCode: order.trackingCode ?? '', note: '' });
  }

  protected isOrderBusy(): boolean {
    return this.savingStatus() || this.savingTracking() || this.refundBusyPaymentId() !== null;
  }

  protected closeOrder(): void {
    if (this.isOrderBusy()) return;
    this.selectedOrder.set(null);
    this.detailError.set('');
  }

  protected statusLabel(status: OrderStatus): string {
    return this.statusOptions.find((item) => item.value === status)?.label ?? status;
  }

  protected paymentLabel(status: Payment['status']): string {
    const labels: Record<Payment['status'], string> = {
      Pending: 'در انتظار پرداخت',
      Succeeded: 'موفق',
      Failed: 'ناموفق',
      RefundRequired: 'نیازمند بازگشت وجه',
      Refunded: 'بازگشت وجه‌شده',
    };
    return labels[status];
  }

  protected statusClass(status: OrderStatus): string {
    if (status === 'Delivered' || status === 'Paid') return 'bg-emerald-50 text-emerald-700';
    if (status === 'Cancelled' || status === 'Expired') return 'bg-slate-100 text-slate-600';
    if (status === 'Shipped') return 'bg-sky-50 text-sky-700';
    if (status === 'PendingPayment') return 'bg-amber-50 text-amber-700';
    return 'bg-indigo-50 text-indigo-700';
  }

  private dateBoundary(value: string, endOfDay: boolean): string {
    const [year, month, day] = value.split('-').map(Number);
    const date = endOfDay
      ? new Date(year, month - 1, day, 23, 59, 59, 999)
      : new Date(year, month - 1, day, 0, 0, 0, 0);
    return date.toISOString();
  }

  protected formatMoney(value: number): string {
    return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value);
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'حساب شما مجوز مشاهده یا مدیریت سفارش‌ها را ندارد.';
      if (error.status === 409) return error.error?.detail ?? 'وضعیت یا اطلاعات سفارش هم‌زمان تغییر کرده است؛ جزئیات را تازه‌سازی کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
