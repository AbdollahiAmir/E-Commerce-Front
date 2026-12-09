import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CustomerOrdersApiService } from '../../../../../admin/src/app/core/customer/customer-orders-api.service';
import { OrderListItem, OrderStatus } from '../../../../../admin/src/app/core/orders/orders.models';

@Component({
  selector: 'app-customer-orders-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section><div class="mb-6"><p class="text-sm font-semibold text-indigo-600">حساب مشتری</p><h1 class="mt-2 text-2xl font-bold text-slate-900">سفارش‌های من</h1></div>
      @if (pageError()) { <p role="alert" class="mb-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</p> }
      <form [formGroup]="filterForm" (ngSubmit)="applyFilter()" class="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4"><label class="block min-w-48 flex-1 text-xs font-semibold text-slate-500">وضعیت سفارش<select formControlName="status" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"><option value="all">همه سفارش‌ها</option>@for (item of statuses; track item.value) { <option [value]="item.value">{{ item.label }}</option> }</select></label><button type="submit" [disabled]="isLoading()" class="h-10 rounded-lg bg-indigo-600 px-5 text-xs font-bold text-white disabled:opacity-40">فیلتر</button></form>
      @if (isLoading()) { <p class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت سفارش‌ها...</p> }
      @else if (orders().length) { <div class="space-y-3">@for (order of orders(); track order.id) { <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div class="flex flex-wrap items-start justify-between gap-3"><div><p class="font-bold text-slate-900">سفارش #{{ order.id.toLocaleString('fa-IR') }}</p><p class="mt-1 text-xs text-slate-500">{{ formatDate(order.createdAt) }} · {{ order.itemCount }} قلم</p></div><span [class]="statusClass(order.status)" class="rounded-full px-3 py-1 text-xs font-semibold">{{ statusLabel(order.status) }}</span></div><div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4"><div><p class="text-[11px] text-slate-400">مبلغ سفارش</p><p class="mt-1 font-bold text-slate-800">{{ formatMoney(order.total) }}</p>@if (order.refundRequired) { <p class="mt-1 text-xs font-semibold text-rose-600">بازگشت وجه در انتظار ثبت</p> }</div><a [routerLink]="['/account/orders', order.id]" class="rounded-lg border border-indigo-200 px-4 py-2 text-xs font-semibold text-indigo-700">جزئیات سفارش</a></div></article> }</div><div class="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3"><span class="text-xs text-slate-500">صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">قبلی</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">بعدی</button></div></div> }
      @else { <div class="rounded-2xl border border-slate-200 bg-white p-12 text-center"><h2 class="font-bold text-slate-900">هنوز سفارشی ثبت نکرده‌اید</h2><p class="mt-2 text-sm text-slate-500">پس از ثبت سفارش، وضعیت آن را در این بخش می‌بینید.</p></div> }
    </section>
  `,
})
export class CustomerOrdersPage {
  private readonly api = inject(CustomerOrdersApiService);
  private requestNumber = 0;
  protected readonly filterForm = new FormGroup({ status: new FormControl('all', { nonNullable: true }) });
  protected readonly orders = signal<OrderListItem[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly statuses: { value: OrderStatus; label: string }[] = [
    { value: 'PendingPayment', label: 'در انتظار پرداخت' }, { value: 'Paid', label: 'پرداخت‌شده' }, { value: 'Processing', label: 'در حال پردازش' }, { value: 'Shipped', label: 'ارسال‌شده' }, { value: 'Delivered', label: 'تحویل‌شده' }, { value: 'Cancelled', label: 'لغوشده' }, { value: 'Expired', label: 'منقضی‌شده' },
  ];

  constructor() { this.loadOrders(); }
  protected applyFilter(): void { this.currentPage.set(1); this.loadOrders(); }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.isLoading()) return; this.currentPage.set(page); this.loadOrders(); }

  private loadOrders(): void {
    const requestId = ++this.requestNumber;
    const status = this.filterForm.controls.status.value;
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getPaged(this.currentPage(), 20, status === 'all' ? undefined : status as OrderStatus).subscribe({
      next: (result) => { if (requestId !== this.requestNumber) return; this.orders.set(result.items); this.totalPages.set(Math.max(1, result.totalPages)); this.isLoading.set(false); },
      error: (error: unknown) => { if (requestId !== this.requestNumber) return; this.isLoading.set(false); this.pageError.set(this.errorMessage(error)); },
    });
  }

  protected statusLabel(status: OrderStatus): string { return this.statuses.find((item) => item.value === status)?.label ?? status; }
  protected statusClass(status: OrderStatus): string { if (status === 'Delivered' || status === 'Paid') return 'bg-emerald-50 text-emerald-700'; if (status === 'Cancelled' || status === 'Expired') return 'bg-slate-100 text-slate-600'; if (status === 'PendingPayment') return 'bg-amber-50 text-amber-700'; if (status === 'Shipped') return 'bg-sky-50 text-sky-700'; return 'bg-indigo-50 text-indigo-700'; }
  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(date); }
  private errorMessage(error: unknown): string { if (error instanceof HttpErrorResponse) { if (error.status === 403) return 'این بخش فقط برای حساب مشتری در دسترس است.'; const message = error.error?.detail ?? error.error?.message; if (typeof message === 'string') return message; if (error.status === 0) return 'ارتباط با API برقرار نشد.'; } return 'دریافت سفارش‌ها انجام نشد.'; }
}
