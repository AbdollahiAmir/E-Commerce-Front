import { Component, inject, signal } from '@angular/core';
import { forkJoin, catchError, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PageViewItem, PageViewTrend, PageViewType, ReportRange, ReportsApiService } from '../../core/reports/reports-api.service';
import { JalaliDatePickerComponent } from '../../shared/date-picker/jalali-date-picker.component';

@Component({
  selector: 'app-page-views-report-page',
  imports: [JalaliDatePickerComponent],
  template: `
    <section class="space-y-6">
      <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p class="text-sm font-semibold text-indigo-600">تحلیل بازدید</p><h1 class="mt-2 text-2xl font-black text-slate-900">آمار بازدید صفحات</h1><p class="mt-2 text-sm leading-7 text-slate-500">روند بازدید و صفحات پربازدید فروشگاه در بازه انتخابی.</p></div>
        <button type="button" (click)="load()" [disabled]="loading()" class="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">به‌روزرسانی</button>
      </header>

      <section class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2 xl:grid-cols-4">
        <label class="block text-xs font-semibold text-slate-600">نوع صفحه
          <select [value]="type()" (change)="setType($any($event.target).value)" class="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm">
            @for (item of availableTypes(); track item.value) { <option [value]="item.value">{{ item.label }}</option> }
          </select>
        </label>
        <label class="block text-xs font-semibold text-slate-600">از تاریخ
          <app-jalali-date-picker [value]="fromDate()" (valueChange)="fromDate.set($event)" />
        </label>
        <label class="block text-xs font-semibold text-slate-600">تا تاریخ
          <app-jalali-date-picker [value]="toDate()" (valueChange)="toDate.set($event)" />
        </label>
        <div class="flex items-end"><button type="button" (click)="load()" [disabled]="loading()" class="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold disabled:opacity-50">اعمال بازه</button></div>
      </section>

      @if (error()) { <p role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{{ error() }}</p> }
      @if (loading()) { <div class="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">در حال دریافت آمار بازدید...</div> }
      @else {
        <section class="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <article class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div class="flex items-center justify-between gap-3"><div><h2 class="font-bold text-slate-900">روند بازدید</h2><p class="mt-1 text-xs text-slate-500">{{ dateLabel(fromDate()) }} تا {{ dateLabel(toDate()) }}</p></div><strong class="text-2xl font-black text-slate-900">{{ number(trend()?.total ?? 0) }}</strong></div>
            @if (trend()?.points?.length) {
              <div class="mt-7 flex h-52 items-end gap-1 border-b border-slate-100 pb-1 sm:gap-2">
                @for (point of trend()!.points; track point.date) { <div class="group flex h-full min-w-0 flex-1 items-end justify-center"><div class="w-full max-w-5 rounded-t bg-indigo-600" [style.height.%]="bar(point.views)" [title]="dateLabel(point.date) + ' · ' + number(point.views) + ' بازدید'"></div></div> }
              </div>
              <div class="mt-3 flex justify-between text-[11px] text-slate-400"><span>{{ dateLabel(trend()!.points[0].date) }}</span><span>{{ dateLabel(trend()!.points[trend()!.points.length - 1].date) }}</span></div>
            } @else { <p class="mt-8 rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-400">در این بازه بازدیدی ثبت نشده است.</p> }
          </article>
          <article class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 class="font-bold text-slate-900">صفحات پربازدید</h2><p class="mt-1 text-xs text-slate-500">۱۰ صفحه با بیشترین بازدید در این بازه</p>
            <div class="mt-5 space-y-3">
              @for (item of topItems(); track item.id) { <div class="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0"><span class="min-w-0 truncate text-sm font-semibold text-slate-700">{{ item.name }}</span><b class="shrink-0 text-sm tabular-nums text-slate-900">{{ number(item.views) }}</b></div> }
              @empty { <p class="py-8 text-center text-sm text-slate-400">اطلاعاتی برای نمایش وجود ندارد.</p> }
            </div>
          </article>
        </section>
      }
    </section>
  `,
})
export class PageViewsReportPage {
  private readonly auth = inject(AuthService);
  private readonly reports = inject(ReportsApiService);
  protected readonly fromDate = signal('');
  protected readonly toDate = signal('');
  protected readonly type = signal<PageViewType>('product');
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly trend = signal<PageViewTrend | null>(null);
  protected readonly topItems = signal<PageViewItem[]>([]);

