import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CustomerReturnsApiService } from '../../../../../admin/src/app/core/customer/customer-returns-api.service';
import { ReturnDetails, ReturnListItem, ReturnStatus } from '../../../../../admin/src/app/core/orders/returns.models';

@Component({
  selector: 'app-customer-returns-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section>
      <div class="mb-6"><p class="text-sm font-semibold text-indigo-600">حساب مشتری</p><h1 class="mt-2 text-2xl font-bold text-slate-900">مرجوعی‌های من</h1><p class="mt-2 text-sm text-slate-500">وضعیت درخواست‌های مرجوعی و بازگشت وجه را پیگیری کنید.</p></div>
      @if (pageError()) { <p role="alert" class="mb-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</p> }
      <form [formGroup]="filterForm" (ngSubmit)="applyFilter()" class="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <label class="block min-w-48 flex-1 text-xs font-semibold text-slate-500">وضعیت درخواست
          <select formControlName="status" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal">
            <option value="all">همه</option>
            @for (item of statuses; track item.value) { <option [value]="item.value">{{ item.label }}</option> }
          </select>
        </label>
        <button type="submit" [disabled]="isLoading()" class="h-10 rounded-lg bg-indigo-600 px-5 text-xs font-bold text-white disabled:opacity-40">فیلتر</button>
        <a routerLink="/account/orders" class="h-10 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600">مشاهده سفارش‌ها</a>
      </form>
      @if (isLoading()) { <p class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت درخواست‌ها...</p> }
      @else if (returns().length) {
        <div class="space-y-3">
          @for (item of returns(); track item.id) {
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div><p class="font-bold text-slate-900">درخواست #{{ item.id }}</p><p class="mt-1 text-xs text-slate-500">سفارش #{{ item.orderId }} · {{ item.itemCount }} قلم · {{ formatDate(item.createdAt) }}</p></div>
                <span [class]="statusClass(item.status)" class="rounded-full px-3 py-1 text-xs font-semibold">{{ statusLabel(item.status) }}</span>
              </div>
              <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span class="text-xs text-slate-500">مبلغ بازگشت: {{ item.refundAmount === null ? 'در انتظار بررسی' : formatMoney(item.refundAmount) }}</span>
                <button type="button" (click)="openReturn(item)" [disabled]="detailLoadingId() !== null" class="rounded-lg border border-indigo-200 px-4 py-2 text-xs font-semibold text-indigo-700 disabled:opacity-40">{{ detailLoadingId() === item.id ? 'در حال دریافت...' : 'جزئیات' }}</button>
              </div>
            </article>
          }
        </div>
        <div class="mt-5 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
          <span class="text-xs text-slate-500">صفحه {{ currentPage() }} از {{ totalPages() }}</span>
          <div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">قبلی</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">بعدی</button></div>
        </div>
      } @else {
        <div class="rounded-2xl border border-slate-200 bg-white p-12 text-center"><h2 class="font-bold text-slate-900">درخواست مرجوعی ندارید</h2><p class="mt-2 text-sm text-slate-500">اگر سفارشی تحویل گرفته‌اید و در مهلت مجاز هستید، از جزئیات سفارش درخواست ثبت کنید.</p></div>
      }
      @if (selectedReturn(); as item) {
        <div class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="جزئیات درخواست مرجوعی">
          <section class="my-6 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div class="flex items-center justify-between gap-3"><div><h2 class="font-bold text-slate-900">درخواست #{{ item.id }}</h2><p class="mt-1 text-xs text-slate-500">سفارش #{{ item.orderId }}</p></div><div class="flex items-center gap-2"><span [class]="statusClass(item.status)" class="rounded-full px-3 py-1 text-xs font-semibold">{{ statusLabel(item.status) }}</span><button type="button" (click)="selectedReturn.set(null)" [disabled]="busyId() === item.id" class="rounded-lg border border-slate-200 px-3 py-2 text-sm">بستن</button></div></div>
            @if (detailError()) { <p role="alert" class="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{{ detailError() }}</p> }
            <div class="mt-4 rounded-xl bg-slate-50 p-4"><p class="text-xs font-semibold text-slate-500">دلیل مرجوعی</p><p class="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">{{ item.reason }}</p>@if (item.adminNote) { <p class="mt-3 border-t border-slate-200 pt-3 text-xs leading-6 text-slate-500">یادداشت پشتیبانی: {{ item.adminNote }}</p> }</div>
            <div class="mt-4 divide-y divide-slate-100">
              @for (line of item.items; track line.orderItemId) {
                <div class="flex items-center justify-between gap-3 py-3"><div><p class="text-sm font-semibold text-slate-800">{{ line.productName }}</p><p class="mt-1 text-[11px] text-slate-400" dir="ltr">{{ line.sku }}{{ line.variantTitle ? ' · ' + line.variantTitle : '' }}</p></div><div class="text-left text-xs"><p class="font-semibold">{{ line.quantity }} عدد</p><p class="mt-1 text-slate-400">{{ formatMoney(line.netValue) }}</p></div></div>
              }
            </div>
            <div class="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm"><div><p class="text-xs text-slate-400">مبلغ اقلام</p><p class="mt-1 font-semibold">{{ formatMoney(item.itemsValue) }}</p></div><div><p class="text-xs text-slate-400">مبلغ بازپرداخت</p><p class="mt-1 font-semibold">{{ item.refundAmount === null ? 'در انتظار بررسی' : formatMoney(item.refundAmount) }}</p></div></div>
            @if (item.status === 'Requested') { <button type="button" (click)="cancelReturn(item)" [disabled]="busyId() !== null" class="mt-4 rounded-lg border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-600 disabled:opacity-40">{{ busyId() === item.id ? 'در حال لغو...' : 'لغو درخواست مرجوعی' }}</button> }
          </section>
        </div>
      }
    </section>
  `,
})
export class CustomerReturnsPage {
  private readonly api = inject(CustomerReturnsApiService);
  private requestNumber = 0;
  protected readonly filterForm = new FormGroup({ status: new FormControl('all', { nonNullable: true }) });
  protected readonly returns = signal<ReturnListItem[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly detailLoadingId = signal<number | null>(null);
  protected readonly selectedReturn = signal<ReturnDetails | null>(null);
  protected readonly detailError = signal('');
  protected readonly busyId = signal<number | null>(null);
  protected readonly statuses: { value: ReturnStatus; label: string }[] = [
    { value: 'Requested', label: 'در انتظار بررسی' }, { value: 'Approved', label: 'تأییدشده' }, { value: 'Rejected', label: 'ردشده' }, { value: 'Received', label: 'دریافت‌شده' }, { value: 'Refunded', label: 'بازپرداخت‌شده' }, { value: 'Cancelled', label: 'لغوشده' },
  ];

  constructor() { this.loadReturns(); }
  protected applyFilter(): void { this.currentPage.set(1); this.loadReturns(); }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.isLoading()) return; this.currentPage.set(page); this.loadReturns(); }

  private loadReturns(): void {
    const requestId = ++this.requestNumber;
    const status = this.filterForm.controls.status.value;
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getPaged(this.currentPage(), 20, status === 'all' ? undefined : status as ReturnStatus).subscribe({
      next: (result) => { if (requestId !== this.requestNumber) return; this.returns.set(result.items); this.totalPages.set(Math.max(1, result.totalPages)); this.isLoading.set(false); },
      error: (error: unknown) => { if (requestId !== this.requestNumber) return; this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت مرجوعی‌ها انجام نشد.')); },
    });
  }

  protected openReturn(item: ReturnListItem): void {
    if (this.detailLoadingId() !== null || this.selectedReturn()) return;
    this.detailLoadingId.set(item.id);
    this.api.getById(item.id).subscribe({
      next: (details) => { this.detailLoadingId.set(null); this.selectedReturn.set(details); this.detailError.set(''); },
      error: (error: unknown) => { this.detailLoadingId.set(null); this.pageError.set(this.errorMessage(error, 'دریافت جزئیات مرجوعی انجام نشد.')); },
    });
  }

  protected cancelReturn(item: ReturnDetails): void {
    if (this.busyId() !== null) return;
    this.busyId.set(item.id);
    this.api.cancel(item.id).subscribe({
      next: (updated) => { this.busyId.set(null); this.selectedReturn.set(updated); this.loadReturns(); },
      error: (error: unknown) => { this.busyId.set(null); this.detailError.set(this.errorMessage(error, 'لغو درخواست مرجوعی انجام نشد.')); },
    });
  }

  protected statusLabel(status: ReturnStatus): string { return this.statuses.find((item) => item.value === status)?.label ?? status; }
  protected statusClass(status: ReturnStatus): string { if (status === 'Refunded') return 'bg-emerald-50 text-emerald-700'; if (status === 'Rejected' || status === 'Cancelled') return 'bg-slate-100 text-slate-600'; if (status === 'Requested') return 'bg-amber-50 text-amber-700'; return 'bg-indigo-50 text-indigo-700'; }
  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(date); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'این بخش فقط برای حساب مشتری در دسترس است.';
      if (error.status === 409) return error.error?.detail ?? 'وضعیت درخواست تغییر کرده است.';
      const message = error.error?.detail ?? error.error?.message;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با API برقرار نشد.';
    }
    return fallback;
  }
}
