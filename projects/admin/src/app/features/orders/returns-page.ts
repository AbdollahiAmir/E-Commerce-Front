import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ReturnsApiService } from '../../core/orders/returns-api.service';
import { ReturnDetails, ReturnListItem, ReturnStatus } from '../../core/orders/returns.models';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
@Component({
  selector: 'app-returns-page',
  imports: [ReactiveFormsModule, HasPermissionDirective],
  template: `
    <section>
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p class="text-sm font-semibold text-indigo-600">خدمات پس از فروش</p><h1 class="mt-2 text-2xl font-bold text-slate-900">درخواست‌های مرجوعی</h1><p class="mt-2 text-sm leading-7 text-slate-500">درخواست‌ها را بررسی کنید، کالای مرجوعی را دریافت و بازگشت وجه را ثبت کنید.</p></div><button type="button" (click)="loadReturns()" [disabled]="isLoading()" class="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 disabled:opacity-50">تازه‌سازی</button></div>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ pageError() }}</div> }
      <section class="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="border-b border-slate-100 px-5 py-4"><h2 class="text-sm font-bold text-slate-800">فیلتر درخواست‌های مرجوعی</h2><p class="mt-1 text-xs text-slate-400">جست‌وجو بر اساس شماره سفارش، شناسه کاربر یا وضعیت درخواست</p></div>
        <form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="p-5">
          <div class="grid gap-x-4 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
            <label class="block min-w-0 text-xs font-semibold text-slate-600">شماره سفارش<input formControlName="orderId" type="number" min="1" step="1" inputmode="numeric" placeholder="شماره سفارش" class="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal" dir="ltr"></label>
            <label class="block min-w-0 text-xs font-semibold text-slate-600">شناسه کاربر<input formControlName="userId" type="number" min="1" step="1" inputmode="numeric" placeholder="شناسه مشتری" class="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal" dir="ltr"></label>
            <label class="block min-w-0 text-xs font-semibold text-slate-600">وضعیت درخواست<select formControlName="status" class="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="all">همه وضعیت‌ها</option>@for (item of statusOptions; track item.value) { <option [value]="item.value">{{ item.label }}</option> }</select></label>
          </div>
          <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4"><p class="text-xs text-slate-400">فیلترها را می‌توانید با هم ترکیب کنید.</p><div class="flex w-full gap-2 sm:w-auto"><button type="submit" [disabled]="isLoading()" class="h-10 flex-1 rounded-lg bg-indigo-600 px-6 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none">اعمال فیلترها</button><button type="button" (click)="clearFilters()" [disabled]="isLoading()" class="h-10 rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">پاک‌کردن</button></div></div>
        </form>
      </section>

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div class="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 class="font-bold text-slate-900">فهرست مرجوعی‌ها</h2><span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} درخواست</span></div>
        @if (isLoading()) { <div class="p-6 text-sm text-slate-500">در حال دریافت درخواست‌ها...</div> }
        @else if (pageError()) { <div class="px-5 py-12 text-center"><button type="button" (click)="loadReturns()" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">تلاش دوباره</button></div> }
        @else if (returns().length) {
          <div class="hidden overflow-x-auto md:block"><table class="w-full min-w-[700px] text-right"><thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-5 py-4">درخواست</th><th class="px-4 py-4">شماره سفارش</th><th class="px-4 py-4">کاربر</th><th class="px-4 py-4">تعداد اقلام</th><th class="px-4 py-4">مبلغ بازگشتی</th><th class="px-4 py-4">وضعیت</th><th class="px-5 py-4">جزئیات</th></tr></thead><tbody class="divide-y divide-slate-100">@for (item of returns(); track item.id) { <tr><td class="px-5 py-4"><p class="text-sm font-bold text-slate-800">#{{ item.id }}</p><p class="mt-1 text-[11px] text-slate-400">{{ formatDate(item.createdAt) }}</p></td><td class="px-4 py-4 text-sm text-slate-700">#{{ item.orderId }}</td><td class="px-4 py-4 text-sm text-slate-600">{{ item.userId }}</td><td class="px-4 py-4 text-sm text-slate-600">{{ item.itemCount }}</td><td class="px-4 py-4 text-sm text-slate-600">{{ item.refundAmount === null ? '—' : formatMoney(item.refundAmount) }}</td><td class="px-4 py-4"><span [class]="statusClass(item.status)" class="rounded-full px-3 py-1 text-xs font-semibold">{{ statusLabel(item.status) }}</span></td><td class="px-5 py-4"><button type="button" (click)="openReturn(item)" [disabled]="detailLoadingId() !== null" class="rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 disabled:opacity-40">{{ detailLoadingId() === item.id ? 'در حال دریافت...' : 'بررسی درخواست' }}</button></td></tr> }</tbody></table></div>
          <div class="space-y-3 p-4 md:hidden">@for (item of returns(); track item.id) { <article class="rounded-xl border border-slate-100 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-800">درخواست #{{ item.id }}</p><p class="mt-1 text-xs text-slate-500">سفارش #{{ item.orderId }} · کاربر {{ item.userId }}</p></div><span [class]="statusClass(item.status)" class="rounded-full px-2.5 py-1 text-[11px] font-semibold">{{ statusLabel(item.status) }}</span></div><div class="mt-3 flex justify-between border-t border-slate-100 pt-3 text-xs"><span class="text-slate-500">{{ item.itemCount }} قلم</span><span class="font-semibold">{{ item.refundAmount === null ? 'مبلغ نامشخص' : formatMoney(item.refundAmount) }}</span></div><button type="button" (click)="openReturn(item)" [disabled]="detailLoadingId() !== null" class="mt-3 w-full rounded-lg border border-indigo-200 px-3 py-2.5 text-xs font-semibold text-indigo-700 disabled:opacity-40">بررسی درخواست</button></article> }</div>
          <div class="flex items-center justify-between border-t border-slate-100 px-5 py-4"><span class="text-xs text-slate-500">صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button></div></div>
        } @else { <div class="px-5 py-16 text-center"><h3 class="font-bold text-slate-900">درخواستی پیدا نشد</h3><p class="mt-2 text-sm text-slate-500">فیلترها را تغییر دهید یا پاک کنید.</p></div> }
      </section>

      @if (selectedReturn(); as item) {
        <div class="fixed inset-0 z-[75] overflow-y-auto bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="بررسی درخواست مرجوعی"><section class="mx-auto my-4 max-w-4xl rounded-2xl bg-white p-5 shadow-xl sm:p-7">
          <div class="flex items-start justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">درخواست مرجوعی #{{ item.id }}</p><h2 class="mt-1 text-xl font-bold text-slate-900">سفارش #{{ item.orderId }}</h2><p class="mt-1 text-xs text-slate-500">کاربر {{ item.userId }} · {{ formatDate(item.createdAt) }}</p></div><div class="flex items-center gap-2"><span [class]="statusClass(item.status)" class="rounded-full px-3 py-1 text-xs font-semibold">{{ statusLabel(item.status) }}</span><button type="button" (click)="closeDetail()" [disabled]="actionBusy() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">بستن</button></div></div>
          @if (detailError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm leading-6 text-rose-700">{{ detailError() }}</p> }
          <div class="mt-5 grid gap-3 sm:grid-cols-3"><div class="rounded-xl bg-slate-50 p-3"><p class="text-xs text-slate-500">ارزش اقلام مرجوعی</p><p class="mt-1 font-bold text-slate-800">{{ formatMoney(item.itemsValue) }}</p></div><div class="rounded-xl bg-slate-50 p-3"><p class="text-xs text-slate-500">هزینه ارسال سفارش</p><p class="mt-1 font-bold text-slate-800">{{ formatMoney(item.shippingCost) }}</p></div><div class="rounded-xl bg-slate-50 p-3"><p class="text-xs text-slate-500">حداکثر مبلغ قابل بازگشت</p><p class="mt-1 font-bold text-slate-800">{{ item.maxRefundAmount === null ? 'پس از دریافت کالا محاسبه می‌شود' : formatMoney(item.maxRefundAmount) }}</p></div></div>
          <section class="mt-5 rounded-xl border border-slate-200 p-4"><h3 class="font-bold text-slate-800">دلیل مرجوعی</h3><p class="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">{{ item.reason }}</p>@if (item.adminNote) { <div class="mt-3 rounded-lg bg-amber-50 p-3"><p class="text-xs font-semibold text-amber-800">یادداشت مدیر</p><p class="mt-1 text-sm leading-6 text-amber-900">{{ item.adminNote }}</p></div> }</section>
          <section class="mt-5 overflow-hidden rounded-xl border border-slate-200"><div class="border-b border-slate-100 px-4 py-3"><h3 class="font-bold text-slate-800">اقلام درخواست</h3><p class="mt-1 text-xs text-slate-500">در مرحله دریافت، مشخص کنید کدام اقلام قابل بازگشت به موجودی هستند.</p></div><div class="divide-y divide-slate-100">@for (line of item.items; track line.orderItemId) { <label *appHasPermission="'orders.manage'" class="flex items-center gap-3 px-4 py-3"><input type="checkbox" [checked]="selectedRestockIds().includes(line.orderItemId)" [disabled]="item.status !== 'Approved' || line.restocked || actionBusy() !== null" (change)="toggleRestock(line.orderItemId, $any($event.target).checked)" class="size-4 accent-indigo-600"><span class="min-w-0 flex-1"><span class="block text-sm font-semibold text-slate-800">{{ line.productName }}</span><span class="mt-1 block text-[11px] text-slate-400" dir="ltr">{{ line.sku }}{{ line.variantTitle ? ' · ' + line.variantTitle : '' }}</span></span><span class="text-left text-xs"><span class="block font-semibold text-slate-700">{{ line.quantity }} عدد</span><span class="mt-1 block text-slate-400">{{ formatMoney(line.netValue) }}</span>@if (line.restocked) { <span class="mt-1 block text-emerald-700">به موجودی برگشته</span> }</span></label> }</div></section>

          @if (item.reviewedAt || item.receivedAt || item.refundedAt || item.closedAt) {
            <section class="mt-5 rounded-xl border border-slate-200 p-4">
              <h3 class="font-bold text-slate-800">سوابق رسیدگی</h3>
              <ol class="mt-3 grid gap-3 sm:grid-cols-2">
                @if (item.reviewedAt) { <li class="rounded-lg bg-slate-50 p-3"><p class="text-xs font-semibold text-slate-700">بررسی درخواست</p><p class="mt-1 text-xs text-slate-500">{{ item.reviewedByName || 'مدیر' }} · {{ formatDate(item.reviewedAt) }}</p></li> }
                @if (item.receivedAt) { <li class="rounded-lg bg-slate-50 p-3"><p class="text-xs font-semibold text-slate-700">دریافت کالا</p><p class="mt-1 text-xs text-slate-500">{{ item.receivedByName || 'مدیر' }} · {{ formatDate(item.receivedAt) }}</p></li> }
                @if (item.refundedAt) { <li class="rounded-lg bg-slate-50 p-3"><p class="text-xs font-semibold text-slate-700">ثبت بازگشت وجه</p><p class="mt-1 text-xs text-slate-500">{{ item.refundedByName || 'مدیر' }} · {{ formatDate(item.refundedAt) }}</p><p class="mt-1 text-xs text-slate-500">شماره پیگیری: {{ item.refundReference || '—' }}</p></li> }
                @if (item.closedAt) { <li class="rounded-lg bg-slate-50 p-3"><p class="text-xs font-semibold text-slate-700">بستن درخواست</p><p class="mt-1 text-xs text-slate-500">{{ item.closedByName || 'مدیر' }} · {{ formatDate(item.closedAt) }}</p></li> }
              </ol>
            </section>
          }
          <section class="mt-5 rounded-xl border border-slate-200 p-4"><h3 class="font-bold text-slate-800">اقدامات مدیریتی</h3>
            @if (item.status === 'Requested') {
              <label *appHasPermission="'orders.manage'" class="mt-3 block text-xs font-semibold text-slate-600">یادداشت بررسی (اختیاری)<textarea [value]="actionNote()" (input)="actionNote.set($any($event.target).value)" maxlength="500" rows="2" placeholder="حداکثر ۵۰۰ نویسه" class="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm font-normal"></textarea><p class="mt-1 text-left text-[11px] text-slate-400">{{ actionNote().length }}/۵۰۰</p></label>
              <div class="mt-3 flex flex-wrap gap-2"><button *appHasPermission="'orders.manage'" type="button" (click)="approve()" [disabled]="actionBusy() !== null" class="rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40">{{ actionBusy() === 'approve' ? 'در حال تأیید...' : 'تأیید درخواست' }}</button><button *appHasPermission="'orders.manage'" type="button" (click)="reject()" [disabled]="actionBusy() !== null || !isActionNoteValid()" class="rounded-lg bg-rose-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40">{{ actionBusy() === 'reject' ? 'در حال رد...' : 'رد درخواست' }}</button></div>
            } @else if (item.status === 'Approved') {
              <p class="mt-2 text-xs leading-6 text-slate-500">پس از بررسی کالاهای دریافتی، اقلام سالم و قابل فروش را برای بازگشت به موجودی انتخاب کنید.</p><div class="mt-3 flex flex-wrap gap-2"><button *appHasPermission="'orders.manage'" type="button" (click)="receive()" [disabled]="actionBusy() !== null" class="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40">{{ actionBusy() === 'receive' ? 'در حال ثبت دریافت...' : 'ثبت دریافت کالا' }}</button><button *appHasPermission="'orders.manage'" type="button" (click)="closeReturn()" [disabled]="actionBusy() !== null || !isActionNoteValid()" class="rounded-lg border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700 disabled:opacity-40">بستن درخواست</button></div><label *appHasPermission="'orders.manage'" class="mt-3 block text-xs font-semibold text-slate-600">دلیل بستن درخواست (در صورت انصراف)<textarea [value]="actionNote()" (input)="actionNote.set($any($event.target).value)" maxlength="500" rows="2" placeholder="حداکثر ۵۰۰ نویسه" class="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm font-normal"></textarea><p class="mt-1 text-left text-[11px] text-slate-400">{{ actionNote().length }}/۵۰۰</p></label>
            } @else if (item.status === 'Received') {
              <p class="mt-2 text-xs leading-6 text-slate-500">مبلغ بازگشت وجه و شماره پیگیری را وارد کنید.</p><div *appHasPermission="'orders.manage'" class="mt-3 grid gap-3 sm:grid-cols-2"><label class="block text-xs font-semibold text-slate-600">مبلغ بازگشت وجه<input [value]="refundAmount()" (input)="refundAmount.set($any($event.target).value)" type="number" min="0.01" [max]="item.maxRefundAmount ?? undefined" step="0.01" inputmode="decimal" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal" dir="ltr"></label><label class="block text-xs font-semibold text-slate-600">شماره پیگیری بازگشت وجه<input [value]="refundReference()" (input)="refundReference.set($any($event.target).value)" maxlength="100" placeholder="حداکثر ۱۰۰ نویسه" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal" dir="ltr"></label></div><button *appHasPermission="'orders.manage'" type="button" (click)="refund()" [disabled]="actionBusy() !== null || !isRefundValid(item.maxRefundAmount)" class="mt-3 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40">{{ actionBusy() === 'refund' ? 'در حال ثبت بازگشت...' : 'ثبت بازگشت وجه' }}</button>
            } @else {
              <p class="mt-2 text-sm text-slate-500">این درخواست در وضعیت نهایی قرار دارد و اقدام دیگری برای آن در دسترس نیست.</p>
            }
          </section>
        </section></div>
      }
    </section>
  `,
})
export class ReturnsPage {
  private readonly api = inject(ReturnsApiService);
  private requestNumber = 0;

