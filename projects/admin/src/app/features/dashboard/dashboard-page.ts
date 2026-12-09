import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import { catchError, forkJoin, of } from 'rxjs';
import { ReportRange, ReportsApiService, SalesPoint, SummaryReport, TopProduct } from '../../core/reports/reports-api.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, HasPermissionDirective],
  template: `
    <div class="admin-dashboard space-y-7">
      <section class="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-6 text-slate-900 shadow-sm sm:p-9">
        <div class="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div class="max-w-2xl">
            <p class="text-sm font-semibold text-indigo-600">نمای کلی فروشگاه</p>
            <h1 class="mt-3 text-2xl font-black leading-relaxed sm:text-3xl">داشبورد مدیریتی</h1>
            <p class="mt-2 text-sm leading-8 text-slate-600">نمای سریع عملکرد فروشگاه، روند فروش و محصولاتی که بیشترین درآمد را ایجاد کرده‌اند.</p>
          </div>
          @if (hasReportAccess()) {
          <div class="flex flex-wrap items-center gap-2">
            @for (option of periods; track option.days) {
              <button type="button" (click)="setPeriod(option.days)" [class]="selectedDays() === option.days ? 'rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm' : 'rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100'">{{ option.label }}</button>
            }
            <button type="button" (click)="load()" [disabled]="loading()" class="flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 disabled:opacity-50" title="به‌روزرسانی گزارش‌ها" aria-label="به‌روزرسانی گزارش‌ها">↻</button>
          </div>
          }
        </div>
        <div class="relative mt-7 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
          <span>بازه گزارش: {{ rangeLabel() }}</span><span>آخرین دریافت: {{ lastUpdated() || '—' }}</span>
        </div>
      </section>

      @if (loading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">در حال دریافت گزارش‌های فروشگاه...</div>
      } @else if (!hasReportAccess()) {
        <div role="alert" class="rounded-2xl border border-slate-200 bg-amber-50 p-5 text-sm leading-7 text-amber-700">
          حساب کاربری شما مجوز مشاهده گزارش‌ها را ندارد. برای نمایش این بخش، مدیر سیستم باید مجوز <span dir="ltr" class="font-bold">orders.view</span> را به نقش شما اختصاص دهد.
        </div>
      } @else {
        @if (loadError()) {
          <div role="alert" class="rounded-xl border border-slate-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ loadError() }}</div>
        }
        @if (summary(); as report) {
          <section class="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">فروش ناخالص</span><span class="flex size-10 items-center justify-center rounded-xl bg-indigo-50 text-lg text-indigo-700">↗</span></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ money(report.current.sales) }}</div>
              <div class="mt-3 flex items-center gap-2 text-xs"><span [class]="deltaClass(report.current.sales, report.previous.sales)">{{ delta(report.current.sales, report.previous.sales) }}</span><span class="text-slate-400">نسبت به دوره قبل</span></div>
            </article>
            @if (canSeeProfit()) { <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">سود ناخالص</span><span class="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700">✳</span></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ money(report.current.grossProfit) }}</div>
              <div class="mt-3 flex items-center gap-2 text-xs"><span [class]="deltaClass(report.current.grossProfit, report.previous.grossProfit)">{{ delta(report.current.grossProfit, report.previous.grossProfit) }}</span><span class="text-slate-400">نسبت به دوره قبل</span></div>
            </article> }
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">سفارش‌های پرداخت‌شده</span><span class="flex size-10 items-center justify-center rounded-xl bg-sky-50 text-lg text-sky-700">▤</span></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ number(report.current.orders) }}</div>
              <div class="mt-3 flex items-center gap-2 text-xs"><span [class]="deltaClass(report.current.orders, report.previous.orders)">{{ delta(report.current.orders, report.previous.orders) }}</span><span class="text-slate-400">نسبت به دوره قبل</span></div>
            </article>
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">میانگین ارزش سفارش</span><span class="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-lg text-indigo-600">◈</span></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ money(report.current.averageOrderValue) }}</div>
              <div class="mt-3 text-xs text-slate-400">فروش تقسیم بر تعداد سفارش‌ها</div>
            </article>
          </section>

          <section class="grid gap-5">
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div><h2 class="font-bold text-slate-900">روند فروش</h2><p class="mt-1 text-xs text-slate-500">مقایسه مبلغ فروش و سود ناخالص در طول دوره</p></div>
                <div class="flex items-center gap-4 text-xs text-slate-500"><span class="flex items-center gap-2"><i class="size-2.5 rounded-full bg-indigo-600"></i>فروش</span>@if (canSeeProfit()) { <span class="flex items-center gap-2"><i class="size-2.5 rounded-full bg-emerald-600"></i>سود ناخالص</span> }</div>
              </div>
              @if (salesTrend().length) {
                <div class="mt-7 flex h-52 items-end gap-1.5 border-b border-slate-100 pb-1 sm:gap-2">
                  @for (point of salesTrend(); track point.start) {
                    <div class="group flex h-full min-w-0 flex-1 items-end justify-center gap-0.5" [title]="point.label + ' | فروش: ' + money(point.sales) + ' | سود: ' + money(point.grossProfit)">
                      <div class="w-2/5 max-w-5 rounded-t-md bg-indigo-600 transition-all group-hover:bg-indigo-600" [style.height.%]="bar(point.sales, maxSales())"></div>
                      @if (canSeeProfit()) { <div class="w-2/5 max-w-5 rounded-t-md bg-emerald-600 transition-all group-hover:bg-emerald-600" [style.height.%]="bar(Math.max(0, point.grossProfit), maxSales())"></div> }
                    </div>
                  }
                </div>
                <div class="mt-3 flex justify-between gap-2 text-[10px] text-slate-400"><span>{{ salesTrend()[0].label }}</span><span>{{ salesTrend()[Math.floor(salesTrend().length / 2)].label }}</span><span>{{ salesTrend()[salesTrend().length - 1].label }}</span></div>
              } @else { <div class="mt-8 rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-400">در این بازه داده‌ای برای نمودار فروش وجود ندارد.</div> }
            </article>


          </section>

          <section class="grid gap-5">
            @if (canViewProducts()) { <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div class="flex items-center justify-between gap-3"><div><h2 class="font-bold text-slate-900">محصولات پرفروش</h2><p class="mt-1 text-xs text-slate-500">مرتب‌شده بر اساس درآمد فروش در بازه انتخابی</p></div><a *appHasPermission="['products.view', 'discounts.manage', 'blog.write', 'seo.manage']" routerLink="/admin/products" class="text-xs font-semibold text-indigo-600 hover:text-indigo-700">همه محصولات ←</a></div>
              <div class="mt-5 space-y-4">
                @for (item of topProducts(); track item.productId; let i = $index) {
                  <div class="flex items-center gap-3"><span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-xs font-bold text-slate-500">{{ number(i + 1) }}</span><div class="min-w-0 flex-1"><div class="mb-2 flex flex-wrap items-center justify-between gap-2"><span class="truncate text-sm font-semibold text-slate-700">{{ item.productName }}</span><span class="text-xs font-bold tabular-nums text-slate-700">{{ money(item.revenue) }}</span></div><div class="h-2 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-indigo-600" [style.width.%]="bar(item.revenue, maxProductRevenue())"></div></div><p class="mt-1 text-[11px] text-slate-400">{{ number(item.quantity) }} عدد فروخته‌شده</p></div></div>
                } @empty { <p class="py-8 text-center text-sm text-slate-400">هنوز فروشی برای محصولات ثبت نشده است.</p> }
              </div>
            </article> }

          </section>




        }
      }

      <section aria-labelledby="modules-title">
        <div class="mb-4"><h2 id="modules-title" class="text-lg font-bold text-slate-900">دسترسی سریع به بخش‌ها</h2><p class="mt-1 text-sm text-slate-500">مدیریت روزمره فروشگاه</p></div>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <a *appHasPermission="'products.view'" routerLink="/admin/products" class="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-200 hover:shadow-md"><span class="text-xl text-indigo-600">▣</span><h3 class="mt-3 text-sm font-bold text-slate-800">محصولات</h3></a>
          <a *appHasPermission="'orders.view'" routerLink="/admin/orders" class="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-200 hover:shadow-md"><span class="text-xl text-sky-700">▤</span><h3 class="mt-3 text-sm font-bold text-slate-800">سفارش‌ها</h3></a>
          <a *appHasPermission="'orders.view'" routerLink="/admin/returns" class="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-200 hover:shadow-md"><span class="text-xl text-amber-700">↩</span><h3 class="mt-3 text-sm font-bold text-slate-800">مرجوعی‌ها</h3></a>
          <a *appHasPermission="'discounts.view'" routerLink="/admin/discounts" class="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-200 hover:shadow-md"><span class="text-xl text-indigo-600">％</span><h3 class="mt-3 text-sm font-bold text-slate-800">تخفیف‌ها</h3></a>
          <a *appHasPermission="'users.view'" routerLink="/admin/users" class="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-200 hover:shadow-md"><span class="text-xl text-indigo-600">♙</span><h3 class="mt-3 text-sm font-bold text-slate-800">کاربران</h3></a>
        </div>
      </section>
    </div>
  `,

  styles: [`
    :host { display: block; color: var(--color-text); }
    .admin-dashboard { min-width: 0; }
    .admin-dashboard > section:first-child {
      border-color: var(--color-card-border);
      border-radius: var(--app-radius-card, 10px);
      background: var(--color-card-background);
      color: var(--color-text);
      box-shadow: 0 2px 12px var(--color-shadow);
    }
    .admin-dashboard article {
      min-width: 0;
      border-color: var(--color-card-border);
      border-radius: var(--app-radius-card, 10px);
      background: var(--color-card-background);
      color: var(--color-text);
      box-shadow: 0 1px 5px var(--color-shadow);
    }
    .admin-dashboard h1,
    .admin-dashboard h2,
    .admin-dashboard h3 { color: var(--color-heading); }
    .admin-dashboard p,
    .admin-dashboard span { min-width: 0; }
    .admin-dashboard button,
    .admin-dashboard a { border-radius: var(--app-radius-control, 6px); }
    .admin-dashboard [class*="bg-indigo-600"] { background: var(--color-primary); }
    .admin-dashboard [class*="bg-emerald-600"] { background: var(--color-success); }
    .admin-dashboard [class*="text-indigo-"] { color: var(--color-link); }
    .admin-dashboard [class*="text-slate-"] { color: var(--color-text-muted); }
    .admin-dashboard [class*="border-slate-"] { border-color: var(--color-border); }
    .admin-dashboard [class*="bg-slate-"] { background-color: var(--color-surface); }
    .admin-dashboard [class*="rounded-2xl"],
    .admin-dashboard [class*="rounded-xl"] { border-radius: var(--app-radius-card, 10px); }
    .admin-dashboard [class*="rounded-full"] { border-radius: 9999px; }
    @media (max-width: 640px) {
      .admin-dashboard { gap: 1.25rem; }
      .admin-dashboard > section:first-child { padding: 1.1rem; }
      .admin-dashboard article { padding: 1rem; }
      .admin-dashboard [class*="text-2xl"] { font-size: 1.25rem; }
    }
  `],
})
export class DashboardPage {
  private readonly auth = inject(AuthService);
  private readonly reports = inject(ReportsApiService);
  protected readonly Math = Math;
  protected readonly periods = [{ days: 7, label: '۷ روز' }, { days: 30, label: '۳۰ روز' }, { days: 90, label: '۹۰ روز' }, { days: 365, label: 'یک سال' }];
  protected readonly selectedDays = signal(30);
  protected readonly loading = signal(true);
  protected readonly hasReportAccess = signal(this.auth.hasPermission('orders.view'));
  protected canSeeProfit(): boolean { return this.auth.hasPermission('reports.profit'); }
  protected canViewProducts(): boolean { return this.auth.hasPermission('products.view') || this.auth.hasPermission('orders.view'); }
  protected readonly loadError = signal('');
  protected readonly lastUpdated = signal('');
  protected readonly summary = signal<SummaryReport | null>(null);
  protected readonly salesTrend = signal<SalesPoint[]>([]);
  protected readonly topProducts = signal<TopProduct[]>([]);
  protected readonly rangeLabel = signal('');
  protected readonly maxSales = signal(1);
  protected readonly maxProductRevenue = signal(1);

