import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CustomerDownloadsApiService, PurchasedDownload, PurchasedFile } from '../../../../../admin/src/app/core/customer/customer-downloads-api.service';
import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-customer-downloads-page',
  imports: [RouterLink, IconComponent],
  template: `
    <section class="account-page">
      <div class="mb-6"><p class="text-sm font-semibold text-[var(--color-primary)]">حساب مشتری</p><h1 class="mt-2 text-2xl font-bold text-[var(--color-heading)]">دانلودهای من</h1><p class="mt-2 text-sm text-[var(--color-text-muted)]">فایل محصولات دانلودی خریداری‌شده را از این بخش دریافت کنید.</p></div>
      @if (pageError()) { <p role="alert" class="mb-4 rounded-[4px] bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</p> }
      @if (isLoading()) { <p class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-8 text-sm text-[var(--color-text-muted)]">در حال دریافت دانلودهای شما...</p> }
      @else if (downloads().length) {
        <div class="space-y-4">
          @for (purchase of downloads(); track purchase.orderItemId) {
            <article class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-5 shadow-none">
              <div class="flex flex-wrap items-start justify-between gap-3"><div><h2 class="font-bold text-[var(--color-heading)]">{{ purchase.productName }}</h2><p class="mt-1 text-xs text-[var(--color-text-muted)]">سفارش #{{ purchase.orderId.toLocaleString('fa-IR') }}</p></div>
                @if (purchase.isExpired) { <span class="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">مهلت دانلود تمام شده</span> }
                @else { <span class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">قابل دانلود</span> }
              </div>
              @if (purchase.expiresAt) { <p class="mt-3 text-xs text-[var(--color-text-muted)]">اعتبار تا: {{ formatDate(purchase.expiresAt) }}</p> }
              <div class="mt-4 divide-y divide-slate-100">
                @for (file of purchase.files; track file.fileId) {
                  <div class="flex flex-wrap items-center gap-3 py-3"><span class="flex size-10 items-center justify-center border border-[var(--color-border)] text-[var(--color-primary)]"><app-icon name="download" size="19" /></span><div class="min-w-0 flex-1"><p class="text-sm font-semibold text-[var(--color-heading)]">{{ file.title }}</p><p class="mt-1 text-[11px] text-[var(--color-text-muted)]">{{ file.size ? formatBytes(file.size) : 'حجم نامشخص' }} · {{ file.remainingDownloads === null ? 'بدون محدودیت دفعات' : 'باقی‌مانده: ' + file.remainingDownloads.toLocaleString('fa-IR') }}</p></div><button type="button" (click)="download(purchase, file)" [disabled]="purchase.isExpired || file.remainingDownloads === 0 || busyKey() !== null" class="rounded-[4px] bg-[var(--color-primary)] px-4 py-2.5 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{{ busyKey() === key(purchase,file) ? 'در حال آماده‌سازی...' : 'دریافت فایل' }}</button></div>
                }
                @if (!purchase.files.length) { <p class="py-4 text-sm text-[var(--color-text-muted)]">در حال حاضر فایلی برای این خرید ثبت نشده است.</p> }
              </div>
            </article>
          }
        </div>
      } @else {
        <div class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] px-5 py-14 text-center"><div class="mx-auto flex size-14 items-center justify-center border border-[var(--color-border)] text-[var(--color-text-muted)]"><app-icon name="download" size="26" /></div><h2 class="mt-4 font-bold text-[var(--color-heading)]">هنوز دانلودی ندارید</h2><p class="mt-2 text-sm text-[var(--color-text-muted)]">پس از خرید و پرداخت یک محصول دانلودی، فایل‌های آن اینجا نمایش داده می‌شوند.</p><a routerLink="/account/orders" class="mt-5 inline-flex rounded-[4px] border border-[var(--color-border)] px-4 py-2.5 text-sm font-semibold text-[var(--color-primary)]">مشاهده سفارش‌ها</a></div>
      }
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
`],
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