  protected readonly filterForm = new FormGroup({
    orderId: new FormControl('', { nonNullable: true }),
    userId: new FormControl('', { nonNullable: true }),
    status: new FormControl('all', { nonNullable: true }),
  });
  protected readonly returns = signal<ReturnListItem[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly selectedReturn = signal<ReturnDetails | null>(null);
  protected readonly detailLoadingId = signal<number | null>(null);
  protected readonly detailError = signal('');
  protected readonly actionBusy = signal<string | null>(null);
  protected readonly actionNote = signal('');
  protected readonly selectedRestockIds = signal<number[]>([]);
  protected readonly refundAmount = signal('');
  protected readonly refundReference = signal('');
  protected readonly statusOptions: { value: ReturnStatus; label: string }[] = [
    { value: 'Requested', label: 'درخواست‌شده' },
    { value: 'Approved', label: 'تأییدشده' },
    { value: 'Rejected', label: 'ردشده' },
    { value: 'Received', label: 'دریافت‌شده' },
    { value: 'Refunded', label: 'بازگشت وجه‌شده' },
    { value: 'Cancelled', label: 'بسته‌شده' },
  ];

  constructor() { this.loadReturns(); }

  protected applyFilters(): void { this.currentPage.set(1); this.loadReturns(); }
  protected clearFilters(): void { this.filterForm.reset({ orderId: '', userId: '', status: 'all' }); this.currentPage.set(1); this.loadReturns(); }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.isLoading()) return; this.currentPage.set(page); this.loadReturns(); }

  protected loadReturns(): void {
    const requestId = ++this.requestNumber;
    const value = this.filterForm.getRawValue();
    const orderId = Number(value.orderId);
    const userId = Number(value.userId);
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getPaged(this.currentPage(), 20, value.status === 'all' ? undefined : value.status as ReturnStatus, Number.isInteger(orderId) && orderId > 0 ? orderId : undefined, Number.isInteger(userId) && userId > 0 ? userId : undefined).subscribe({
      next: (result) => {
        if (requestId !== this.requestNumber) return;
        this.returns.set(result.items);
        this.totalCount.set(result.totalCount);
        this.totalPages.set(Math.max(1, result.totalPages));
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        if (requestId !== this.requestNumber) return;
        this.isLoading.set(false);
        this.pageError.set(this.errorMessage(error, 'دریافت درخواست‌های مرجوعی انجام نشد.'));
      },
    });
  }

  protected openReturn(item: ReturnListItem): void {
    if (this.detailLoadingId() !== null || this.selectedReturn()) return;
    this.detailLoadingId.set(item.id);
    this.detailError.set('');
    this.api.getById(item.id).subscribe({
      next: (details) => {
        this.detailLoadingId.set(null);
        this.selectedReturn.set(details);
        this.actionNote.set('');
        this.selectedRestockIds.set([]);
        this.refundAmount.set(details.maxRefundAmount?.toString() ?? '');
        this.refundReference.set('');
      },
      error: (error: unknown) => { this.detailLoadingId.set(null); this.pageError.set(this.errorMessage(error, 'دریافت جزئیات مرجوعی انجام نشد.')); },
    });
  }

  protected toggleRestock(id: number, checked: boolean): void {
    if (this.actionBusy() !== null) return;
    this.selectedRestockIds.update((ids) => checked ? ids.includes(id) ? ids : [...ids, id] : ids.filter((value) => value !== id));
  }

  protected approve(): void {
    const item = this.selectedReturn();
    if (!item || this.actionBusy() !== null) return;
    this.runAction('approve', this.api.approve(item.id, { note: this.actionNote().trim() || null, rowVersion: item.rowVersion }));
  }

  protected reject(): void {
    const item = this.selectedReturn();
    const note = this.actionNote().trim();
    if (!item || this.actionBusy() !== null || !this.isActionNoteValid()) return;
    this.runAction('reject', this.api.reject(item.id, { note, rowVersion: item.rowVersion }));
  }

  protected closeReturn(): void {
    const item = this.selectedReturn();
    const note = this.actionNote().trim();
    if (!item || this.actionBusy() !== null || !this.isActionNoteValid()) return;
    this.runAction('close', this.api.close(item.id, { note, rowVersion: item.rowVersion }));
  }

  protected receive(): void {
    const item = this.selectedReturn();
    if (!item || this.actionBusy() !== null) return;
    this.runAction('receive', this.api.receive(item.id, { restockOrderItemIds: this.selectedRestockIds(), rowVersion: item.rowVersion }));
  }

  protected refund(): void {
    const item = this.selectedReturn();
    if (!item || this.actionBusy() !== null || !this.isRefundValid(item.maxRefundAmount)) return;
    this.runAction('refund', this.api.refund(item.id, { amount: Number(this.refundAmount()), reference: this.refundReference().trim(), rowVersion: item.rowVersion }));
  }

  private runAction(action: string, request: import('rxjs').Observable<ReturnDetails>): void {
    this.actionBusy.set(action);
    this.detailError.set('');
    request.subscribe({
      next: (updated) => {
        this.actionBusy.set(null);
        this.selectedReturn.set(updated);
        this.actionNote.set('');
        this.selectedRestockIds.set([]);
        this.refundAmount.set(updated.maxRefundAmount?.toString() ?? '');
        this.refundReference.set('');
        this.loadReturns();
      },
      error: (error: unknown) => {
        this.actionBusy.set(null);
        this.detailError.set(this.errorMessage(error, 'انجام عملیات مرجوعی ناموفق بود.'));
      },
    });
  }

  protected closeDetail(): void {
    if (this.actionBusy() !== null) return;
    this.selectedReturn.set(null);
    this.detailError.set('');
  }

  protected isActionNoteValid(): boolean {
    const note = this.actionNote().trim();
    return note.length > 0 && note.length <= 500;
  }

  protected isRefundValid(maxAmount: number | null): boolean {
    const amount = Number(this.refundAmount());
    const reference = this.refundReference().trim();
    return this.refundAmount().trim().length > 0 && Number.isFinite(amount) && amount > 0
      && maxAmount !== null && amount <= maxAmount && reference.length > 0 && reference.length <= 100;
  }

  protected statusLabel(status: ReturnStatus): string { return this.statusOptions.find((item) => item.value === status)?.label ?? status; }
  protected statusClass(status: ReturnStatus): string {
    if (status === 'Refunded') return 'bg-emerald-50 text-emerald-700';
    if (status === 'Rejected' || status === 'Cancelled') return 'bg-slate-100 text-slate-600';
    if (status === 'Requested') return 'bg-amber-50 text-amber-700';
    return 'bg-indigo-50 text-indigo-700';
  }
  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(date); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'حساب شما مجوز مشاهده یا مدیریت درخواست‌های مرجوعی را ندارد.';
      if (error.status === 409) return error.error?.detail ?? 'درخواست مرجوعی هم‌زمان تغییر کرده یا این اقدام در وضعیت فعلی مجاز نیست. جزئیات را تازه‌سازی کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
