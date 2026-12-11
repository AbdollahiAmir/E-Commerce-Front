import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import { IconComponent } from '../../shared/ui/icon.component';
import { catchError, forkJoin, of } from 'rxjs';
import { ReportRange, ReportsApiService, SalesPoint, SummaryReport, TopProduct } from '../../core/reports/reports-api.service';
import { DashboardShortcut, DashboardShortcutsApiService } from '../../core/dashboard/dashboard-shortcuts-api.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, HasPermissionDirective, IconComponent],
  template: `
    <div class="admin-dashboard space-y-7">
      <section class="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-white p-6 text-slate-900 shadow-sm sm:p-9">
        <div class="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div class="max-w-2xl">
            <p class="text-sm font-semibold text-indigo-600">نمای کلی فروشگاه</p>
            <h1 class="mt-3 text-2xl font-black leading-relaxed sm:text-3xl">داشبورد مدیریتی</h1>
            <p class="mt-2 text-sm leading-8 text-slate-600">نمای کلی فروشگاه بر اساس گزارش‌ها و میانبرهایی که انتخاب می‌کنید.</p>
          </div>
          @if (hasSelectedDashboardReports() && hasReportAccess()) {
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
      } @else if (hasSelectedDashboardReports() && !hasReportAccess()) {
        <div role="alert" class="rounded-2xl border border-slate-200 bg-amber-50 p-5 text-sm leading-7 text-amber-700">
          حساب کاربری شما مجوز مشاهده گزارش‌ها را ندارد. برای نمایش این بخش، مدیر سیستم باید مجوز <span dir="ltr" class="font-bold">orders.view</span> را به نقش شما اختصاص دهد.
        </div>
      } @else {
        @if (loadError()) {
          <div role="alert" class="rounded-xl border border-slate-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ loadError() }}</div>
        }
        <div class="dashboard-report-grid grid gap-5">
        @if (isReportSelected('report.summary') && summary(); as report) {
          <section class="dashboard-report-tile grid gap-4 sm:grid-cols-2 2xl:grid-cols-4" [style.order]="shortcutOrder('report.summary')" [attr.draggable]="shortcutEditorOpen() ? 'true' : null" (dragstart)="shortcutEditorOpen() && onShortcutDragStart($event, 'report.summary')" (dragover)="shortcutEditorOpen() && onShortcutDragOver($event)" (drop)="shortcutEditorOpen() && onShortcutDrop($event, 'report.summary')" (dragend)="onShortcutDragEnd()" (pointerenter)="shortcutEditorOpen() && onShortcutPointerEnter('report.summary')">
            @if (shortcutEditorOpen()) { <div class="col-span-full flex items-center justify-between border-b border-indigo-200 pb-2"><button type="button" (pointerdown)="onShortcutPointerDown($event, 'report.summary')" (pointerup)="onShortcutPointerUp()" class="cursor-grab touch-none text-lg">⠿</button><button type="button" (click)="removeShortcutKey('report.summary')" class="text-rose-600">× حذف گزارش خلاصه</button></div> }
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">فروش ناخالص</span><app-icon name="chart" size="20" class="text-indigo-700" /></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ money(report.current.sales) }}</div>
              <div class="mt-3 flex items-center gap-2 text-xs"><span [class]="deltaClass(report.current.sales, report.previous.sales)">{{ delta(report.current.sales, report.previous.sales) }}</span><span class="text-slate-400">نسبت به دوره قبل</span></div>
            </article>
            @if (canSeeProfit()) { <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">سود ناخالص</span><span class="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700">✳</span></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ money(report.current.grossProfit) }}</div>
              <div class="mt-3 flex items-center gap-2 text-xs"><span [class]="deltaClass(report.current.grossProfit, report.previous.grossProfit)">{{ delta(report.current.grossProfit, report.previous.grossProfit) }}</span><span class="text-slate-400">نسبت به دوره قبل</span></div>
            </article> }
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">سفارش‌های پرداخت‌شده</span><app-icon name="newspaper" size="20" class="text-sky-700" /></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ number(report.current.orders) }}</div>
              <div class="mt-3 flex items-center gap-2 text-xs"><span [class]="deltaClass(report.current.orders, report.previous.orders)">{{ delta(report.current.orders, report.previous.orders) }}</span><span class="text-slate-400">نسبت به دوره قبل</span></div>
            </article>
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex items-center justify-between"><span class="text-sm font-semibold text-slate-500">میانگین ارزش سفارش</span><span class="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-lg text-indigo-600">◈</span></div>
              <div class="mt-4 text-2xl font-black tabular-nums text-slate-900">{{ money(report.current.averageOrderValue) }}</div>
              <div class="mt-3 text-xs text-slate-400">فروش تقسیم بر تعداد سفارش‌ها</div>
            </article>
          </section>
        }

        @if (isReportSelected('report.sales-trend')) {
          <section class="dashboard-report-tile grid gap-5" [style.order]="shortcutOrder('report.sales-trend')" [attr.draggable]="shortcutEditorOpen() ? 'true' : null" (dragstart)="shortcutEditorOpen() && onShortcutDragStart($event, 'report.sales-trend')" (dragover)="shortcutEditorOpen() && onShortcutDragOver($event)" (drop)="shortcutEditorOpen() && onShortcutDrop($event, 'report.sales-trend')" (dragend)="onShortcutDragEnd()" (pointerenter)="shortcutEditorOpen() && onShortcutPointerEnter('report.sales-trend')">
            @if (shortcutEditorOpen()) { <div class="flex items-center justify-between border-b border-indigo-200 pb-2"><button type="button" (pointerdown)="onShortcutPointerDown($event, 'report.sales-trend')" (pointerup)="onShortcutPointerUp()" class="cursor-grab touch-none text-lg">⠿</button><button type="button" (click)="removeShortcutKey('report.sales-trend')" class="text-rose-600">× حذف گزارش روند فروش</button></div> }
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
        }

        @if (isReportSelected('report.top-products') && canViewProducts()) {
          <section class="dashboard-report-tile grid gap-5" [style.order]="shortcutOrder('report.top-products')" [attr.draggable]="shortcutEditorOpen() ? 'true' : null" (dragstart)="shortcutEditorOpen() && onShortcutDragStart($event, 'report.top-products')" (dragover)="shortcutEditorOpen() && onShortcutDragOver($event)" (drop)="shortcutEditorOpen() && onShortcutDrop($event, 'report.top-products')" (dragend)="onShortcutDragEnd()" (pointerenter)="shortcutEditorOpen() && onShortcutPointerEnter('report.top-products')">
            @if (shortcutEditorOpen()) { <div class="flex items-center justify-between border-b border-indigo-200 pb-2"><button type="button" (pointerdown)="onShortcutPointerDown($event, 'report.top-products')" (pointerup)="onShortcutPointerUp()" class="cursor-grab touch-none text-lg">⠿</button><button type="button" (click)="removeShortcutKey('report.top-products')" class="text-rose-600">× حذف گزارش محصولات پرفروش</button></div> }
            @if (canViewProducts()) { <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div class="flex items-center justify-between gap-3"><div><h2 class="font-bold text-slate-900">محصولات پرفروش</h2><p class="mt-1 text-xs text-slate-500">مرتب‌شده بر اساس درآمد فروش در بازه انتخابی</p></div><a *appHasPermission="['products.view', 'discounts.manage', 'blog.write', 'seo.manage']" routerLink="/admin/products" class="text-xs font-semibold text-indigo-600 hover:text-indigo-700">همه محصولات <app-icon name="arrow-left" size="14" /></a></div>
              <div class="mt-5 space-y-4">
                @for (item of topProducts(); track item.productId; let i = $index) {
                  <div class="flex items-center gap-3"><span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-xs font-bold text-slate-500">{{ number(i + 1) }}</span><div class="min-w-0 flex-1"><div class="mb-2 flex flex-wrap items-center justify-between gap-2"><span class="truncate text-sm font-semibold text-slate-700">{{ item.productName }}</span><span class="text-xs font-bold tabular-nums text-slate-700">{{ money(item.revenue) }}</span></div><div class="h-2 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full bg-indigo-600" [style.width.%]="bar(item.revenue, maxProductRevenue())"></div></div><p class="mt-1 text-[11px] text-slate-400">{{ number(item.quantity) }} عدد فروخته‌شده</p></div></div>
                } @empty { <p class="py-8 text-center text-sm text-slate-400">هنوز فروشی برای محصولات ثبت نشده است.</p> }
              </div>
            </article> }

          </section>
        }
      }

        </div>
      <section aria-labelledby="modules-title">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 id="modules-title" class="text-lg font-bold text-slate-900">میانبرهای من</h2><p class="mt-1 text-sm text-slate-500">دسترسی سریع به بخش‌های منتخب</p></div>
          <button type="button" (click)="openShortcutEditor()" class="inline-flex items-center gap-2 border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"><app-icon name="settings" size="16" /> ویرایش چیدمان داشبورد</button>
        </div>
        @if (shortcutsLoading()) {
          <p class="py-6 text-center text-sm text-slate-500">در حال دریافت میانبرها...</p>
        } @else if (shortcutsError()) {
          <p role="alert" class="border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{{ shortcutsError() }}</p>
        } @else if (selectedShortcutLinks().length) {
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            @for (item of selectedShortcutLinks(); track item.key) {
              <a [routerLink]="shortcutRoute(item)" class="flex min-h-28 flex-col items-start border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-sm">
                <app-icon [name]="shortcutIcon(item)" size="21" class="text-indigo-600" />
                <h3 class="mt-3 text-sm font-bold text-slate-800">{{ item.title }}</h3>
                <span class="mt-1 text-xs text-slate-400">{{ item.kind === 'report' ? 'گزارش' : item.group }}</span>
              </a>
            }
          </div>
        } @else {
          <div class="border border-dashed border-slate-300 bg-white px-5 py-9 text-center">
            <p class="text-sm text-slate-600">میانبری برای دسترسی سریع انتخاب نکرده‌اید.</p>
            <button type="button" (click)="openShortcutEditor()" class="mt-3 text-sm font-bold text-indigo-600">انتخاب و مرتب‌سازی میانبرها و گزارش‌ها</button>
          </div>
        }
      </section>

      @if (shortcutEditorOpen()) {
        <section aria-labelledby="shortcut-editor-title" class="border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <header class="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div><h2 id="shortcut-editor-title" class="text-lg font-bold text-slate-900">شخصی‌سازی داشبورد</h2><p class="mt-1 text-sm text-slate-500">میانبرها و گزارش‌های موردنیاز را انتخاب کنید و ترتیب موارد منتخب را با کشیدن جابه‌جا کنید.</p></div>
              <button type="button" (click)="closeShortcutEditor()" aria-label="بستن" class="flex size-9 shrink-0 items-center justify-center border border-slate-200 text-slate-500 hover:bg-slate-50">×</button>
            </header>
          <div class="space-y-6">
              <section>
                <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div><h3 class="text-sm font-bold text-slate-800">چیدمان داشبورد</h3><p class="mt-1 text-xs text-slate-500">باکس‌های انتخاب‌شده را بکشید و در جای دلخواه مرتب کنید.</p></div>
                  <span class="text-xs font-semibold text-slate-500">{{ selectedShortcuts().length }} از {{ maxShortcuts() }} باکس</span>
                </div>
                @if (selectedShortcuts().length) {
                  <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    @for (item of selectedShortcuts(); track item.key; let i = $index) {
                      <article draggable="true" (dragstart)="onShortcutDragStart($event, item.key)" (dragover)="onShortcutDragOver($event)" (drop)="onShortcutDrop($event, item.key)" (dragend)="onShortcutDragEnd()" (pointerenter)="onShortcutPointerEnter(item.key)" (pointerup)="onShortcutPointerUp()" (pointercancel)="onShortcutPointerUp()" [class.opacity-40]="draggedShortcutKey() === item.key" class="relative flex min-h-32 flex-col border border-indigo-200 bg-indigo-50/60 p-3 sm:p-4">
                        <div class="mb-3 flex items-center justify-between gap-2">
                          <span class="flex size-7 items-center justify-center border border-indigo-200 bg-white text-xs font-bold text-indigo-700">{{ number(i + 1) }}</span>
                          <button type="button" (pointerdown)="onShortcutPointerDown($event, item.key)" (pointerup)="onShortcutPointerUp()" (pointercancel)="onShortcutPointerUp()" aria-label="کشیدن برای جابه‌جایی" class="cursor-grab touch-none text-lg text-slate-400">⠿</button>
                        </div>
                        <span class="text-sm font-bold text-slate-800">{{ item.title }}</span>
                        <span class="mt-1 text-[11px] text-slate-500">{{ item.kind === 'report' ? 'باکس گزارش' : item.group }}</span>
                        <button type="button" (click)="toggleShortcut(item)" aria-label="حذف از داشبورد" class="absolute bottom-2 left-2 flex size-7 items-center justify-center border border-rose-200 bg-white text-rose-600 hover:bg-rose-50">×</button>
                      </article>
                    }
                  </div>
                } @else {
                  <p class="border border-dashed border-slate-300 p-6 text-center text-sm text-slate-400">هنوز باکسی به داشبورد اضافه نکرده‌اید.</p>
                }
              </section>
              <section>
                <div class="mb-3"><h3 class="text-sm font-bold text-slate-800">افزودن باکس</h3><p class="mt-1 text-xs text-slate-500">برای اضافه یا حذف هر مورد، روی باکس آن کلیک کنید.</p></div>
                <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  @for (item of shortcutCatalog(); track item.key) {
                    <button type="button" (click)="toggleShortcut(item)" [disabled]="!isShortcutSelected(item.key) && selectedShortcuts().length >= maxShortcuts()" [class.border-indigo-300]="isShortcutSelected(item.key)" [class.bg-indigo-50]="isShortcutSelected(item.key)" class="flex min-h-24 flex-col items-start justify-between gap-3 border border-slate-200 bg-white p-3 text-right transition hover:border-indigo-300 disabled:cursor-not-allowed disabled:opacity-40 sm:p-4">
                      <span class="text-sm font-semibold text-slate-800">{{ item.title }}</span>
                      <span class="flex w-full items-center justify-between gap-2 text-[11px] text-slate-500"><span>{{ item.kind === 'report' ? 'گزارش' : item.group }}</span><span class="flex size-6 items-center justify-center border" [class.border-indigo-300]="isShortcutSelected(item.key)" [class.bg-indigo-600]="isShortcutSelected(item.key)" [class.text-white]="isShortcutSelected(item.key)">{{ isShortcutSelected(item.key) ? '✓' : '+' }}</span></span>
                    </button>
                  }
                </div>
              </section>
            </div>
          <footer class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <p class="text-xs text-slate-500">حداکثر {{ maxShortcuts() }} میانبر قابل انتخاب است.</p>
              <div class="flex items-center gap-2">
                <button type="button" (click)="closeShortcutEditor()" class="border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">انصراف</button>
                <button type="button" (click)="saveShortcuts()" [disabled]="savingShortcuts()" class="bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{{ savingShortcuts() ? 'در حال ذخیره...' : 'ذخیره ترتیب' }}</button>
              </div>
            </footer>
        </section>
      }
    </div>
  `,

  styles: [`
    :host { display: block; color: var(--color-text); }
    .admin-dashboard { min-width: 0; }\n    .dashboard-report-grid { min-width: 0; }\n    .dashboard-report-tile { min-width: 0; }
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
  private readonly shortcutsApi = inject(DashboardShortcutsApiService);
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
  protected readonly shortcutCatalog = signal<DashboardShortcut[]>([]);
  protected readonly selectedShortcuts = signal<DashboardShortcut[]>([]);
  protected readonly maxShortcuts = signal(8);
  protected readonly shortcutsLoading = signal(true);
  protected readonly shortcutsError = signal('');
  protected readonly shortcutEditorOpen = signal(false);
  protected readonly savingShortcuts = signal(false);
  protected readonly draggedShortcutKey = signal<string | null>(null);

  constructor() {
    this.loadShortcuts();
  }

  private loadShortcuts(): void {
    forkJoin({ catalog: this.shortcutsApi.getCatalog(), selection: this.shortcutsApi.getSelection() }).subscribe({
      next: ({ catalog, selection }) => {
        this.shortcutCatalog.set(catalog);
        this.selectedShortcuts.set(selection.items);
        this.maxShortcuts.set(selection.maxShortcuts);
        this.shortcutsLoading.set(false);
        if (this.hasSelectedDashboardReports()) this.load();
        else this.loading.set(false);
      },
      error: () => {
        this.shortcutsError.set('دریافت تنظیمات داشبورد ناموفق بود. لطفاً صفحه را تازه‌سازی کنید.');
        this.shortcutsLoading.set(false);
        this.loading.set(false);
      },
    });
  }

  protected shortcutOrder(key: string): number { return this.selectedShortcuts().findIndex((item) => item.key === key); }\n  protected removeShortcutKey(key: string): void { this.selectedShortcuts.set(this.selectedShortcuts().filter((item) => item.key !== key)); }\n  protected isDashboardReport(key: string): boolean { return ['report.summary', 'report.sales-trend', 'report.top-products'].includes(key); }
  protected isReportSelected(key: string): boolean { return this.selectedShortcuts().some((item) => item.key === key); }
  protected hasSelectedDashboardReports(): boolean { return this.selectedShortcuts().some((item) => this.isDashboardReport(item.key)); }
  protected selectedShortcutLinks(): DashboardShortcut[] { return this.selectedShortcuts().filter((item) => !this.isDashboardReport(item.key)); }
  protected openShortcutEditor(): void { this.shortcutEditorOpen.set(true); }
  protected closeShortcutEditor(): void {
    if (this.savingShortcuts()) return;
    this.shortcutEditorOpen.set(false);
    this.draggedShortcutKey.set(null);
  }
  protected isShortcutSelected(key: string): boolean {
    return this.selectedShortcuts().some((item) => item.key === key);
  }
  protected toggleShortcut(item: DashboardShortcut): void {
    const current = this.selectedShortcuts();
    if (current.some((entry) => entry.key === item.key)) {
      this.selectedShortcuts.set(current.filter((entry) => entry.key !== item.key));
      return;
    }
    if (current.length >= this.maxShortcuts()) return;
    this.selectedShortcuts.set([...current, item]);
  }
  protected onShortcutDragStart(event: DragEvent, key: string): void {
    this.draggedShortcutKey.set(key);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', key);
    }
  }
  protected onShortcutDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  }
  protected onShortcutDrop(event: DragEvent, targetKey: string): void {
    event.preventDefault();
    const sourceKey = this.draggedShortcutKey() || event.dataTransfer?.getData('text/plain');
    if (sourceKey) this.reorderShortcut(sourceKey, targetKey);
    this.draggedShortcutKey.set(null);
  }
  protected onShortcutPointerDown(event: PointerEvent, key: string): void {
    event.preventDefault();
    this.draggedShortcutKey.set(key);
  }
  protected onShortcutPointerEnter(targetKey: string): void {
    const sourceKey = this.draggedShortcutKey();
    if (sourceKey) this.reorderShortcut(sourceKey, targetKey);
  }
  protected onShortcutPointerUp(): void { this.draggedShortcutKey.set(null); }
  protected onShortcutDragEnd(): void { this.draggedShortcutKey.set(null); }
  private reorderShortcut(sourceKey: string, targetKey: string): void {
    if (sourceKey === targetKey) return;
    const items = [...this.selectedShortcuts()];
    const from = items.findIndex((item) => item.key === sourceKey);
    const to = items.findIndex((item) => item.key === targetKey);
    if (from < 0 || to < 0) return;
    const [moved] = items.splice(from, 1);
    items.splice(to, 0, moved);
    this.selectedShortcuts.set(items);
  }
  protected moveShortcut(index: number, offset: number): void {
    const items = [...this.selectedShortcuts()];
    const target = index + offset;
    if (target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]];
    this.selectedShortcuts.set(items);
  }
  protected saveShortcuts(): void {
    if (this.savingShortcuts()) return;
    this.savingShortcuts.set(true);
    this.shortcutsApi.save(this.selectedShortcuts().map((item) => item.key)).subscribe({
      next: (selection) => {
        const catalogByKey = new Map(this.shortcutCatalog().map((item) => [item.key, item]));
        this.selectedShortcuts.set(selection.items.map((item) => catalogByKey.get(item.key) ?? item));
        this.maxShortcuts.set(selection.maxShortcuts);
        this.savingShortcuts.set(false);
        this.shortcutEditorOpen.set(false);
        this.loadError.set('');
        if (this.hasSelectedDashboardReports()) this.load();
        else { this.loading.set(false); this.summary.set(null); this.salesTrend.set([]); this.topProducts.set([]); }
      },
      error: () => {
        this.savingShortcuts.set(false);
        this.shortcutsError.set('ذخیره ترتیب میانبرها انجام نشد. تغییرات را بررسی و دوباره تلاش کنید.');
      },
    });
  }
  protected shortcutRoute(item: DashboardShortcut): string {
    const routes: Record<string, string> = {
      'menu.products': '/admin/products', 'menu.brands': '/admin/brands',
      'menu.categories': '/admin/categories', 'menu.discounts': '/admin/discounts',
      'menu.shipping': '/admin/shipping', 'menu.orders': '/admin/orders',
      'menu.returns': '/admin/returns', 'menu.blog.posts': '/admin/blog',
      'menu.blog.taxonomy': '/admin/blog/categories', 'menu.blog.comments': '/admin/blog/comments',
      'menu.media': '/admin/media', 'menu.files': '/admin/media', 'menu.seo': '/admin/seo',
      'menu.users': '/admin/users', 'menu.roles': '/admin/roles',
      'menu.security': '/admin/security', 'menu.settings': '/admin/settings',
    };
    if (routes[item.key]) return routes[item.key];
    if (item.key === 'report.views-trend' || item.key === 'report.views-top') return '/admin/reports/views';
    if (item.kind === 'report') return '/admin/reports';
    return '/admin';
  }
  protected shortcutIcon(item: DashboardShortcut): string {
    if (item.key.includes('products')) return 'boxes';
    if (item.key.includes('orders')) return 'newspaper';
    if (item.key.includes('returns')) return 'return';
    if (item.key.includes('users') || item.key.includes('customers')) return 'users';
    if (item.key.includes('blog')) return 'file-text';
    if (item.key.includes('media') || item.key.includes('files')) return 'image';
    if (item.key.includes('security')) return 'shield';
    if (item.key.includes('settings')) return 'settings';
    if (item.kind === 'report') return 'chart';
    return 'folder';
  }

  protected setPeriod(days: number): void {
    if (!this.hasReportAccess() || this.selectedDays() === days) return;
    this.selectedDays.set(days);
    this.load();
  }

  protected load(): void {
    if (!this.hasSelectedDashboardReports()) { this.loading.set(false); return; }
    const needsSales = this.isReportSelected('report.summary') || this.isReportSelected('report.sales-trend');
    const needsProducts = this.isReportSelected('report.top-products');
    if ((needsSales && !this.auth.hasPermission('orders.view')) || (needsProducts && !this.canViewProducts())) {
      this.hasReportAccess.set(false);
      this.loading.set(false);
      return;
    }
    this.hasReportAccess.set(true);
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
      summary: this.isReportSelected('report.summary') ? this.reports.getSummary(range).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of(null); })) : of(null),
      trend: this.isReportSelected('report.sales-trend') ? this.reports.getSalesTrend(range, interval).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })) : of([]),
      products: this.isReportSelected('report.top-products') && (this.auth.hasPermission('products.view') || this.auth.hasPermission('orders.view')) ? this.reports.getTopProducts(range, 'revenue', 6).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })) : of([]),
    }).subscribe((result) => {
      this.summary.set(result.summary);
      this.salesTrend.set(result.trend);
      this.topProducts.set(result.products);
      this.maxSales.set(Math.max(1, ...result.trend.map((point) => point.sales), ...result.trend.map((point) => Math.max(0, point.grossProfit))));
      this.maxProductRevenue.set(Math.max(1, ...result.products.map((item) => item.revenue)));
      this.lastUpdated.set(new Intl.DateTimeFormat('fa-IR-u-ca-persian', { hour: '2-digit', minute: '2-digit' }).format(new Date()));
      if (this.isReportSelected('report.summary') && !result.summary && this.hasReportAccess()) this.loadError.set('دریافت گزارش خلاصه کامل نشد. لطفاً دوباره تلاش کنید.');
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
