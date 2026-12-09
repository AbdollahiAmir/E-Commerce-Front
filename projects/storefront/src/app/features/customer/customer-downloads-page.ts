import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CustomerDownloadsApiService, PurchasedDownload, PurchasedFile } from '../../../../../admin/src/app/core/customer/customer-downloads-api.service';

@Component({
  selector: 'app-customer-downloads-page',
  imports: [RouterLink],
  template: `
    <section>
      <div class="mb-6"><p class="text-sm font-semibold text-indigo-600">حساب مشتری</p><h1 class="mt-2 text-2xl font-bold text-slate-900">دانلودهای من</h1><p class="mt-2 text-sm text-slate-500">فایل محصولات دانلودی خریداری‌شده را از این بخش دریافت کنید.</p></div>
      @if (pageError()) { <p role="alert" class="mb-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</p> }
      @if (isLoading()) { <p class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت دانلودهای شما...</p> }
      @else if (downloads().length) {
        <div class="space-y-4">
          @for (purchase of downloads(); track purchase.orderItemId) {
            <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div class="flex flex-wrap items-start justify-between gap-3"><div><h2 class="font-bold text-slate-900">{{ purchase.productName }}</h2><p class="mt-1 text-xs text-slate-500">سفارش #{{ purchase.orderId.toLocaleString('fa-IR') }}</p></div>
                @if (purchase.isExpired) { <span class="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">مهلت دانلود تمام شده</span> }
                @else { <span class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">قابل دانلود</span> }
              </div>
              @if (purchase.expiresAt) { <p class="mt-3 text-xs text-slate-500">اعتبار تا: {{ formatDate(purchase.expiresAt) }}</p> }
              <div class="mt-4 divide-y divide-slate-100">
                @for (file of purchase.files; track file.fileId) {
                  <div class="flex flex-wrap items-center gap-3 py-3"><span class="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-lg text-violet-700">↓</span><div class="min-w-0 flex-1"><p class="text-sm font-semibold text-slate-800">{{ file.title }}</p><p class="mt-1 text-[11px] text-slate-400">{{ file.size ? formatBytes(file.size) : 'حجم نامشخص' }} · {{ file.remainingDownloads === null ? 'بدون محدودیت دفعات' : 'باقی‌مانده: ' + file.remainingDownloads.toLocaleString('fa-IR') }}</p></div><button type="button" (click)="download(purchase, file)" [disabled]="purchase.isExpired || file.remainingDownloads === 0 || busyKey() !== null" class="rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{{ busyKey() === key(purchase,file) ? 'در حال آماده‌سازی...' : 'دریافت فایل' }}</button></div>
                }
                @if (!purchase.files.length) { <p class="py-4 text-sm text-slate-500">در حال حاضر فایلی برای این خرید ثبت نشده است.</p> }
              </div>
            </article>
          }
        </div>
      } @else {
        <div class="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center"><div class="text-4xl text-slate-300">↓</div><h2 class="mt-4 font-bold text-slate-900">هنوز دانلودی ندارید</h2><p class="mt-2 text-sm text-slate-500">پس از خرید و پرداخت یک محصول دانلودی، فایل‌های آن اینجا نمایش داده می‌شوند.</p><a routerLink="/account/orders" class="mt-5 inline-flex rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-indigo-700">مشاهده سفارش‌ها</a></div>
      }
    </section>
  `,
})
export class CustomerDownloadsPage {
  private readonly api = inject(CustomerDownloadsApiService);
  protected readonly downloads = signal<PurchasedDownload[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly busyKey = signal<string | null>(null);

  constructor() { this.load(); }

  private load(): void {
    this.api.getMine().subscribe({
      next: items => { this.downloads.set(items); this.isLoading.set(false); },
      error: error => { this.isLoading.set(false); this.pageError.set(this.errorMessage(error)); },
    });
  }

  protected key(purchase: PurchasedDownload, file: PurchasedFile): string { return `${purchase.orderItemId}:${file.fileId}`; }

  protected download(purchase: PurchasedDownload, file: PurchasedFile): void {
    const key = this.key(purchase, file);
    if (this.busyKey() || purchase.isExpired || file.remainingDownloads === 0) return;
    this.busyKey.set(key);
    this.pageError.set('');
    this.api.createLink(purchase.orderItemId, file.fileId).subscribe({
      next: result => {
        this.busyKey.set(null);
        if (result.isExternal) {
          window.open(result.url, '_blank', 'noopener,noreferrer');
          this.load();
          return;
        }
        window.location.assign(result.url);
      },
      error: error => { this.busyKey.set(null); this.pageError.set(this.errorMessage(error)); this.load(); },
    });
  }

  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(date); }
  protected formatBytes(size: number): string { if (size < 1024) return `${size} B`; if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`; return `${(size / 1024 / 1024).toFixed(1)} MB`; }
  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'برای دریافت فایل باید با حساب خریدار وارد شوید.';
      if (error.status === 409) return error.error?.detail ?? 'مهلت یا تعداد دفعات مجاز دانلود تمام شده است.';
      if (error.status === 429) {
        const retryAfter = error.headers.get('Retry-After');
        const seconds = retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : null;
        return seconds
          ? `تعداد درخواست‌ها بیش از حد مجاز است. لطفاً ${seconds.toLocaleString('fa-IR')} ثانیه دیگر دوباره تلاش کنید.`
          : 'تعداد درخواست‌ها بیش از حد مجاز است. کمی صبر کنید و دوباره تلاش کنید.';
      }
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد.';
    }
    return 'عملیات دانلود انجام نشد. دوباره تلاش کنید.';
  }
}
