import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CustomerOrdersApiService } from '../../../../../admin/src/app/core/customer/customer-orders-api.service';
import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';
import { OrderListItem, OrderStatus } from '../../../../../admin/src/app/core/orders/orders.models';

@Component({
  selector: 'app-customer-orders-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  template: `
    <section class="account-page"><div class="mb-6"><p class="text-sm font-semibold text-[var(--color-primary)]">حساب مشتری</p><h1 class="mt-2 text-2xl font-bold text-[var(--color-heading)]">سفارش‌های من</h1></div>
      @if (pageError()) { <p role="alert" class="mb-4 rounded-[4px] bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</p> }
      <section class="account-catalog-layout"><aside class="account-sidebar"><div class="account-filter-panel"><input id="orders-filter-toggle" class="account-filter-panel__toggle" type="checkbox" aria-label="باز و بسته کردن فیلترها"><label for="orders-filter-toggle" class="account-filter-panel__backdrop" aria-label="بستن فیلترها"></label><label for="orders-filter-toggle" class="account-filter-panel__summary"><app-icon name="sliders-horizontal" size="17" /> فیلترها <app-icon name="chevron-down" size="15" /></label><div class="account-filter-panel__content"><div class="account-filter-panel__drawer-heading"><strong>فیلتر سفارش‌ها</strong><label for="orders-filter-toggle" class="account-filter-panel__close"><app-icon name="x" size="18" /> بستن</label></div>
      <form [formGroup]="filterForm" (ngSubmit)="applyFilter()" class="account-filter-form"><label class="block min-w-48 flex-1 text-xs font-semibold text-[var(--color-text-muted)]">وضعیت سفارش<select formControlName="status" class="mt-2 h-10 w-full rounded-[4px] border border-[var(--color-border)] px-3 text-sm font-normal"><option value="all">همه سفارش‌ها</option>@for (item of statuses; track item.value) { <option [value]="item.value">{{ item.label }}</option> }</select></label><button type="submit" [disabled]="isLoading()" class="h-10 rounded-[4px] bg-[var(--color-primary)] px-5 text-xs font-bold text-white disabled:opacity-40">فیلتر</button></form>
      </div></div></aside><div class="account-results">
      @if (isLoading()) { <p class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-8 text-sm text-[var(--color-text-muted)]">در حال دریافت سفارش‌ها...</p> }
      @else if (orders().length) { <div class="space-y-3">@for (order of orders(); track order.id) { <article class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-5 shadow-none"><div class="flex flex-wrap items-start justify-between gap-3"><div><p class="font-bold text-[var(--color-heading)]">سفارش #{{ order.id.toLocaleString('fa-IR') }}</p><p class="mt-1 text-xs text-[var(--color-text-muted)]">{{ formatDate(order.createdAt) }} · {{ order.itemCount }} قلم</p></div><span [class]="statusClass(order.status)" class="rounded-full px-3 py-1 text-xs font-semibold">{{ statusLabel(order.status) }}</span></div><div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4"><div><p class="text-[11px] text-[var(--color-text-muted)]">مبلغ سفارش</p><p class="mt-1 font-bold text-[var(--color-price)]">{{ formatMoney(order.total) }}</p>@if (order.refundRequired) { <p class="mt-1 text-xs font-semibold text-rose-600">بازگشت وجه در انتظار ثبت</p> }</div><a [routerLink]="['/account/orders', order.id]" class="rounded-[4px] border border-[var(--color-border)] px-4 py-2 text-xs font-semibold text-[var(--color-primary)]">جزئیات سفارش</a></div></article> }</div><div class="mt-5 flex items-center justify-between rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] px-4 py-3"><span class="text-xs text-[var(--color-text-muted)]">صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" class="grid size-9 place-items-center rounded-[4px] border border-[var(--color-border)] text-base disabled:opacity-40" aria-label="صفحه قبل" title="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" class="grid size-9 place-items-center rounded-[4px] border border-[var(--color-border)] text-base disabled:opacity-40" aria-label="صفحه بعد" title="صفحه بعد">←</button></div></div> }
      @else { <div class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-12 text-center"><h2 class="font-bold text-[var(--color-heading)]">هنوز سفارشی ثبت نکرده‌اید</h2><p class="mt-2 text-sm text-[var(--color-text-muted)]">پس از ثبت سفارش، وضعیت آن را در این بخش می‌بینید.</p></div> }
      </div></section>
    </section>
  `,
  styles: [`
    :host { display:block; min-width:0; }
    .account-page { color:var(--color-text); }
    .account-page > div:first-child { margin-bottom:1.5rem !important; padding:.5rem .25rem 1.2rem; border-bottom:1px solid var(--color-border); }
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
    .account-catalog-layout { display:grid; grid-template-columns:minmax(14rem,17rem) minmax(0,1fr); align-items:start; gap:1.25rem; }
    .account-sidebar,.account-results { min-width:0; }
    .account-filter-panel__toggle { position:absolute; width:1px; height:1px; opacity:0; pointer-events:none; }
    .account-filter-panel__backdrop,.account-filter-panel__drawer-heading,.account-filter-panel__summary { display:none; }
    .account-filter-panel__content { display:block; }
    .account-filter-form { display:grid; gap:.9rem; border:1px solid var(--color-border); background:var(--color-card-background); padding:1rem; }
    .account-filter-form label { display:grid; gap:.45rem; color:var(--color-text-muted); font-size:.7rem; font-weight:750; }
    .account-filter-form select { width:100%; min-width:0; height:2.7rem; padding-inline:.7rem; font-size:.75rem; }
    .account-filter-form button { min-height:2.7rem; background:var(--color-primary); color:var(--color-on-primary); font-size:.72rem; font-weight:800; }
    @media(max-width:900px) { .account-catalog-layout { grid-template-columns:minmax(0,1fr); gap:1rem; } .account-filter-panel__summary { display:inline-flex; min-height:2.75rem; align-items:center; gap:.55rem; padding:.55rem .85rem; border:1px solid var(--color-border); background:var(--color-card-background); color:var(--color-text); cursor:pointer; font-size:.78rem; font-weight:750; } .account-filter-panel__content { display:none; padding:.75rem; } .account-filter-panel__toggle:checked~.account-filter-panel__backdrop { position:fixed; inset:0; z-index:1000; display:block; background:color-mix(in srgb,var(--color-shadow) 58%,transparent); } .account-filter-panel__toggle:checked~.account-filter-panel__content { position:fixed; top:0; right:0; bottom:0; z-index:1001; display:flex; width:50vw; max-width:26rem; flex-direction:column; gap:.75rem; overflow-y:auto; overscroll-behavior:contain; padding:.8rem; border-left:1px solid var(--color-border); background:var(--color-card-background); box-shadow:-12px 0 36px color-mix(in srgb,var(--color-shadow) 28%,transparent); } .account-filter-panel__drawer-heading { display:flex; align-items:center; justify-content:space-between; padding-bottom:.7rem; border-bottom:1px solid var(--color-border); color:var(--color-heading); font-size:.8rem; } .account-filter-panel__close { display:inline-flex; align-items:center; gap:.25rem; border:1px solid var(--color-border); padding:.35rem .45rem; color:var(--color-text-muted); cursor:pointer; font-size:.65rem; } .account-filter-form { padding:.8rem; } }
    @media(prefers-reduced-motion:reduce) { .account-filter-panel__summary { transition:none!important; } }
`],
})
export class CustomerOrdersPage {
  private readonly api = inject(CustomerOrdersApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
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

  constructor() {
    this.route.queryParamMap.subscribe(params => {
      const status = params.get('status') ?? 'all';
      this.filterForm.controls.status.setValue(this.statuses.some(item => item.value === status) ? status : 'all', { emitEvent: false });
      const rawPage = Number(params.get('page') ?? 1);
      this.currentPage.set(Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1);
      this.loadOrders();
    });
  }
  protected applyFilter(): void { this.currentPage.set(1); this.syncUrl(); }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.isLoading()) return; this.currentPage.set(page); this.syncUrl(); }

  private syncUrl(): void {
    const status = this.filterForm.controls.status.value;
    this.router.navigate([], { relativeTo: this.route, queryParams: { status: status === 'all' ? null : status, page: this.currentPage() > 1 ? this.currentPage() : null } });
  }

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
  protected statusClass(status: OrderStatus): string { if (status === 'Delivered' || status === 'Paid') return 'bg-emerald-50 text-emerald-700'; if (status === 'Cancelled' || status === 'Expired') return 'bg-slate-100 text-[var(--color-text)]'; if (status === 'PendingPayment') return 'bg-amber-50 text-amber-700'; if (status === 'Shipped') return 'bg-sky-50 text-sky-700'; return 'bg-indigo-50 text-[var(--color-primary)]'; }
  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(date); }
  private errorMessage(error: unknown): string { if (error instanceof HttpErrorResponse) { if (error.status === 403) return 'این بخش فقط برای حساب مشتری در دسترس است.'; const message = error.error?.detail ?? error.error?.message; if (typeof message === 'string') return message; if (error.status === 0) return 'ارتباط با API برقرار نشد.'; } return 'دریافت سفارش‌ها انجام نشد.'; }
}