  constructor() {
    if (this.hasReportAccess()) this.load();
    else this.loading.set(false);
  }

  protected setPeriod(days: number): void {
    if (!this.hasReportAccess() || this.selectedDays() === days) return;
    this.selectedDays.set(days);
    this.load();
  }

  protected load(): void {
    if (!this.auth.hasPermission('orders.view')) {
      this.hasReportAccess.set(false);
      this.loading.set(false);
      return;
    }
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
      products: (this.auth.hasPermission('products.view') || this.auth.hasPermission('orders.view')) ? this.reports.getTopProducts(range, 'revenue', 6).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })) : of([]),
    }).subscribe((result) => {
      this.summary.set(result.summary);
      this.salesTrend.set(result.trend);
      this.topProducts.set(result.products);
      this.maxSales.set(Math.max(1, ...result.trend.map((point) => point.sales), ...result.trend.map((point) => Math.max(0, point.grossProfit))));
      this.maxProductRevenue.set(Math.max(1, ...result.products.map((item) => item.revenue)));
      this.lastUpdated.set(new Intl.DateTimeFormat('fa-IR-u-ca-persian', { hour: '2-digit', minute: '2-digit' }).format(new Date()));
      if (!result.summary && this.hasReportAccess()) this.loadError.set('دریافت گزارش‌های اصلی کامل نشد. لطفاً دوباره تلاش کنید.');
      this.loading.set(false);
    });
  }

  private handleEndpointError(error: unknown): void {
    if (error instanceof HttpErrorResponse && error.status === 403) this.loadError.set('برای دریافت بخشی از گزارش‌ها مجوز لازم را ندارید.');
    else this.loadError.set('بخشی از گزارش‌ها دریافت نشد؛ سایر اطلاعات در صورت دسترسی نمایش داده می‌شوند.');
  }

  protected money(value: number): string {
    return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 }).format(value) + ' تومان';
  }
  protected number(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 0 }).format(value); }
  protected bar(value: number, max: number): number { return value <= 0 ? 1 : Math.max(2, Math.min(100, value * 100 / Math.max(1, max))); }
  protected percent(value: number, total: number): number { return total > 0 ? Math.max(0, Math.min(100, value * 100 / total)) : 0; }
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
  private faDate(date: Date): string { return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date); }
}
