import { HttpErrorResponse } from '@angular/common/http';
import { JalaliDatePickerComponent } from '../../shared/date-picker/jalali-date-picker.component';
import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { forkJoin, catchError, of } from 'rxjs';
import {
  CustomerReport, InventoryReport, OperationsReport, ReportChartItem, ReportRange,
  ReportsApiService, SalesPoint, SummaryReport, TopProduct,
} from '../../core/reports/reports-api.service';

@Component({
  selector: 'app-reports-page',
  imports: [JalaliDatePickerComponent],
  template: `
    <div class="space-y-6">
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div class="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p class="text-sm font-semibold text-indigo-600">تحلیل عملکرد فروشگاه</p>
            <h1 class="mt-2 text-2xl font-black text-slate-900">گزارش‌ها</h1>
            <p class="mt-2 max-w-2xl text-sm leading-7 text-slate-500">گزارش‌های فروش، محصولات، مشتریان، موجودی و عملیات بر اساس داده‌های ثبت‌شده در سیستم.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" (click)="load()" [disabled]="loading()" class="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50">به‌روزرسانی گزارش‌ها</button>
            <button type="button" (click)="resetRange()" class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">۳۰ روز اخیر</button>
          </div>
        </div>
        <div class="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2 xl:grid-cols-5">
          <label class="block"><span class="mb-2 block text-xs font-semibold text-slate-600">از تاریخ</span><app-jalali-date-picker [value]="fromDate()" (valueChange)="fromDate.set($event)" /></label>
          <label class="block"><span class="mb-2 block text-xs font-semibold text-slate-600">تا تاریخ</span><app-jalali-date-picker [value]="toDate()" (valueChange)="toDate.set($event)" /></label>
          <label class="block"><span class="mb-2 block text-xs font-semibold text-slate-600">بازه نمودار</span><select [value]="interval()" (change)="interval.set($any($event.target).value); load()" class="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="day">روزانه</option><option value="week">هفتگی</option><option value="month">ماهانه</option></select></label>
          <label class="block"><span class="mb-2 block text-xs font-semibold text-slate-600">گروه‌بندی فروش</span><select [value]="breakdownBy()" (change)="breakdownBy.set($any($event.target).value); load()" class="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"><option value="category">دسته‌بندی</option><option value="brand">برند</option><option value="type">نوع محصول</option></select></label>
          <div class="flex items-end"><button type="button" (click)="load()" [disabled]="loading()" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50">اعمال فیلترها</button></div>
        </div>
        <div class="mt-3 text-xs text-slate-400">بازه انتخابی: {{ rangeLabel() }} · گزارش‌ها با منطقه زمانی تهران محاسبه می‌شوند.</div>
      </section>

      @if (loading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">در حال دریافت گزارش‌ها از سرور...</div>
      } @else if (!hasAccess()) {
        <div role="alert" class="rounded-2xl border border-slate-200 bg-amber-50 p-6 text-sm leading-8 text-amber-800">حساب شما مجوز مشاهده گزارش‌ها را ندارد. از مدیر سیستم بخواهید مجوز <b dir="ltr">مجوزهای مرتبط با همان گزارش را به نقش شما اختصاص دهد.</div>
      } @else {
        @if (errorMessage()) { <div role="alert" class="rounded-xl border border-slate-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ errorMessage() }}</div> }

        @if (summary(); as report) {
          <section class="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p class="text-sm font-semibold text-slate-500">فروش ناخالص</p><p class="mt-3 text-2xl font-black text-slate-900">{{ money(report.current.sales) }}</p><p class="mt-2 text-xs text-slate-500">تغییر نسبت به دوره قبل: <b [class]="deltaClass(report.current.sales, report.previous.sales)">{{ delta(report.current.sales, report.previous.sales) }}</b></p></article>
            @if (canSeeProfit()) { <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p class="text-sm font-semibold text-slate-500">سود ناخالص</p><p class="mt-3 text-2xl font-black text-slate-900">{{ money(report.current.grossProfit) }}</p><p class="mt-2 text-xs text-slate-500">تغییر نسبت به دوره قبل: <b [class]="deltaClass(report.current.grossProfit, report.previous.grossProfit)">{{ delta(report.current.grossProfit, report.previous.grossProfit) }}</b></p></article> }
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p class="text-sm font-semibold text-slate-500">سفارش‌های پرداخت‌شده</p><p class="mt-3 text-2xl font-black text-slate-900">{{ number(report.current.orders) }}</p><p class="mt-2 text-xs text-slate-500">تغییر نسبت به دوره قبل: <b [class]="deltaClass(report.current.orders, report.previous.orders)">{{ delta(report.current.orders, report.previous.orders) }}</b></p></article>
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p class="text-sm font-semibold text-slate-500">میانگین ارزش سفارش</p><p class="mt-3 text-2xl font-black text-slate-900">{{ money(report.current.averageOrderValue) }}</p><p class="mt-2 text-xs text-slate-500">فروش تقسیم بر تعداد سفارش‌ها</p></article>
          </section>
          <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div class="rounded-xl border border-slate-200 bg-white p-4"><p class="text-xs text-slate-500">فروش خالص</p><p class="mt-2 text-lg font-black text-slate-900">{{ money(report.current.netSales) }}</p></div>
            <div class="rounded-xl border border-slate-200 bg-white p-4"><p class="text-xs text-slate-500">بازپرداخت</p><p class="mt-2 text-lg font-black text-slate-900">{{ money(report.current.refunds) }}</p></div>
            <div class="rounded-xl border border-slate-200 bg-white p-4"><p class="text-xs text-slate-500">تعداد اقلام فروخته‌شده</p><p class="mt-2 text-lg font-black text-slate-900">{{ number(report.current.itemsSold) }}</p></div>
            @if (canSeeProfit()) { <div class="rounded-xl border border-slate-200 bg-white p-4"><p class="text-xs text-slate-500">پوشش بهای تمام‌شده</p><p class="mt-2 text-lg font-black text-slate-900">{{ number(report.current.costCoveragePercent) }}٪</p></div> }
          </section>
        }

        <section class="grid gap-5 xl:grid-cols-3">
          <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
            <div class="flex flex-wrap items-start justify-between gap-3"><div><h2 class="font-bold text-slate-900">روند فروش{{ canSeeProfit() ? ' و سود' : '' }}</h2><p class="mt-1 text-xs text-slate-500">مقایسه فروش{{ canSeeProfit() ? ' و سود ناخالص' : '' }} در بازه انتخابی</p></div><div class="flex gap-4 text-xs text-slate-500"><span>■ فروش</span>@if (canSeeProfit()) { <span>■ سود</span> }</div></div>
            @if (trend().length) {
              <div class="mt-6 overflow-x-auto"><div class="flex h-52 min-w-full items-end gap-2 border-b border-slate-100 pb-1" [style.min-width.px]="trend().length * 22">
                @for (point of trend(); track point.start) { <div class="group flex h-full min-w-0 flex-1 items-end justify-center gap-0.5" [title]="point.label + ' | فروش: ' + money(point.sales) + ' | سود: ' + money(point.grossProfit)"><div class="w-2/5 max-w-5 rounded-t bg-indigo-600" [style.height.%]="bar(point.sales, maxSales())"></div>@if (canSeeProfit()) { <div class="w-2/5 max-w-5 rounded-t bg-emerald-600" [style.height.%]="bar(Math.max(0, point.grossProfit), maxSales())"></div> }</div> }
              </div></div>
              <div class="mt-3 flex justify-between text-[11px] text-slate-400"><span>{{ trend()[0].label }}</span><span>{{ trend()[trend().length - 1].label }}</span></div>
            } @else { <p class="mt-8 rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-400">در این بازه فروشی ثبت نشده است.</p> }
          </article>
          <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 class="font-bold text-slate-900">ترکیب فروش</h2><p class="mt-1 text-xs text-slate-500">سهم هر گروه از مبلغ فروش</p>
            <div class="mt-6 space-y-5">@for (item of breakdown(); track item.key) { <div><div class="mb-2 flex justify-between gap-3 text-sm"><span class="truncate text-slate-700">{{ item.label }}</span><b class="text-slate-600">{{ percent(item.value, breakdownTotal()) }}٪</b></div><div class="h-2.5 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-indigo-600" [style.width.%]="percent(item.value, breakdownTotal())"></div></div><p class="mt-1 text-[11px] text-slate-400">{{ money(item.value) }} · {{ number(item.count) }} عدد</p></div> } @empty { <p class="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-400">اطلاعاتی برای نمایش نیست.</p> }</div>
          </article>
        </section>

        <section class="grid gap-5 xl:grid-cols-2">
          @if (canViewTopProducts()) { <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="font-bold text-slate-900">محصولات برتر</h2><p class="mt-1 text-xs text-slate-500">حداکثر ۵۰ محصول بر اساس معیار انتخابی</p></div><select [value]="topSort()" (change)="topSort.set($any($event.target).value); load()" class="rounded-lg border border-slate-200 px-3 py-2 text-xs"><option value="revenue">درآمد</option><option value="quantity">تعداد فروش</option>@if (canSeeProfit()) { <option value="profit">سود</option> }</select></div>
            <div class="mt-5 overflow-x-auto"><table class="w-full text-right text-sm"><thead class="text-xs text-slate-500"><tr><th class="pb-3">محصول</th><th class="pb-3">تعداد</th><th class="pb-3">درآمد</th>@if (canSeeProfit()) { <th class="pb-3">سود</th> }</tr></thead><tbody>@for (item of topProducts(); track item.productId) { <tr class="border-t border-slate-100"><td class="py-3 font-semibold text-slate-700">{{ item.productName }}</td><td class="py-3 tabular-nums">{{ number(item.quantity) }}</td><td class="py-3 tabular-nums">{{ money(item.revenue) }}</td>@if (canSeeProfit()) { <td class="py-3 tabular-nums">{{ money(item.profit) }}</td> }</tr> } @empty { <tr><td [attr.colspan]="canSeeProfit() ? 4 : 3" class="py-8 text-center text-slate-400">داده‌ای موجود نیست.</td></tr> }</tbody></table></div>
          </article> }
          @if (canViewProducts()) { <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div class="flex items-center justify-between gap-3"><div><h2 class="font-bold text-slate-900">وضعیت موجودی</h2><p class="mt-1 text-xs text-slate-500">فقط تنوع‌های فعال محصولات فیزیکی</p></div><label class="flex items-center gap-2 text-xs text-slate-500">آستانه کمبود <input type="number" step="any" [value]="threshold() ?? ''" (change)="setThreshold($any($event.target).value)" class="w-20 rounded-lg border border-slate-200 px-2 py-1.5"></label></div>
            @if (inventory(); as stock) {
              <div class="mt-5 grid grid-cols-3 gap-2 text-center"><div class="rounded-xl bg-emerald-50 p-3"><b class="text-xl text-emerald-700">{{ number(stock.inStock) }}</b><p class="mt-1 text-xs text-emerald-700">موجود</p></div><div class="rounded-xl bg-amber-50 p-3"><b class="text-xl text-amber-700">{{ number(stock.lowStock) }}</b><p class="mt-1 text-xs text-amber-700">کم‌موجود</p></div><div class="rounded-xl bg-rose-50 p-3"><b class="text-xl text-rose-700">{{ number(stock.outOfStock) }}</b><p class="mt-1 text-xs text-rose-700">ناموجود</p></div></div>
              <div class="mt-4 space-y-2 text-xs"><div class="flex justify-between"><span class="text-slate-500">ارزش موجودی به قیمت فروش</span><b>{{ money(stock.stockValueAtPrice) }}</b></div>@if (canSeeProfit()) { <div class="flex justify-between"><span class="text-slate-500">ارزش موجودی به بهای تمام‌شده</span><b>{{ money(stock.stockValueAtCost) }}</b></div><div class="flex justify-between"><span class="text-slate-500">تنوع بدون بهای تمام‌شده</span><b>{{ number(stock.itemsWithoutCost) }}</b></div> }</div>
              <div class="mt-5 overflow-x-auto border-t border-slate-100 pt-4"><h3 class="mb-3 text-xs font-bold text-slate-700">موارد نیازمند تأمین</h3><table class="w-full text-right text-xs"><thead class="text-slate-400"><tr><th class="pb-2">محصول</th><th class="pb-2">SKU</th><th class="pb-2">موجودی</th></tr></thead><tbody>@for (item of stock.lowStockItems; track item.variantId) { <tr class="border-t border-slate-100"><td class="py-2">{{ item.productName }}</td><td class="py-2" dir="ltr">{{ item.sku }}</td><td class="py-2 font-bold">{{ number(item.stock) }}</td></tr> } @empty { <tr><td colspan="3" class="py-4 text-center text-slate-400">موجودی کم ثبت نشده است.</td></tr> }</tbody></table></div>
            } @else { <p class="py-10 text-center text-sm text-slate-400">گزارش موجودی در دسترس نیست.</p> }
          </article> }
        </section>

        <section class="grid gap-5 xl:grid-cols-3">
          @if (canViewCustomers()) { <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 class="font-bold text-slate-900">مشتریان</h2>@if (customers(); as c) { <div class="mt-4 grid grid-cols-3 gap-2 text-center"><div class="rounded-lg bg-slate-50 p-3"><b class="text-xl">{{ number(c.buyers) }}</b><p class="mt-1 text-xs text-slate-500">خریدار</p></div><div class="rounded-lg bg-slate-50 p-3"><b class="text-xl">{{ number(c.newCustomers) }}</b><p class="mt-1 text-xs text-slate-500">جدید</p></div><div class="rounded-lg bg-slate-50 p-3"><b class="text-xl">{{ number(c.returningCustomers) }}</b><p class="mt-1 text-xs text-slate-500">بازگشتی</p></div></div><h3 class="mt-5 text-xs font-bold text-slate-600">مشتریان برتر بر اساس مبلغ خرید</h3><div class="mt-2 space-y-2">@for (item of c.topCustomers; track item.key) { <div class="flex justify-between gap-3 border-t border-slate-100 pt-2 text-xs"><span class="truncate">{{ item.label }}</span><b>{{ money(item.value) }}</b></div> }</div><h3 class="mt-5 text-xs font-bold text-slate-600">استان‌ها</h3><div class="mt-2 space-y-2">@for (item of c.provinces; track item.key) { <div class="flex justify-between gap-3 text-xs"><span>{{ item.label }}</span><b>{{ number(item.count) }} سفارش</b></div> }</div> } @else { <p class="mt-6 text-sm text-slate-400">گزارش مشتریان در دسترس نیست.</p> }</article> }
          @if (canViewSales()) { <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 class="font-bold text-slate-900">وضعیت سفارش‌ها و پرداخت</h2><h3 class="mt-4 text-xs font-bold text-slate-500">سفارش‌ها</h3><div class="mt-2 space-y-2">@for (item of operations()?.orderStatuses ?? []; track item.key) { <div class="flex justify-between gap-3 border-t border-slate-100 pt-2 text-xs"><span>{{ item.label }}</span><b>{{ number(item.count) }} · {{ money(item.value) }}</b></div> }</div><h3 class="mt-5 text-xs font-bold text-slate-500">پرداخت‌ها</h3><div class="mt-2 space-y-2">@for (item of operations()?.paymentStatuses ?? []; track item.key) { <div class="flex justify-between gap-3 border-t border-slate-100 pt-2 text-xs"><span>{{ item.label }}</span><b>{{ number(item.count) }} · {{ money(item.value) }}</b></div> }</div><div class="mt-5 rounded-xl bg-emerald-50 p-4"><b class="text-2xl text-emerald-700">{{ number(operations()?.paymentSuccessPercent ?? 0) }}٪</b><p class="mt-1 text-xs text-emerald-700">نرخ موفقیت پرداخت</p></div></article> }
          @if (canViewSales() || canViewDiscounts()) { <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 class="font-bold text-slate-900">مرجوعی و تخفیف</h2>@if (canViewSales()) { <div class="mt-4 flex justify-between text-xs"><span>بازپرداخت‌های در انتظار</span><b>{{ number(operations()?.pendingRefunds ?? 0) }}</b></div><h3 class="mt-5 text-xs font-bold text-slate-500">وضعیت مرجوعی‌ها</h3><div class="mt-2 space-y-2">@for (item of operations()?.returnStatuses ?? []; track item.key) { <div class="flex justify-between gap-3 border-t border-slate-100 pt-2 text-xs"><span>{{ item.label }}</span><b>{{ number(item.count) }}</b></div> }</div><h3 class="mt-5 text-xs font-bold text-slate-500">محصولات پرتکرار در مرجوعی</h3><div class="mt-2 space-y-2">@for (item of operations()?.mostReturnedProducts ?? []; track item.key) { <div class="flex justify-between gap-3 text-xs"><span class="truncate">{{ item.label }}</span><b>{{ number(item.count) }}</b></div> }</div> }
            @if (canViewDiscounts()) { <h3 class="mt-5 text-xs font-bold text-slate-500">کدهای تخفیف استفاده‌شده</h3><div class="mt-2 space-y-2">@for (item of discounts(); track item.key) { <div class="flex justify-between gap-3 border-t border-slate-100 pt-2 text-xs"><span dir="ltr">{{ item.label }}</span><b>{{ number(item.count) }} · {{ money(item.value) }}</b></div> } @empty { <p class="text-xs text-slate-400">کد تخفیفی استفاده نشده است.</p> }</div> }</article> }
        </section>
      }
      <p class="text-center text-xs text-slate-400">آخرین دریافت اطلاعات: {{ lastUpdated() || '—' }}</p>
    </div>
  `,
})
export class ReportsPage {
  private readonly reports = inject(ReportsApiService);
  private readonly auth = inject(AuthService);
  protected canViewSales(): boolean { return this.auth.hasPermission('orders.view'); }
  protected canViewProducts(): boolean { return this.auth.hasPermission('products.view'); }
  protected canViewTopProducts(): boolean { return this.canViewSales() || this.canViewProducts(); }
  protected canViewCustomers(): boolean { return this.auth.hasPermission('users.view'); }
  protected canViewDiscounts(): boolean { return this.auth.hasPermission('discounts.view'); }
  protected canSeeProfit(): boolean { return this.auth.hasPermission('reports.profit'); }
  protected readonly Math = Math;
  protected readonly fromDate = signal('');
  protected readonly toDate = signal('');
  protected readonly interval = signal<'day' | 'week' | 'month'>('day');
  protected readonly breakdownBy = signal<'category' | 'brand' | 'type'>('category');
  protected readonly topSort = signal<'quantity' | 'revenue' | 'profit'>('revenue');
  protected readonly threshold = signal<number | null>(null);
  protected readonly loading = signal(false);
  protected readonly hasAccess = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly rangeLabel = signal('');
  protected readonly lastUpdated = signal('');
  protected readonly summary = signal<SummaryReport | null>(null);
  protected readonly trend = signal<SalesPoint[]>([]);
  protected readonly breakdown = signal<ReportChartItem[]>([]);
  protected readonly topProducts = signal<TopProduct[]>([]);
  protected readonly inventory = signal<InventoryReport | null>(null);
  protected readonly customers = signal<CustomerReport | null>(null);
  protected readonly operations = signal<OperationsReport | null>(null);
  protected readonly discounts = signal<ReportChartItem[]>([]);
  protected readonly maxSales = signal(1);