  constructor() {
    const today = new Date();
    const end = this.dateParts(today);
    const from = new Date(Date.UTC(end.year, end.month - 1, end.day - 29, 12));
    this.toDate.set(this.dateKey(end.year, end.month, end.day));
    this.fromDate.set(this.dateKey(from.getUTCFullYear(), from.getUTCMonth() + 1, from.getUTCDate()));
    const first = this.availableTypes()[0];
    if (first) this.type.set(first.value);
    this.load();
  }

  protected availableTypes(): { value: PageViewType; label: string }[] {
    const p = (key: string) => this.auth.hasPermission(key);
    const seoRead = p('seo.manage') || p('products.view') || p('brands.manage') || p('categories.manage') || p('blog.write') || p('blog.publish') || p('blog.delete') || p('blog.manage_all') || p('blog.categories.manage');
    if (!seoRead) return [];
    const result: { value: PageViewType; label: string }[] = [];
    if (p('products.view') || p('seo.manage')) result.push({ value: 'product', label: 'محصولات' });
    if (p('categories.manage') || p('products.view') || p('seo.manage')) result.push({ value: 'category', label: 'دسته‌بندی‌ها' });
    if (p('brands.manage') || p('products.view') || p('seo.manage')) result.push({ value: 'brand', label: 'برندها' });
    if (p('blog.write') || p('blog.publish') || p('blog.delete') || p('blog.manage_all') || p('seo.manage')) result.push({ value: 'blog', label: 'مقالات' });
    return result;
  }

  protected setType(value: string): void {
    if (this.availableTypes().some(item => item.value === value)) {
      this.type.set(value as PageViewType);
      this.load();
    }
  }

  protected load(): void {
    const allowed = this.availableTypes();
    if (!allowed.length) { this.error.set('مجوز مشاهده آمار بازدید را ندارید.'); return; }
    if (!allowed.some(item => item.value === this.type())) this.type.set(allowed[0].value);
    const range: ReportRange = { from: this.fromDate(), to: this.toDate() };
    if (!range.from || !range.to || range.from > range.to) { this.error.set('بازه تاریخ معتبر نیست.'); return; }
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      trend: this.reports.getPageViewTrend(this.type(), range).pipe(catchError(() => { this.error.set('دریافت روند بازدید انجام نشد.'); return of(null); })),
      top: this.reports.getTopPageViews(this.type(), range, 10).pipe(catchError(() => { this.error.set('دریافت صفحات پربازدید انجام نشد.'); return of([]); })),
    }).subscribe(result => {
      this.trend.set(result.trend);
      this.topItems.set(result.top);
      this.loading.set(false);
    });
  }

  protected number(value: number): string { return new Intl.NumberFormat('fa-IR').format(value); }
  protected bar(value: number): number {
    const max = Math.max(1, ...(this.trend()?.points ?? []).map(point => point.views));
    return value <= 0 ? 1 : Math.max(2, value * 100 / max);
  }
  protected dateLabel(value: string): string {
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'short', timeZone: 'Asia/Tehran' }).format(new Date(Date.UTC(year, month - 1, day, 12)));
  }
  private dateParts(date: Date): { year: number; month: number; day: number } {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    return { year: Number(parts.find(p => p.type === 'year')?.value), month: Number(parts.find(p => p.type === 'month')?.value), day: Number(parts.find(p => p.type === 'day')?.value) };
  }
  private dateKey(year: number, month: number, day: number): string {
    return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
  }
}
