import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { CustomerReport, InventoryReport, OperationsReport, ReportChartItem, ReportRange, ReportsApiService, SalesPoint, SummaryReport, TopProduct } from '../../core/reports/reports-api.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  template: `
    <div class="space-y-7">
      <section class="relative overflow-hidden rounded-[2rem] bg-gradient-to-l from-slate-950 via-indigo-950 to-violet-900 p-6 text-white shadow-xl shadow-indigo-950/10 sm:p-9">
        <div class="pointer-events-none absolute -left-12 -top-24 size-72 rounded-full bg-violet-400/10 blur-3xl"></div>
        <div class="pointer-events-none absolute bottom-[-7rem] right-1/3 size-64 rounded-full bg-sky-400/10 blur-3xl"></div>
        <div class="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div class="max-w-2xl">
            <p class="text-sm font-semibold text-indigo-200">نمای کلی فروشگاه</p>
            <h1 class="mt-3 text-2xl font-black leading-relaxed sm:text-3xl">داشبورد مدیریتی</h1>
            <p class="mt-2 text-sm leading-8 text-indigo-100/80">تصویر زنده‌تری از فروش، سود، سفارش‌ها و موجودی فروشگاه؛ بر اساس گزارش‌های ثبت‌شده در سیستم.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            @for (option of periods; track option.days) {
              <button type="button" (click)="setPeriod(option.days)" [class]="selectedDays() === option.days ? 'rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-950 shadow-lg' : 'rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-indigo-100 transition hover:bg-white/10'">{{ option.label }}</button>
            }
            <button type="button" (click)="load()" [disabled]="loading()" class="flex size-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white transition hover:bg-white/10 disabled:opacity-50" title="به‌روزرسانی گزارش‌ها" aria-label="به‌روزرسانی گزارش‌ها">↻</button>
          </div>
        </div>
        <div class="relative mt-7 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-xs text-indigo-100/70">
          <span>بازه گزارش: {{ rangeLabel() }}</span><span>آخرین دریافت: {{ lastUpdated() || '—' }}</span>
        </div>
      </section>

      @if (loading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">در حال دریافت گزارش‌های فروشگاه...</div>
      } @else if (!hasReportAccess()) {
        <div role="alert" class="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-900">
          حساب کاربری شما مجوز مشاهده گزارش‌ها را ندارد. برای نمایش این بخش، مدیر سیستم باید مجوز <span dir="ltr" class="font-bold">Reports.View</span> را به نقش شما اختصاص دهد.
        </div>
      } @else {
        @if (loadError()) {
          <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ loadError() }}</div>
        }
        @if (summary(); as report) {
          <section class="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">فروش ناخالص</span><span class="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-lg text-indigo-700">↗</span></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ money(report.current.sales) }}</div>
              <div class="mt-3 flex items-center gap-2 text-xs"><span [class]="deltaClass(report.current.sales, report.previous.sales)">{{ delta(report.current.sales, report.previous.sales) }}</span><span class="text-slate-400">نسبت به دوره قبل</span></div>
            </article>
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">سود ناخالص</span><span class="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700">✳</span></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ money(report.current.grossProfit) }}</div>
              <div class="mt-3 flex items-center gap-2 text-xs"><span [class]="deltaClass(report.current.grossProfit, report.previous.grossProfit)">{{ delta(report.current.grossProfit, report.previous.grossProfit) }}</span><span class="text-slate-400">نسبت به دوره قبل</span></div>
            </article>
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">سفارش‌های پرداخت‌شده</span><span class="flex size-10 items-center justify-center rounded-xl bg-sky-50 text-lg text-sky-700">▤</span></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ number(report.current.orders) }}</div>
              <div class="mt-3 flex items-center gap-2 text-xs"><span [class]="deltaClass(report.current.orders, report.previous.orders)">{{ delta(report.current.orders, report.previous.orders) }}</span><span class="text-slate-400">نسبت به دوره قبل</span></div>
            </article>
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">میانگین ارزش سفارش</span><span class="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-lg text-violet-700">◈</span></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ money(report.current.averageOrderValue) }}</div>
              <div class="mt-3 text-xs text-slate-400">فروش تقسیم بر تعداد سفارش‌ها</div>
            </article>
          </section>

          <section class="grid gap-5 xl:grid-cols-3">
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div><h2 class="font-bold text-slate-900">روند فروش</h2><p class="mt-1 text-xs text-slate-500">مقایسه مبلغ فروش و سود ناخالص در طول دوره</p></div>
                <div class="flex items-center gap-4 text-xs text-slate-500"><span class="flex items-center gap-2"><i class="size-2.5 rounded-full bg-indigo-600"></i>فروش</span><span class="flex items-center gap-2"><i class="size-2.5 rounded-full bg-emerald-500"></i>سود ناخالص</span></div>
              </div>
              @if (salesTrend().length) {
                <div class="mt-7 flex h-52 items-end gap-1.5 border-b border-slate-100 pb-1 sm:gap-2">
                  @for (point of salesTrend(); track point.start) {
                    <div class="group flex h-full min-w-0 flex-1 items-end justify-center gap-0.5" [title]="point.label + ' | فروش: ' + money(point.sales) + ' | سود: ' + money(point.grossProfit)">
                      <div class="w-2/5 max-w-5 rounded-t-md bg-indigo-600 transition-all group-hover:bg-indigo-500" [style.height.%]="bar(point.sales, maxSales())"></div>
                      <div class="w-2/5 max-w-5 rounded-t-md bg-emerald-500 transition-all group-hover:bg-emerald-400" [style.height.%]="bar(Math.max(0, point.grossProfit), maxSales())"></div>
                    </div>
                  }
                </div>
                <div class="mt-3 flex justify-between gap-2 text-[10px] text-slate-400"><span>{{ salesTrend()[0].label }}</span><span>{{ salesTrend()[Math.floor(salesTrend().length / 2)].label }}</span><span>{{ salesTrend()[salesTrend().length - 1].label }}</span></div>
              } @else { <div class="mt-8 rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-400">در این بازه داده‌ای برای نمودار فروش وجود ندارد.</div> }
            </article>

            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 class="font-bold text-slate-900">ترکیب فروش بر اساس دسته</h2><p class="mt-1 text-xs text-slate-500">سهم هر دسته از مبلغ فروش</p>
              <div class="mt-6 space-y-5">
                @for (item of breakdown(); track item.key) {
                  <div><div class="mb-2 flex items-center justify-between gap-3 text-sm"><span class="truncate font-medium text-slate-700">{{ item.label }}</span><span class="shrink-0 text-xs tabular-nums text-slate-500">{{ percent(item.value, breakdownTotal()) }}٪</span></div><div class="h-2.5 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-gradient-to-l from-indigo-500 to-violet-500" [style.width.%]="percent(item.value, breakdownTotal())"></div></div></div>
                } @empty { <p class="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-400">اطلاعاتی برای نمایش نیست.</p> }
              </div>
            </article>
          </section>

          <section class="grid gap-5 xl:grid-cols-5">
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3 sm:p-6">
              <div class="flex items-center justify-between gap-3"><div><h2 class="font-bold text-slate-900">محصولات پرفروش</h2><p class="mt-1 text-xs text-slate-500">مرتب‌شده بر اساس درآمد فروش در بازه انتخابی</p></div><a routerLink="/admin/products" class="text-xs font-semibold text-indigo-600 hover:text-indigo-700">همه محصولات ←</a></div>
              <div class="mt-5 space-y-4">
                @for (item of topProducts(); track item.productId; let i = $index) {
                  <div class="flex items-center gap-3"><span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-xs font-bold text-slate-500">{{ number(i + 1) }}</span><div class="min-w-0 flex-1"><div class="mb-2 flex flex-wrap items-center justify-between gap-2"><span class="truncate text-sm font-semibold text-slate-700">{{ item.productName }}</span><span class="text-xs font-bold tabular-nums text-slate-700">{{ money(item.revenue) }}</span></div><div class="h-2 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-indigo-500" [style.width.%]="bar(item.revenue, maxProductRevenue())"></div></div><p class="mt-1 text-[11px] text-slate-400">{{ number(item.quantity) }} عدد فروخته‌شده</p></div></div>
                } @empty { <p class="py-8 text-center text-sm text-slate-400">هنوز فروشی برای محصولات ثبت نشده است.</p> }
              </div>
            </article>
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
              <h2 class="font-bold text-slate-900">وضعیت موجودی</h2><p class="mt-1 text-xs text-slate-500">نمای کلی موجودی تنوع‌های قابل فروش</p>
              @if (inventory(); as stock) {
                <div class="mt-6 grid grid-cols-3 gap-2 text-center">
                  <div class="rounded-xl bg-emerald-50 p-3"><div class="text-xl font-black text-emerald-700">{{ number(stock.inStock) }}</div><div class="mt-1 text-[11px] text-emerald-700">موجود</div></div>
                  <div class="rounded-xl bg-amber-50 p-3"><div class="text-xl font-black text-amber-700">{{ number(stock.lowStock) }}</div><div class="mt-1 text-[11px] text-amber-700">رو به اتمام</div></div>
                  <div class="rounded-xl bg-rose-50 p-3"><div class="text-xl font-black text-rose-700">{{ number(stock.outOfStock) }}</div><div class="mt-1 text-[11px] text-rose-700">ناموجود</div></div>
                </div>
                <div class="mt-5 space-y-2"><div class="flex justify-between text-xs text-slate-500"><span>ارزش موجودی بر اساس قیمت فروش</span><strong class="text-slate-800">{{ money(stock.stockValueAtPrice) }}</strong></div><div class="flex justify-between text-xs text-slate-500"><span>ارزش بر اساس بهای تمام‌شده</span><strong class="text-slate-800">{{ money(stock.stockValueAtCost) }}</strong></div></div>
                @if (stock.lowStockItems.length) { <div class="mt-5 border-t border-slate-100 pt-4"><p class="mb-3 text-xs font-bold text-amber-700">نیازمند بررسی</p><div class="space-y-2">@for (item of stock.lowStockItems.slice(0, 4); track item.variantId) { <div class="flex items-center justify-between gap-3 text-xs"><span class="truncate text-slate-600">{{ item.productName }}</span><span class="shrink-0 font-bold text-amber-700">{{ number(item.stock) }} عدد</span></div> }</div></div> }
              } @else { <p class="mt-8 text-center text-sm text-slate-400">گزارش موجودی در دسترس نیست.</p> }
            </article>
          </section>

          <section class="grid gap-5 xl:grid-cols-3">
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 class="font-bold text-slate-900">مشتریان</h2><p class="mt-1 text-xs text-slate-500">مشتریان خریدار در دوره انتخابی</p>
              @if (customers(); as people) {
                <div class="mt-5 grid grid-cols-2 gap-3"><div class="rounded-xl bg-slate-50 p-4"><div class="text-2xl font-black text-slate-900">{{ number(people.buyers) }}</div><div class="mt-1 text-xs text-slate-500">کل خریداران</div></div><div class="rounded-xl bg-indigo-50 p-4"><div class="text-2xl font-black text-indigo-700">{{ number(people.newCustomers) }}</div><div class="mt-1 text-xs text-indigo-600">مشتری جدید</div></div></div>
                <div class="mt-4 flex items-center justify-between text-xs"><span class="text-slate-500">مشتریان بازگشتی</span><strong class="text-slate-800">{{ number(people.returningCustomers) }}</strong></div>
              }
            </article>
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 class="font-bold text-slate-900">وضعیت سفارش‌ها</h2><p class="mt-1 text-xs text-slate-500">توزیع سفارش‌ها در وضعیت‌های مختلف</p>
              <div class="mt-5 space-y-3">@for (item of operations()?.orderStatuses ?? []; track item.key) { <div><div class="mb-1.5 flex justify-between gap-3 text-xs"><span class="text-slate-600">{{ item.label }}</span><strong class="tabular-nums text-slate-800">{{ number(item.count) }}</strong></div><div class="h-2 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-sky-500" [style.width.%]="percent(item.count, orderStatusTotal())"></div></div></div> } @empty { <p class="py-8 text-center text-sm text-slate-400">داده‌ای وجود ندارد.</p> }</div>
            </article>
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 class="font-bold text-slate-900">تخفیف‌ها و پرداخت</h2><p class="mt-1 text-xs text-slate-500">اثر تخفیف و موفقیت پرداخت‌ها</p>
              <div class="mt-5 rounded-xl bg-emerald-50 p-4"><div class="text-2xl font-black text-emerald-700">{{ number(operations()?.paymentSuccessPercent ?? 0) }}٪</div><div class="mt-1 text-xs text-emerald-700">نرخ موفقیت پرداخت</div></div>
              <div class="mt-4 flex items-center justify-between text-sm"><span class="text-slate-500">مبلغ تخفیف‌ها</span><strong class="text-slate-900">{{ money(summary()?.current?.discounts ?? 0) }}</strong></div>
              <div class="mt-3 flex items-center justify-between text-sm"><span class="text-slate-500">بازپرداخت‌های در انتظار</span><strong class="text-amber-700">{{ number(operations()?.pendingRefunds ?? 0) }}</strong></div>
              <div class="mt-3 flex items-center justify-between text-sm"><span class="text-slate-500">مشتریان جدید</span><strong class="text-slate-900">{{ number(summary()?.current?.newCustomers ?? 0) }}</strong></div>
            </article>
          </section>

          <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div class="rounded-2xl border border-slate-200 bg-white p-4"><p class="text-xs text-slate-500">فروش خالص پس از بازپرداخت</p><p class="mt-2 text-lg font-black text-slate-900">{{ money(report.current.netSales) }}</p></div>
            <div class="rounded-2xl border border-slate-200 bg-white p-4"><p class="text-xs text-slate-500">مبلغ بازپرداخت</p><p class="mt-2 text-lg font-black text-slate-900">{{ money(report.current.refunds) }}</p></div>
            <div class="rounded-2xl border border-slate-200 bg-white p-4"><p class="text-xs text-slate-500">تعداد اقلام فروخته‌شده</p><p class="mt-2 text-lg font-black text-slate-900">{{ number(report.current.itemsSold) }}</p></div>
            <div class="rounded-2xl border border-slate-200 bg-white p-4"><p class="text-xs text-slate-500">پوشش بهای تمام‌شده</p><p class="mt-2 text-lg font-black text-slate-900">{{ number(report.current.costCoveragePercent) }}٪</p></div>
          </section>
        }
      }

      <section aria-labelledby="modules-title">
        <div class="mb-4"><h2 id="modules-title" class="text-lg font-bold text-slate-900">دسترسی سریع به بخش‌ها</h2><p class="mt-1 text-sm text-slate-500">مدیریت روزمره فروشگاه</p></div>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <a routerLink="/admin/products" class="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-200 hover:shadow-md"><span class="text-xl text-indigo-600">▣</span><h3 class="mt-3 text-sm font-bold text-slate-800">محصولات</h3></a>
          <a routerLink="/admin/orders" class="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-200 hover:shadow-md"><span class="text-xl text-sky-600">▤</span><h3 class="mt-3 text-sm font-bold text-slate-800">سفارش‌ها</h3></a>
          <a routerLink="/admin/returns" class="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-200 hover:shadow-md"><span class="text-xl text-amber-600">↩</span><h3 class="mt-3 text-sm font-bold text-slate-800">مرجوعی‌ها</h3></a>
          <a routerLink="/admin/discounts" class="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-200 hover:shadow-md"><span class="text-xl text-fuchsia-600">％</span><h3 class="mt-3 text-sm font-bold text-slate-800">تخفیف‌ها</h3></a>
          <a routerLink="/admin/users" class="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-200 hover:shadow-md"><span class="text-xl text-violet-600">♙</span><h3 class="mt-3 text-sm font-bold text-slate-800">کاربران</h3></a>
        </div>
      </section>
    </div>
  `,
})
export class DashboardPage {
  private readonly reports = inject(ReportsApiService);
  protected readonly Math = Math;
  protected readonly periods = [{ days: 7, label: '۷ روز' }, { days: 30, label: '۳۰ روز' }, { days: 90, label: '۹۰ روز' }, { days: 365, label: 'یک سال' }];
  protected readonly selectedDays = signal(30);
  protected readonly loading = signal(true);
  protected readonly hasReportAccess = signal(true);
  protected readonly loadError = signal('');
  protected readonly lastUpdated = signal('');
  protected readonly summary = signal<SummaryReport | null>(null);
  protected readonly salesTrend = signal<SalesPoint[]>([]);
  protected readonly topProducts = signal<TopProduct[]>([]);
  protected readonly breakdown = signal<ReportChartItem[]>([]);
  protected readonly inventory = signal<InventoryReport | null>(null);
  protected readonly customers = signal<CustomerReport | null>(null);
  protected readonly operations = signal<OperationsReport | null>(null);
  protected readonly discounts = signal<ReportChartItem[]>([]);
  protected readonly rangeLabel = signal('');
  protected readonly maxSales = signal(1);
  protected readonly maxProductRevenue = signal(1);

  constructor() { this.load(); }

  protected setPeriod(days: number): void {
    if (this.selectedDays() === days) return;
    this.selectedDays.set(days);
    this.load();
  }

  protected load(): void {
    const now = new Date();
    const today = this.tehranDateParts(now);
    const to = new Date(Date.UTC(today.year, today.month - 1, today.day, 12));
    const from = new Date(Date.UTC(today.year, today.month - 1, today.day - this.selectedDays() + 1, 12));
    const range: ReportRange = { from: this.dateKey(from), to: this.dateKey(to) };
    const interval = this.selectedDays() > 180 ? 'month' : this.selectedDays() > 45 ? 'week' : 'day';
    this.rangeLabel.set(`${this.faDate(from)} تا ${this.faDate(to)}`);
    this.loading.set(true);
    this.loadError.set('');
    this.hasReportAccess.set(true);

    forkJoin({
      summary: this.reports.getSummary(range).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of(null); })),
      trend: this.reports.getSalesTrend(range, interval).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })),
      products: this.reports.getTopProducts(range, 'revenue', 6).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })),
      breakdown: this.reports.getSalesBreakdown(range, 'category').pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })),
      inventory: this.reports.getInventory(5).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of(null); })),
      customers: this.reports.getCustomers(range).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of(null); })),
      operations: this.reports.getOperations(range).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of(null); })),
      discounts: this.reports.getDiscounts(range).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })),
    }).subscribe((result) => {
      this.summary.set(result.summary);
      this.salesTrend.set(result.trend);
      this.topProducts.set(result.products);
      this.breakdown.set(result.breakdown);
      this.inventory.set(result.inventory);
      this.customers.set(result.customers);
      this.operations.set(result.operations);
      this.discounts.set(result.discounts);
      this.maxSales.set(Math.max(1, ...result.trend.map((point) => point.sales), ...result.trend.map((point) => Math.max(0, point.grossProfit))));
      this.maxProductRevenue.set(Math.max(1, ...result.products.map((item) => item.revenue)));
      this.lastUpdated.set(new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' }).format(new Date()));
      if (!result.summary && this.hasReportAccess()) this.loadError.set('دریافت گزارش‌های اصلی کامل نشد. لطفاً دوباره تلاش کنید.');
      this.loading.set(false);
    });
  }

  private handleEndpointError(error: unknown): void {
    if (error instanceof HttpErrorResponse && error.status === 403) this.hasReportAccess.set(false);
    else this.loadError.set('بخشی از گزارش‌ها دریافت نشد؛ سایر اطلاعات در صورت دسترسی نمایش داده می‌شوند.');
  }

  protected money(value: number): string {
    return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 }).format(value) + ' تومان';
  }
  protected number(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 }).format(value); }
  protected bar(value: number, max: number): number { return value <= 0 ? 1 : Math.max(2, Math.min(100, value * 100 / Math.max(1, max))); }
  protected percent(value: number, total: number): number { return total > 0 ? Math.max(0, Math.min(100, value * 100 / total)) : 0; }
  protected breakdownTotal(): number { return this.breakdown().reduce((sum, item) => sum + item.value, 0); }
  protected orderStatusTotal(): number { return this.operations()?.orderStatuses.reduce((sum, item) => sum + item.count, 0) ?? 0; }
  protected delta(current: number, previous: number): string {
    if (previous === 0) return current === 0 ? 'بدون تغییر' : 'دوره قبل صفر';
    const value = ((current - previous) / Math.abs(previous)) * 100;
    return `${value > 0 ? '+' : ''}${new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(value)}٪`;
  }
  protected deltaClass(current: number, previous: number): string {
    if (current === previous) return 'font-bold text-slate-500';
    return current > previous ? 'font-bold text-emerald-600' : 'font-bold text-rose-600';
  }
  private tehranDateParts(date: Date): { year: number; month: number; day: number } {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    return { year: Number(parts.find((part) => part.type === 'year')?.value), month: Number(parts.find((part) => part.type === 'month')?.value), day: Number(parts.find((part) => part.type === 'day')?.value) };
  }
  private dateKey(date: Date): string { return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`; }
  private faDate(date: Date): string { return new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date); }
}