  constructor() { this.resetRange(); }

  protected resetRange(): void {
    const today = this.tehranDateParts(new Date());
    const end = new Date(Date.UTC(today.year, today.month - 1, today.day, 12));
    const start = new Date(Date.UTC(today.year, today.month - 1, today.day - 29, 12));
    this.fromDate.set(this.dateKey(start));
    this.toDate.set(this.dateKey(end));
    this.load();
  }

  protected setThreshold(value: string): void {
    this.threshold.set(value.trim() ? Number(value) : null);
    this.load();
  }

  protected load(): void {
    const from = this.fromDate();
    const to = this.toDate();
    const range: ReportRange = { from, to };
    this.rangeLabel.set(from && to ? this.faDate(from) + ' تا ' + this.faDate(to) : '');
    this.loading.set(true);
    this.errorMessage.set('');
    this.hasAccess.set(true);
    const canSales = this.canViewSales();
    const canProducts = this.canViewProducts();
    const canCustomers = this.canViewCustomers();
    const canDiscounts = this.canViewDiscounts();
    const canProfit = this.canSeeProfit();
    const productSort = !canProfit && this.topSort() === 'profit' ? 'revenue' : this.topSort();
    forkJoin({
      summary: canSales ? this.reports.getSummary(range).pipe(catchError((e: unknown) => { this.handleError(e); return of(null); })) : of(null),
      trend: canSales ? this.reports.getSalesTrend(range, this.interval()).pipe(catchError((e: unknown) => { this.handleError(e); return of([]); })) : of([]),
      breakdown: canSales ? this.reports.getSalesBreakdown(range, this.breakdownBy()).pipe(catchError((e: unknown) => { this.handleError(e); return of([]); })) : of([]),
      products: (canSales || canProducts) ? this.reports.getTopProducts(range, productSort, 50).pipe(catchError((e: unknown) => { this.handleError(e); return of([]); })) : of([]),
      inventory: canProducts ? this.reports.getInventory(this.threshold() ?? undefined).pipe(catchError((e: unknown) => { this.handleError(e); return of(null); })) : of(null),
      customers: canCustomers ? this.reports.getCustomers(range).pipe(catchError((e: unknown) => { this.handleError(e); return of(null); })) : of(null),
      operations: canSales ? this.reports.getOperations(range).pipe(catchError((e: unknown) => { this.handleError(e); return of(null); })) : of(null),
      discounts: canDiscounts ? this.reports.getDiscounts(range).pipe(catchError((e: unknown) => { this.handleError(e); return of([]); })) : of([]),
    }).subscribe(result => {
      this.summary.set(result.summary);
      this.trend.set(result.trend);
      this.breakdown.set(result.breakdown);
      this.topProducts.set(result.products);
      this.inventory.set(result.inventory);
      this.customers.set(result.customers);
      this.operations.set(result.operations);
      this.discounts.set(result.discounts);
      this.maxSales.set(Math.max(1, ...result.trend.map(p => p.sales), ...result.trend.map(p => Math.max(0, p.grossProfit))));
      this.lastUpdated.set(new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' }).format(new Date()));
      if (!result.summary && this.canViewSales()) this.errorMessage.set('گزارش فروش دریافت نشد. لطفاً دوباره تلاش کنید.');
      this.loading.set(false);
    });
  }

  private handleError(error: unknown): void {
    if (error instanceof HttpErrorResponse && error.status === 403) this.errorMessage.set('برای دریافت بخشی از این گزارش، مجوز لازم را ندارید.');
    else this.errorMessage.set('بخشی از اطلاعات دریافت نشد؛ سایر گزارش‌های در دسترس نمایش داده می‌شوند.');
  }
  protected money(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 }).format(value) + ' تومان'; }
  protected number(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 }).format(value); }
  protected bar(value: number, max: number): number { return value <= 0 ? 1 : Math.max(2, Math.min(100, value * 100 / Math.max(1, max))); }
  protected percent(value: number, total: number): number { return total > 0 ? Math.max(0, Math.min(100, value * 100 / total)) : 0; }
  protected breakdownTotal(): number { return this.breakdown().reduce((sum, item) => sum + item.value, 0); }
  protected delta(current: number, previous: number): string {
    if (!previous) return current ? 'دوره قبل صفر' : 'بدون تغییر';
    const value = (current - previous) * 100 / Math.abs(previous);
    return (value > 0 ? '+' : '') + new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(value) + '٪';
  }
  protected deltaClass(current: number, previous: number): string {
    return current === previous ? 'font-bold text-slate-500' : current > previous ? 'font-bold text-emerald-600' : 'font-bold text-rose-600';
  }
  private tehranDateParts(date: Date): { year: number; month: number; day: number } {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    return { year: Number(parts.find(p => p.type === 'year')?.value), month: Number(parts.find(p => p.type === 'month')?.value), day: Number(parts.find(p => p.type === 'day')?.value) };
  }
  private dateKey(date: Date): string { return date.getUTCFullYear() + '-' + String(date.getUTCMonth() + 1).padStart(2, '0') + '-' + String(date.getUTCDate()).padStart(2, '0'); }
  private faDate(value: string): string {
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(Date.UTC(year, month - 1, day, 12)));
  }
}
