import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { IconComponent } from '../../shared/ui/icon.component';
import { catchError, forkJoin, of } from 'rxjs';
import { CustomerReport, InventoryReport, OperationsReport, PageViewItem, PageViewTrend, ReportChartItem, ReportRange, ReportsApiService, SalesPoint, SummaryReport, TopProduct } from '../../core/reports/reports-api.service';
import { DashboardShortcut, DashboardShortcutsApiService } from '../../core/dashboard/dashboard-shortcuts-api.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="admin-dashboard space-y-6">
      <section class="dashboard-hero border border-slate-200 bg-white p-6 sm:p-8">
        <div class="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div><p class="text-sm font-semibold text-indigo-600">نمای کلی فروشگاه</p><h1 class="mt-2 text-2xl font-black sm:text-3xl">داشبورد مدیریتی</h1><p class="mt-2 text-sm text-slate-500">باکس‌ها را مستقیماً در همین صفحه مرتب و شخصی‌سازی کنید.</p></div>
          <div class="flex flex-wrap items-center gap-2">
            @if (hasSelectedDashboardReports() && hasReportAccess()) {
              @for (option of periods; track option.days) { <button type="button" (click)="setPeriod(option.days)" [class]="selectedDays() === option.days ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-700'" class="px-3 py-2 text-sm font-semibold">{{ option.label }}</button> }
              <button type="button" (click)="load()" [disabled]="loading()" class="border border-slate-200 px-3 py-2 disabled:opacity-50" title="به‌روزرسانی">↻</button>
            }
            @if (!shortcutEditorOpen()) { <button type="button" (click)="openShortcutEditor()" class="border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-bold text-indigo-700">ویرایش چیدمان</button> }
            @else { <button type="button" (click)="cancelShortcutEditing()" [disabled]="savingShortcuts()" class="border border-slate-200 px-4 py-2.5 text-sm">انصراف</button><button type="button" (click)="saveShortcuts()" [disabled]="savingShortcuts()" class="bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{{ savingShortcuts() ? 'در حال ذخیره...' : 'ذخیره چیدمان' }}</button> }
          </div>
        </div>
        <div class="mt-5 flex flex-wrap gap-5 border-t border-slate-200 pt-4 text-xs text-slate-500"><span>بازه گزارش: {{ rangeLabel() || '—' }}</span><span>آخرین دریافت: {{ lastUpdated() || '—' }}</span>@if (shortcutEditorOpen()) { <span class="font-semibold text-indigo-600">حالت ویرایش فعال است</span> }</div>
      </section>
      @if (shortcutsLoading()) { <p class="py-8 text-center text-sm text-slate-500">در حال دریافت چیدمان داشبورد...</p> }
      @else if (shortcutsError()) { <p role="alert" class="border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{{ shortcutsError() }}</p> }
      @else {
        @if (loadError()) { <p role="alert" class="border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{{ loadError() }}</p> }
        @if (hasSelectedDashboardReports() && !hasReportAccess()) { <p role="alert" class="border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">مجوز مشاهده بخشی از گزارش‌های انتخاب‌شده را ندارید.</p> }
        <section aria-label="باکس‌های داشبورد" data-shortcut-grid class="grid grid-cols-2 gap-3 lg:grid-cols-4">
          @for (item of selectedShortcuts(); track item.key; let i = $index) {
            <article [class.dashboard-tile-editing]="shortcutEditorOpen()" [class.dashboard-tile-dragged]="draggedShortcutKey() === item.key" [class.dashboard-tile-drop-target]="dropTargetKey() === item.key" [class.border-indigo-500]="dropTargetKey() === item.key" [class.bg-indigo-50]="dropTargetKey() === item.key" [attr.data-shortcut-key]="item.key" [class.dashboard-report-tile]="item.key.startsWith('report.')" [class.dashboard-shortcut-tile]="item.kind === 'menu'" (pointerdown)="shortcutEditorOpen() && onShortcutPointerDown($event, item.key)" class="dashboard-tile min-w-0 border border-slate-200 bg-white p-5 shadow-sm" [class.cursor-grab]="shortcutEditorOpen()" [class.touch-none]="shortcutEditorOpen()">
              @if (shortcutEditorOpen()) { <div class="mb-4 flex items-center justify-between border-b border-slate-100 pb-3"><span class="text-xs font-bold text-slate-400">باکس {{ number(i + 1) }}</span><div class="flex items-center gap-2"><button type="button" (pointerdown)="$event.stopPropagation()" (click)="toggleShortcut(item)" aria-label="حذف باکس" class="flex size-7 items-center justify-center border border-rose-200 text-rose-600">×</button></div></div> }
              @if (item.key === 'report.summary') {
                <h2 class="mb-4 font-bold text-slate-900">خلاصه عملکرد</h2>
                @if (loading()) { <p class="py-8 text-center text-sm text-slate-400">در حال دریافت گزارش...</p> }
                @else if (summary(); as report) {
                  <div class="grid grid-cols-2 gap-3">
                    <div class="border border-slate-100 bg-slate-50 p-3"><p class="text-xs text-slate-500">فروش ناخالص</p><p class="mt-2 break-words text-lg font-black text-slate-900">{{ money(report.current.sales) }}</p><span class="text-xs text-slate-500">{{ delta(report.current.sales, report.previous.sales) }}</span></div>
                    @if (canSeeProfit()) { <div class="border border-slate-100 bg-slate-50 p-3"><p class="text-xs text-slate-500">سود ناخالص</p><p class="mt-2 break-words text-lg font-black text-slate-900">{{ money(report.current.grossProfit) }}</p><span class="text-xs text-slate-500">{{ delta(report.current.grossProfit, report.previous.grossProfit) }}</span></div> }
                    <div class="border border-slate-100 bg-slate-50 p-3"><p class="text-xs text-slate-500">سفارش‌های پرداخت‌شده</p><p class="mt-2 text-lg font-black text-slate-900">{{ number(report.current.orders) }}</p></div>
                    <div class="border border-slate-100 bg-slate-50 p-3"><p class="text-xs text-slate-500">میانگین ارزش سفارش</p><p class="mt-2 break-words text-lg font-black text-slate-900">{{ money(report.current.averageOrderValue) }}</p></div>
                  </div>
                } @else { <p class="py-8 text-center text-sm text-slate-400">گزارش خلاصه در دسترس نیست.</p> }
              } @else if (item.key === 'report.sales-trend') {
                <h2 class="mb-1 font-bold text-slate-900">روند فروش</h2><p class="mb-4 text-xs text-slate-500">مقایسه فروش و سود ناخالص</p>
                @if (loading()) { <p class="py-8 text-center text-sm text-slate-400">در حال دریافت گزارش...</p> }
                @else if (salesTrend().length) {
                  <div class="flex h-44 items-end gap-1.5 border-b border-slate-100 pb-1">@for (point of salesTrend(); track point.start) { <div class="flex h-full min-w-0 flex-1 items-end justify-center gap-0.5" [title]="point.label + ' | ' + money(point.sales)"><div class="w-2/5 max-w-5 rounded-t bg-indigo-600" [style.height.%]="bar(point.sales, maxSales())"></div>@if (canSeeProfit()) { <div class="w-2/5 max-w-5 rounded-t bg-emerald-600" [style.height.%]="bar(Math.max(0, point.grossProfit), maxSales())"></div> }</div> }</div>
                  <div class="mt-3 flex justify-between text-[10px] text-slate-400"><span>{{ salesTrend()[0].label }}</span><span>{{ salesTrend()[salesTrend().length - 1].label }}</span></div>
                } @else { <p class="py-8 text-center text-sm text-slate-400">در این بازه داده‌ای برای نمودار وجود ندارد.</p> }
              } @else if (item.key === 'report.top-products') {
                <h2 class="mb-1 font-bold text-slate-900">محصولات پرفروش</h2><p class="mb-4 text-xs text-slate-500">بر اساس درآمد فروش</p>
                @if (loading()) { <p class="py-8 text-center text-sm text-slate-400">در حال دریافت گزارش...</p> }
                @else { <div class="space-y-4">@for (product of topProducts(); track product.productId; let rank = $index) { <div class="flex items-center gap-3"><span class="flex size-7 shrink-0 items-center justify-center bg-slate-100 text-xs font-bold text-slate-500">{{ number(rank + 1) }}</span><div class="min-w-0 flex-1"><div class="mb-1 flex justify-between gap-2 text-xs"><span class="truncate font-semibold text-slate-700">{{ product.productName }}</span><span class="shrink-0 font-bold text-slate-700">{{ money(product.revenue) }}</span></div><div class="h-1.5 bg-slate-100"><div class="h-full bg-indigo-600" [style.width.%]="bar(product.revenue, maxProductRevenue())"></div></div></div></div> } @empty { <p class="py-8 text-center text-sm text-slate-400">هنوز فروشی ثبت نشده است.</p> }</div> }
              } @else if (item.key === 'report.sales-breakdown') {
                <h2 class="mb-1 font-bold text-slate-900">تفکیک فروش</h2><p class="mb-4 text-xs text-slate-500">فروش به تفکیک دسته‌بندی</p>
                @if (loading()) { <p class="py-6 text-center text-sm text-slate-400">در حال دریافت گزارش...</p> }
                @else { <div class="space-y-3">@for (entry of salesBreakdown(); track entry.key) { <div><div class="mb-1 flex justify-between gap-2 text-xs"><span class="truncate">{{ entry.label }}</span><b>{{ money(entry.value) }}</b></div><div class="h-1.5 bg-slate-100"><div class="h-full bg-indigo-600" [style.width.%]="bar(entry.value, maxBreakdown())"></div></div></div> } @empty { <p class="py-6 text-center text-xs text-slate-400">داده‌ای برای این بازه وجود ندارد.</p> }</div> }
              } @else if (item.key === 'report.operations') {
                <h2 class="mb-1 font-bold text-slate-900">گزارش عملیات</h2><p class="mb-4 text-xs text-slate-500">وضعیت سفارش‌ها و پرداخت‌ها</p>
                @if (loading()) { <p class="py-6 text-center text-sm text-slate-400">در حال دریافت گزارش...</p> }
                @else if (operations(); as op) { <div class="space-y-3"><div class="grid grid-cols-3 gap-2 text-center"><div class="bg-slate-50 p-2"><b class="text-lg">{{ number(sumCounts(op.orderStatuses)) }}</b><p class="text-[10px] text-slate-500">سفارش</p></div><div class="bg-slate-50 p-2"><b class="text-lg">{{ number(op.paymentSuccessPercent) }}٪</b><p class="text-[10px] text-slate-500">پرداخت موفق</p></div><div class="bg-slate-50 p-2"><b class="text-lg">{{ number(op.pendingRefunds) }}</b><p class="text-[10px] text-slate-500">بازپرداخت معوق</p></div></div>@for (entry of op.orderStatuses; track entry.key) { <div class="flex justify-between gap-2 border-t border-slate-100 pt-2 text-xs"><span>{{ entry.label }}</span><b>{{ number(entry.count) }}</b></div> }</div> }
                @else { <p class="py-6 text-center text-xs text-slate-400">گزارش در دسترس نیست.</p> }
              } @else if (item.key === 'report.inventory') {
                <h2 class="mb-1 font-bold text-slate-900">گزارش موجودی</h2><p class="mb-4 text-xs text-slate-500">وضعیت موجودی تنوع‌های فعال</p>
                @if (loading()) { <p class="py-6 text-center text-sm text-slate-400">در حال دریافت گزارش...</p> }
                @else if (inventory(); as stock) { <div class="grid grid-cols-3 gap-2 text-center"><div class="bg-emerald-50 p-3"><b class="text-xl text-emerald-700">{{ number(stock.inStock) }}</b><p class="text-xs text-emerald-700">موجود</p></div><div class="bg-amber-50 p-3"><b class="text-xl text-amber-700">{{ number(stock.lowStock) }}</b><p class="text-xs text-amber-700">کم‌موجود</p></div><div class="bg-rose-50 p-3"><b class="text-xl text-rose-700">{{ number(stock.outOfStock) }}</b><p class="text-xs text-rose-700">ناموجود</p></div></div><p class="mt-4 text-xs text-slate-500">ارزش موجودی: <b class="text-slate-800">{{ money(stock.stockValueAtPrice) }}</b></p>@for (entry of stock.lowStockItems.slice(0, 4); track entry.variantId) { <div class="mt-2 flex justify-between gap-2 border-t border-slate-100 pt-2 text-xs"><span class="truncate">{{ entry.productName }}</span><b>{{ number(entry.stock) }}</b></div> } }
                @else { <p class="py-6 text-center text-xs text-slate-400">گزارش در دسترس نیست.</p> }
              } @else if (item.key === 'report.customers') {
                <h2 class="mb-1 font-bold text-slate-900">گزارش مشتریان</h2><p class="mb-4 text-xs text-slate-500">خریداران و مشتریان پرتکرار</p>
                @if (loading()) { <p class="py-6 text-center text-sm text-slate-400">در حال دریافت گزارش...</p> }
                @else if (customers(); as customerReport) { <div class="grid grid-cols-3 gap-2 text-center"><div class="bg-slate-50 p-2"><b class="text-lg">{{ number(customerReport.buyers) }}</b><p class="text-[10px] text-slate-500">خریدار</p></div><div class="bg-slate-50 p-2"><b class="text-lg">{{ number(customerReport.newCustomers) }}</b><p class="text-[10px] text-slate-500">جدید</p></div><div class="bg-slate-50 p-2"><b class="text-lg">{{ number(customerReport.returningCustomers) }}</b><p class="text-[10px] text-slate-500">بازگشتی</p></div></div>@for (entry of customerReport.topCustomers.slice(0, 4); track entry.key) { <div class="mt-3 flex justify-between gap-2 border-t border-slate-100 pt-2 text-xs"><span class="truncate">{{ entry.label }}</span><b>{{ money(entry.value) }}</b></div> } }
                @else { <p class="py-6 text-center text-xs text-slate-400">گزارش در دسترس نیست.</p> }
              } @else if (item.key === 'report.discounts') {
                <h2 class="mb-1 font-bold text-slate-900">گزارش کدهای تخفیف</h2><p class="mb-4 text-xs text-slate-500">کدهای استفاده‌شده در بازه انتخابی</p>
                @if (loading()) { <p class="py-6 text-center text-sm text-slate-400">در حال دریافت گزارش...</p> }
                @else { <div class="space-y-2">@for (entry of discounts(); track entry.key) { <div class="flex justify-between gap-2 border-t border-slate-100 pt-2 text-xs"><span dir="ltr">{{ entry.label }}</span><span class="shrink-0 font-bold">{{ number(entry.count) }} · {{ money(entry.value) }}</span></div> } @empty { <p class="py-6 text-center text-xs text-slate-400">کد تخفیفی استفاده نشده است.</p> }</div> }
              } @else if (item.key === 'report.views-trend') {
                <h2 class="mb-1 font-bold text-slate-900">روند بازدید صفحات</h2><p class="mb-4 text-xs text-slate-500">بازدید صفحات محصول در بازه انتخابی</p>
                @if (loading()) { <p class="py-6 text-center text-sm text-slate-400">در حال دریافت گزارش...</p> }
                @else if (pageViewTrend(); as views) { <p class="mb-3 text-2xl font-black text-slate-900">{{ number(views.total) }} <span class="text-xs font-normal text-slate-500">بازدید</span></p><div class="flex h-28 items-end gap-1 border-b border-slate-100 pb-1">@for (point of views.points; track point.date) { <div class="min-w-0 flex-1 bg-indigo-500" [style.height.%]="bar(point.views, maxPageViews())" [title]="point.date + ' · ' + number(point.views)"></div> }</div> }
                @else { <p class="py-6 text-center text-xs text-slate-400">گزارش در دسترس نیست.</p> }
              } @else if (item.key === 'report.views-top') {
                <h2 class="mb-1 font-bold text-slate-900">پربازدیدترین صفحات</h2><p class="mb-4 text-xs text-slate-500">صفحات محصول با بیشترین بازدید</p>
                @if (loading()) { <p class="py-6 text-center text-sm text-slate-400">در حال دریافت گزارش...</p> }
                @else { <div class="space-y-2">@for (entry of topPageViews(); track entry.id) { <div class="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs"><span class="truncate">{{ entry.name }}</span><b class="shrink-0">{{ number(entry.views) }}</b></div> } @empty { <p class="py-6 text-center text-xs text-slate-400">بازدیدی ثبت نشده است.</p> }</div> }
              } @else if (item.kind === 'menu') {
                @if (shortcutRoute(item); as route) {
                  <a [routerLink]="route" class="flex min-h-24 flex-col items-start"><app-icon [name]="shortcutIcon(item)" size="20" class="text-indigo-600" /><h2 class="mt-2 text-xs font-bold text-slate-800">{{ item.title }}</h2><span class="mt-1 text-xs text-slate-400">{{ item.group }}</span><span class="mt-auto pt-4 text-xs font-semibold text-indigo-600">ورود به بخش ←</span></a>
                } @else {
                  <div class="flex min-h-24 flex-col items-start opacity-60"><app-icon [name]="shortcutIcon(item)" size="20" /><h2 class="mt-2 text-xs font-bold">{{ item.title }}</h2><span class="mt-1 text-xs">{{ item.group }}</span><span class="mt-auto pt-4 text-xs">مسیر این بخش تعریف نشده است.</span></div>
                }
              } @else {
                <p class="py-8 text-center text-xs text-slate-400">نمایش این گزارش هنوز پیاده‌سازی نشده است.</p>
              }
            </article>
          }
          @if (!selectedShortcuts().length && !shortcutEditorOpen()) { <div class="border border-dashed border-slate-300 p-8 text-center sm:col-span-2 2xl:col-span-3"><p class="text-sm text-slate-500">هنوز باکسی به داشبورد اضافه نکرده‌اید.</p><button type="button" (click)="openShortcutEditor()" class="mt-3 text-sm font-bold text-indigo-600">افزودن باکس</button></div> }
        </section>
        @if (shortcutEditorOpen()) { <p class="text-xs text-slate-500">برای افزودن یا حذف از چک‌باکس‌های سایدبار استفاده کنید؛ برای جابه‌جایی، هر قسمت از باکس را بگیرید و بکشید. حداکثر {{ maxShortcuts() }} باکس.</p> }
      }
      @if (shortcutEditorOpen()) {
        <div aria-hidden="true" class="pointer-events-none fixed inset-0 z-40 bg-slate-950/20"></div>
        <aside class="dashboard-shortcut-sidebar fixed inset-y-0 right-0 z-50 flex w-[min(22rem,88vw)] flex-col border-l border-slate-200 bg-white shadow-2xl" aria-label="فهرست میانبرهای قابل افزودن">
          <div class="flex items-center justify-between border-b border-slate-200 p-5"><div><h2 class="font-bold text-slate-900">افزودن به داشبورد</h2><p class="mt-1 text-xs text-slate-500">برای افزودن یا حذف هر باکس، تیک آن را تغییر دهید.</p></div><button type="button" (click)="closeShortcutSidebar()" aria-label="بستن" class="flex size-8 items-center justify-center border border-slate-200 text-xl text-slate-500">×</button></div>
          <div class="flex-1 space-y-5 overflow-y-auto p-4">
            @for (group of shortcutGroups(); track group.name) {
              <section><h3 class="mb-2 text-xs font-bold text-slate-500">{{ group.name }}</h3><div class="space-y-2">
                @for (item of group.items; track item.key) {
                  <label class="flex w-full cursor-pointer items-center gap-3 border border-slate-200 bg-white p-3 hover:border-indigo-300 hover:bg-indigo-50">
                    <input type="checkbox" class="size-4 shrink-0 accent-indigo-600" [checked]="isShortcutSelected(item.key)" [disabled]="!isShortcutSelected(item.key) && selectedShortcuts().length >= maxShortcuts()" (change)="toggleShortcut(item)" />
                    <span class="flex size-8 shrink-0 items-center justify-center bg-slate-100 text-indigo-600"><app-icon [name]="shortcutIcon(item)" size="17" /></span><span class="min-w-0 flex-1"><span class="block text-sm font-semibold text-slate-800">{{ item.title }}</span><span class="mt-0.5 block text-[11px] text-slate-400">{{ item.kind === 'report' ? 'گزارش زنده' : item.group }}</span></span>
                  </label>
                }
              </div></section>
            }
            @if (!availableShortcuts().length) { <p class="py-8 text-center text-sm text-slate-400">همه میانبرهای مجاز اضافه شده‌اند.</p> }
          </div>
          <div class="border-t border-slate-200 p-4"><p class="text-xs text-slate-500">باکس‌های انتخاب‌شده: {{ selectedShortcuts().length }} از {{ maxShortcuts() }}</p><button type="button" (click)="saveShortcuts()" [disabled]="savingShortcuts()" class="mt-3 w-full bg-indigo-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{{ savingShortcuts() ? 'در حال ذخیره...' : 'ذخیره چیدمان' }}</button></div>
        </aside>
      }
    </div>
  `,


  styles: [`
    :host { display: block; color: var(--color-text); }
    .admin-dashboard { min-width: 0; }
    .dashboard-report-tile { grid-column: 1 / -1; }
    .dashboard-shortcut-tile { padding: .75rem; }
    .dashboard-tile {
      position: relative;
      transform: translate3d(0, 0, 0) scale(1);
      transition: transform 220ms cubic-bezier(.2, .75, .25, 1), border-color 180ms ease, box-shadow 220ms ease, opacity 180ms ease, background-color 180ms ease;
      will-change: transform;
    }
    .dashboard-tile-editing {
      border-color: var(--color-primary, #6366f1);
      outline: 1px dashed var(--color-primary, #6366f1);
      outline-offset: 2px;
      cursor: grab;
      user-select: none;
    }
    .dashboard-tile-editing:hover { transform: translateY(-2px); box-shadow: 0 8px 22px var(--color-shadow); }
    .dashboard-tile-editing:active { cursor: grabbing; }
    .dashboard-tile-dragged {
      z-index: 2;
      opacity: .58;
      transform: scale(.97);
      box-shadow: 0 14px 32px var(--color-shadow);
      transition-duration: 120ms;
    }
    .dashboard-tile-drop-target {
      transform: translateY(-4px) scale(1.015);
      border-color: var(--color-primary, #6366f1) !important;
      background: color-mix(in srgb, var(--color-primary, #6366f1) 7%, var(--color-card-background)) !important;
      box-shadow: 0 10px 26px var(--color-shadow);
    }
    @media (prefers-reduced-motion: reduce) {
      .dashboard-tile { transition: none; }
    }
    .dashboard-shortcut-sidebar { background: var(--color-card-background); color: var(--color-text); border-color: var(--color-card-border); }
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
  private shortcutSelectionBeforeEdit: DashboardShortcut[] = [];
  protected readonly savingShortcuts = signal(false);
  protected readonly draggedShortcutKey = signal<string | null>(null);
  protected readonly dragSource = signal<'grid' | 'catalog' | null>(null);
  protected readonly dropTargetKey = signal<string | null>(null);
  private activePointerId: number | null = null;
  protected readonly salesBreakdown = signal<ReportChartItem[]>([]);
  protected readonly maxBreakdown = signal(1);
  protected readonly inventory = signal<InventoryReport | null>(null);
  protected readonly customers = signal<CustomerReport | null>(null);
  protected readonly operations = signal<OperationsReport | null>(null);
  protected readonly discounts = signal<ReportChartItem[]>([]);
  protected readonly pageViewTrend = signal<PageViewTrend | null>(null);
  protected readonly topPageViews = signal<PageViewItem[]>([]);
  protected readonly maxPageViews = signal(1);

  constructor() {
    this.loadShortcuts();
  }

  private loadShortcuts(): void {
    forkJoin({ catalog: this.shortcutsApi.getCatalog(), selection: this.shortcutsApi.getSelection() }).subscribe({
      next: ({ catalog, selection }) => {
        this.shortcutCatalog.set(catalog.filter((item) => item.key !== 'menu.contact-messages'));
        this.selectedShortcuts.set(selection.items.filter((item) => item.key !== 'menu.contact-messages'));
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

  protected isDashboardReport(key: string): boolean { return key.startsWith('report.'); }
  protected isReportSelected(key: string): boolean { return this.selectedShortcuts().some((item) => item.key === key); }
  protected hasSelectedDashboardReports(): boolean { return this.selectedShortcuts().some((item) => this.isDashboardReport(item.key)); }
  protected selectedShortcutLinks(): DashboardShortcut[] { return this.selectedShortcuts().filter((item) => !this.isDashboardReport(item.key)); }
  protected openShortcutEditor(): void {
    this.shortcutSelectionBeforeEdit = [...this.selectedShortcuts()];
    this.shortcutEditorOpen.set(true);
  }
  protected cancelShortcutEditing(): void {
    if (this.savingShortcuts()) return;
    this.selectedShortcuts.set([...this.shortcutSelectionBeforeEdit]);
    this.shortcutEditorOpen.set(false);
    this.draggedShortcutKey.set(null);
  }
  protected availableShortcuts(): DashboardShortcut[] {
    return this.shortcutCatalog().filter((item) => item.key !== 'menu.contact-messages');
  }
  protected shortcutGroups(): { name: string; items: DashboardShortcut[] }[] {
    const groups = new Map<string, DashboardShortcut[]>();
    for (const item of this.availableShortcuts()) { const list = groups.get(item.group) ?? []; list.push(item); groups.set(item.group, list); }
    return [...groups.entries()].map(([name, items]) => ({ name, items }));
  }
  protected closeShortcutSidebar(): void { this.cancelShortcutEditing(); }
  protected sumCounts(items: ReportChartItem[]): number { return items.reduce((sum, item) => sum + item.count, 0); }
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
  protected onShortcutPointerDown(event: PointerEvent, key: string): void {
    this.beginShortcutDrag(event, key, 'grid');
  }
  private beginShortcutDrag(event: PointerEvent, key: string, source: 'grid'): void {
    if (event.button !== 0 || this.activePointerId !== null) return;
    event.preventDefault();
    this.activePointerId = event.pointerId;
    this.dragSource.set(source);
    this.dropTargetKey.set(null);
    this.draggedShortcutKey.set(key);
  }
  @HostListener('document:pointermove', ['$event'])
  protected onShortcutPointerMove(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId || !this.draggedShortcutKey() || this.dragSource() !== 'grid') return;
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const targetKey = hit?.closest<HTMLElement>('[data-shortcut-key]')?.dataset['shortcutKey'] ?? null;
    const sourceKey = this.draggedShortcutKey();
    if (!sourceKey || !targetKey || targetKey === sourceKey) {
      this.dropTargetKey.set(null);
      return;
    }
    if (targetKey !== this.dropTargetKey()) {
      this.dropTargetKey.set(targetKey);
      this.reorderShortcut(sourceKey, targetKey);
    }
  }
  private addShortcutByKey(key: string): void { const item = this.shortcutCatalog().find(entry => entry.key === key); if (item && !this.isShortcutSelected(key)) this.toggleShortcut(item); }
  private insertShortcutBefore(sourceKey: string, targetKey: string): void {
    const item = this.shortcutCatalog().find(entry => entry.key === sourceKey);
    const items = [...this.selectedShortcuts()];
    if (!item || items.some(entry => entry.key === sourceKey) || items.length >= this.maxShortcuts()) return;
    const index = items.findIndex(entry => entry.key === targetKey);
    items.splice(index < 0 ? items.length : index, 0, item);
    this.selectedShortcuts.set(items);
  }
  @HostListener('document:pointerup', ['$event'])
  protected onShortcutPointerUp(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) return;
    this.onShortcutDragEnd();
  }
  @HostListener('document:pointercancel', ['$event'])
  protected onShortcutPointerCancel(event: PointerEvent): void {
    if (this.activePointerId === event.pointerId) this.onShortcutDragEnd();
  }
  protected onShortcutDragEnd(): void {
    this.activePointerId = null;
    this.draggedShortcutKey.set(null);
    this.dragSource.set(null);
    this.dropTargetKey.set(null);
  }
  private reorderShortcut(sourceKey: string, targetKey: string): void {
    if (sourceKey === targetKey) return;
    const grid = document.querySelector<HTMLElement>('[data-shortcut-grid]');
    const before = new Map<string, DOMRect>();
    grid?.querySelectorAll<HTMLElement>('[data-shortcut-key]').forEach((tile) => {
      const key = tile.dataset['shortcutKey'];
      if (key) before.set(key, tile.getBoundingClientRect());
    });

    const items = [...this.selectedShortcuts()];
    const from = items.findIndex((item) => item.key === sourceKey);
    const to = items.findIndex((item) => item.key === targetKey);
    if (from < 0 || to < 0) return;
    const [moved] = items.splice(from, 1);
    items.splice(to, 0, moved);
    this.selectedShortcuts.set(items);

    // FLIP: animate every tile from its previous visual position to its new grid position.
    requestAnimationFrame(() => {
      grid?.querySelectorAll<HTMLElement>('[data-shortcut-key]').forEach((tile) => {
        const key = tile.dataset['shortcutKey'];
        const previous = key ? before.get(key) : undefined;
        if (!previous) return;
        const current = tile.getBoundingClientRect();
        const dx = previous.left - current.left;
        const dy = previous.top - current.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        tile.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 190, easing: 'cubic-bezier(.2, .75, .25, 1)' },
        );
      });
    });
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
    this.shortcutsApi.save(this.selectedShortcuts().filter((item) => item.key !== 'menu.contact-messages').map((item) => item.key)).subscribe({
      next: (selection) => {
        const catalogByKey = new Map(this.shortcutCatalog().map((item) => [item.key, item]));
        this.selectedShortcuts.set(selection.items.map((item) => catalogByKey.get(item.key) ?? item));
        this.maxShortcuts.set(selection.maxShortcuts);
        this.savingShortcuts.set(false);
        this.shortcutSelectionBeforeEdit = [...this.selectedShortcuts()];
        this.shortcutEditorOpen.set(false);
        this.loadError.set('');
        if (this.hasSelectedDashboardReports()) this.load();
        else { this.loading.set(false); this.summary.set(null); this.salesTrend.set([]); this.topProducts.set([]); this.salesBreakdown.set([]); this.operations.set(null); this.inventory.set(null); this.customers.set(null); this.discounts.set([]); this.pageViewTrend.set(null); this.topPageViews.set([]); }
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
      'menu.pages': '/admin/pages',
      'menu.users': '/admin/users', 'menu.roles': '/admin/roles',
      'menu.security': '/admin/security', 'menu.settings': '/admin/settings',
    };
    return routes[item.key] ?? null;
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

  private pageViewType(): 'product' | 'category' | 'brand' | 'blog' | null {
    if (this.auth.hasPermission('products.view') || this.auth.hasPermission('seo.manage')) return 'product';
    if (this.auth.hasPermission('categories.manage')) return 'category';
    if (this.auth.hasPermission('brands.manage')) return 'brand';
    if (this.auth.hasPermission('blog.write') || this.auth.hasPermission('blog.publish') || this.auth.hasPermission('blog.delete') || this.auth.hasPermission('blog.manage_all') || this.auth.hasPermission('blog.categories.manage')) return 'blog';
    return null;
  }

  protected setPeriod(days: number): void {
    if (!this.hasReportAccess() || this.selectedDays() === days) return;
    this.selectedDays.set(days);
    this.load();
  }

  protected load(): void {
    if (!this.hasSelectedDashboardReports()) { this.loading.set(false); return; }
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

    const canSales = this.auth.hasPermission('orders.view');
    const canProducts = this.auth.hasPermission('products.view');
    const canCustomers = this.auth.hasPermission('users.view');
    const canDiscounts = this.auth.hasPermission('discounts.view');
    const pageViewType = this.pageViewType();
    const canSeo = pageViewType !== null;
    forkJoin({
      summary: this.isReportSelected('report.summary') && canSales ? this.reports.getSummary(range).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of(null); })) : of(null),
      trend: this.isReportSelected('report.sales-trend') && canSales ? this.reports.getSalesTrend(range, interval).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })) : of([]),
      products: this.isReportSelected('report.top-products') && (canProducts || canSales) ? this.reports.getTopProducts(range, 'revenue', 6).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })) : of([]),
      breakdown: this.isReportSelected('report.sales-breakdown') && canSales ? this.reports.getSalesBreakdown(range, 'category').pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })) : of([]),
      operations: this.isReportSelected('report.operations') && canSales ? this.reports.getOperations(range).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of(null); })) : of(null),
      inventory: this.isReportSelected('report.inventory') && canProducts ? this.reports.getInventory().pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of(null); })) : of(null),
      customers: this.isReportSelected('report.customers') && canCustomers ? this.reports.getCustomers(range).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of(null); })) : of(null),
      discounts: this.isReportSelected('report.discounts') && canDiscounts ? this.reports.getDiscounts(range).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })) : of([]),
      viewsTrend: this.isReportSelected('report.views-trend') && canSeo ? this.reports.getPageViewTrend(pageViewType ?? 'product', range).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of(null); })) : of(null),
      viewsTop: this.isReportSelected('report.views-top') && canSeo ? this.reports.getTopPageViews(pageViewType ?? 'product', range, 6).pipe(catchError((error: unknown) => { this.handleEndpointError(error); return of([]); })) : of([]),
    }).subscribe((result) => {
      this.summary.set(result.summary); this.salesTrend.set(result.trend); this.topProducts.set(result.products);
      this.salesBreakdown.set(result.breakdown); this.maxBreakdown.set(Math.max(1, ...result.breakdown.map(item => item.value)));
      this.operations.set(result.operations); this.inventory.set(result.inventory); this.customers.set(result.customers);
      this.discounts.set(result.discounts); this.pageViewTrend.set(result.viewsTrend); this.topPageViews.set(result.viewsTop);
      this.maxPageViews.set(Math.max(1, ...(result.viewsTrend?.points ?? []).map(point => point.views)));
      this.maxSales.set(Math.max(1, ...result.trend.map((point) => point.sales), ...result.trend.map((point) => Math.max(0, point.grossProfit))));
      this.maxProductRevenue.set(Math.max(1, ...result.products.map((item) => item.revenue)));
      this.lastUpdated.set(new Intl.DateTimeFormat('fa-IR-u-ca-persian', { hour: '2-digit', minute: '2-digit' }).format(new Date()));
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
