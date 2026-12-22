import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FileApiService } from '../../core/files/file-api.service';
import { ManagedFile } from '../../core/files/file.models';
import { ProductApiService, ProductFileItem } from '../../core/products/product-api.service';
import { PagedResult, ProductListItem } from '../../core/products/product.models';

@Component({
  selector: 'app-download-files-center',
  imports: [FormsModule],
  template: `
    <section class="space-y-6">
      <header class="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div><h2 class="text-xl font-bold text-slate-900">اتصال فایل به محصول دانلودی</h2><p class="mt-2 text-sm leading-7 text-slate-500">فایل‌ها را از کتابخانه مرکزی انتخاب و به محصول دانلودی متصل کنید؛ فایل جدید را ابتدا در تب فایل‌منیجر بارگذاری کنید.</p></div>
        <button type="button" (click)="reload()" [disabled]="loadingProducts() || loadingFiles() || busy()" class="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 disabled:opacity-50">تازه‌سازی</button>
      </header>
      @if (error()) { <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-700">{{ error() }}</div> }
      @if (message()) { <div role="status" class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-700">{{ message() }}</div> }

      <section class="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm sm:px-6 sm:py-6">
        <div class="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end">
          <label class="min-w-0 flex-1 text-xs font-semibold text-slate-600">جست‌وجوی محصول
            <input [(ngModel)]="searchText" [ngModelOptions]="{standalone:true}" (keydown.enter)="$event.preventDefault(); searchProducts()" type="search" placeholder="نام محصول..." class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-4 text-sm font-normal">
          </label>
          <button type="button" (click)="searchProducts()" [disabled]="loadingProducts()" class="h-11 self-end rounded-xl border border-slate-200 px-5 text-xs font-semibold text-slate-700 disabled:opacity-50">جست‌وجو</button>
        </div>
        @if (loadingProducts()) { <p class="py-5 text-sm text-slate-500">در حال دریافت محصولات...</p> }
        @else if (downloadableProducts().length) {
          <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            @for (product of downloadableProducts(); track product.id) {
              <button type="button" (click)="selectProduct(product)" [class.border-slate-400]="selectedProduct()?.id === product.id" [class.bg-slate-50]="selectedProduct()?.id === product.id" class="rounded-xl border border-slate-200 px-5 py-4 text-right transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-45">
                <span class="block truncate text-sm font-semibold text-slate-800">{{ product.name }}</span>
                <span class="mt-1 block text-[11px] text-slate-500">شناسه {{ product.id.toLocaleString('fa-IR') }} · {{ product.isActive ? 'فعال' : 'غیرفعال' }}</span>
              </button>
            }
          </div>
        } @else { <p class="py-6 text-center text-sm text-slate-500">محصولی در این صفحه پیدا نشد.</p> }
        @if (productPages() > 1) {
          <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-5 text-xs text-slate-500"><span>صفحه {{ productPage().toLocaleString('fa-IR') }} از {{ productPages().toLocaleString('fa-IR') }}</span><div class="flex gap-2"><button type="button" (click)="changeProductPage(productPage()-1)" [disabled]="productPage() <= 1 || loadingProducts()" class="rounded-lg border border-slate-200 px-4 py-2.5 disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changeProductPage(productPage()+1)" [disabled]="productPage() >= productPages() || loadingProducts()" class="rounded-lg border border-slate-200 px-4 py-2.5 disabled:opacity-40" aria-label="صفحه بعد">←</button></div></div>
        }
      </section>

      @if (selectedProduct(); as product) {
        <section class="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm sm:px-6 sm:py-6">
          <div class="flex flex-wrap items-start justify-between gap-3"><div><p class="text-xs text-slate-500">فایل‌های متصل به</p><h3 class="mt-1 text-lg font-bold text-slate-900">{{ product.name }}</h3></div><span class="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">{{ productFiles().length.toLocaleString('fa-IR') }} فایل</span></div>
          @if (loadingFiles()) { <p class="py-7 text-center text-sm text-slate-500">در حال دریافت فایل‌های محصول...</p> }
          @else if (productFiles().length) {
            <div class="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-100">
              @for (file of productFiles(); track file.id) {
                <div class="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6 sm:py-4">
                  <div class="min-w-0 flex-1"><p class="break-words text-sm font-semibold text-slate-800">{{ file.title }}</p><p class="mt-1 break-all text-xs text-slate-500">{{ file.fileName || file.externalUrl || 'فایل' }}</p><p class="mt-1 text-[10px] text-slate-400">{{ file.size === null ? 'لینک خارجی' : formatSize(file.size) }} · {{ formatDate(file.createdAt) }}</p></div>
                  @if (file.externalUrl) { <a [href]="file.externalUrl" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-slate-700">بازکردن لینک</a> }
                  @else if (file.fileId) { <button type="button" (click)="download(file)" [disabled]="busy()" class="text-xs font-semibold text-indigo-700 disabled:opacity-40">دریافت</button> }
                  <button type="button" (click)="beginEdit(file)" [disabled]="busy()" class="text-xs font-semibold text-slate-700 disabled:opacity-40">ویرایش عنوان</button>
                  <button type="button" (click)="removeFile(file)" [disabled]="busy()" class="text-xs font-semibold text-rose-600 disabled:opacity-40">جداکردن</button>
                  @if (editingId() === file.id) {
                    <form class="w-full rounded-lg bg-slate-50 px-5 py-4" (ngSubmit)="saveEdit(file)"><label class="block text-xs font-semibold text-slate-600">عنوان نمایشی<input [(ngModel)]="editTitle" name="editTitle" maxlength="200" required class="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm font-normal"></label>@if (file.externalUrl) { <label class="mt-2 block text-xs font-semibold text-slate-600">نشانی لینک<input [(ngModel)]="editUrl" name="editUrl" dir="ltr" class="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-4 text-left text-sm font-normal"></label> }<div class="mt-4 flex gap-3"><button type="submit" [disabled]="busy() || !editTitle.trim()" class="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">ذخیره</button><button type="button" (click)="editingId.set(null)" class="text-xs text-slate-500">انصراف</button></div></form>
                  }
                </div>
              }
            </div>
          } @else { <p class="mt-5 rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">هنوز فایلی به این محصول متصل نشده است.</p> }

          <div class="mt-8 grid gap-7 border-t border-slate-100 pt-7 lg:grid-cols-2">
            <div class="space-y-4">
              <div><h4 class="text-sm font-bold text-slate-800">انتخاب از کتابخانه فایل‌ها</h4><p class="mt-1 text-xs leading-5 text-slate-500">فایل‌های بارگذاری‌شده در فایل‌منیجر را به این محصول متصل کنید.</p></div>
              <input [(ngModel)]="fileSearch" [ngModelOptions]="{standalone:true}" (keydown.enter)="$event.preventDefault(); searchLibrary()" type="search" placeholder="جست‌وجوی فایل..." class="h-10 w-full rounded-lg border border-slate-200 px-4 text-sm">
              <button type="button" (click)="searchLibrary()" [disabled]="loadingLibrary()" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40">جست‌وجو</button>
              @if (loadingLibrary()) { <p class="text-xs text-slate-500">در حال دریافت فایل‌ها...</p> }
              @else if (libraryFiles().length) {
                <div class="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-100">
                  @for (file of libraryFiles(); track file.id) { <div class="flex items-center gap-4 px-5 py-4"><div class="min-w-0 flex-1"><p class="truncate text-xs font-semibold text-slate-800">{{ file.title }}</p><p class="mt-1 truncate text-[10px] text-slate-500">{{ file.originalFileName }} · {{ formatSize(file.size) }}</p></div><button type="button" (click)="attach(file)" [disabled]="busy()" class="shrink-0 rounded-lg bg-slate-900 px-3 py-2 text-[11px] font-bold text-white disabled:opacity-40">اتصال</button></div> }
                </div>
              } @else { <p class="text-xs text-slate-500">فایلی برای نمایش وجود ندارد.</p> }
            </div>
            <form class="space-y-3" (ngSubmit)="addExternalLink()">
              <h4 class="text-sm font-bold text-slate-800">ثبت لینک خارجی</h4>
              <label class="block text-xs font-semibold text-slate-600">عنوانی که مشتری می‌بیند<input [(ngModel)]="linkTitle" name="linkTitle" maxlength="200" required class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-4 text-sm font-normal"></label>
              <label class="block text-xs font-semibold text-slate-600">نشانی کامل فایل<input [(ngModel)]="linkUrl" name="linkUrl" type="url" maxlength="2000" required dir="ltr" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-4 text-left text-sm font-normal" placeholder="https://example.com/file.zip"></label>
              <button type="submit" [disabled]="busy() || !linkTitle.trim() || !linkUrl.trim()" class="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 disabled:opacity-40">ثبت لینک</button>
            </form>
          </div>
        </section>
      }
    </section>
  `,
})
export class DownloadFilesCenterComponent {
  private readonly productsApi = inject(ProductApiService);
  private readonly filesApi = inject(FileApiService);
  protected readonly products = signal<ProductListItem[]>([]);
  protected readonly downloadableProducts = computed(() => this.products().filter(product => product.type === 'Downloadable'));
  protected readonly selectedProduct = signal<ProductListItem | null>(null);
  protected readonly productFiles = signal<ProductFileItem[]>([]);
  protected readonly libraryFiles = signal<ManagedFile[]>([]);
  protected readonly editingId = signal<number | null>(null);
  protected readonly loadingProducts = signal(false);
  protected readonly loadingFiles = signal(false);
  protected readonly loadingLibrary = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly productPage = signal(1);
  protected readonly productPages = signal(1);
  protected searchText = '';
  protected fileSearch = '';
  protected linkTitle = '';
  protected linkUrl = '';
  protected editTitle = '';
  protected editUrl = '';
  private appliedSearch = '';

  constructor() { this.loadProducts(); }

  protected searchProducts(): void { this.appliedSearch = this.searchText.trim(); this.productPage.set(1); this.loadProducts(); }
  protected changeProductPage(page: number): void { if (page < 1 || page > this.productPages()) return; this.productPage.set(page); this.loadProducts(); }
  protected selectProduct(product: ProductListItem): void {
    if (product.type !== 'Downloadable') return;
    this.selectedProduct.set(product); this.productFiles.set([]); this.error.set(''); this.message.set(''); this.editingId.set(null);
    this.loadProductFiles(product.id); this.loadLibrary();
  }
  protected reload(): void { this.loadProducts(); const product = this.selectedProduct(); if (product) { this.loadProductFiles(product.id); this.loadLibrary(); } }
  protected searchLibrary(): void { this.loadLibrary(); }

  protected attach(file: ManagedFile): void {
    const product = this.selectedProduct();
    if (!product || this.busy()) return;
    this.startBusy();
    this.productsApi.attachFile(product.id, { fileId: file.id }).subscribe({
      next: () => { this.finishBusy('فایل به محصول متصل شد.'); this.loadProductFiles(product.id); this.loadLibrary(); },
      error: error => this.fail(error, 'اتصال فایل انجام نشد.'),
    });
  }

  protected addExternalLink(): void {
    const product = this.selectedProduct();
    const title = this.linkTitle.trim();
    const url = this.linkUrl.trim();
    if (!product || !title || !url || this.busy()) return;
    this.startBusy();
    this.productsApi.addFileLink(product.id, { title, url }).subscribe({
      next: () => { this.linkTitle = ''; this.linkUrl = ''; this.finishBusy('لینک به محصول اضافه شد.'); this.loadProductFiles(product.id); },
      error: error => this.fail(error, 'ثبت لینک انجام نشد.'),
    });
  }

  protected beginEdit(file: ProductFileItem): void { this.editingId.set(file.id); this.editTitle = file.title; this.editUrl = file.externalUrl ?? ''; }
  protected saveEdit(file: ProductFileItem): void {
    const product = this.selectedProduct();
    if (!product || !this.editTitle.trim() || this.busy()) return;
    this.startBusy();
    this.productsApi.updateFile(product.id, file.id, { title: this.editTitle.trim(), ...(file.externalUrl ? { url: this.editUrl.trim() } : {}) }).subscribe({
      next: () => { this.editingId.set(null); this.finishBusy('اطلاعات فایل به‌روزرسانی شد.'); this.loadProductFiles(product.id); },
      error: error => this.fail(error, 'ویرایش فایل انجام نشد.'),
    });
  }

  protected removeFile(file: ProductFileItem): void {
    const product = this.selectedProduct();
    if (!product || this.busy() || !globalThis.confirm('فایل از این محصول جدا شود؟')) return;
    this.startBusy();
    this.productsApi.deleteFile(product.id, file.id).subscribe({
      next: () => { this.finishBusy('فایل از محصول جدا شد.'); this.loadProductFiles(product.id); this.loadLibrary(); },
      error: error => this.fail(error, 'جداکردن فایل انجام نشد.'),
    });
  }

  protected download(file: ProductFileItem): void {
    if (!file.fileId || this.busy()) return;
    this.startBusy();
    this.filesApi.download(file.fileId).subscribe({
      next: blob => { const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = file.fileName || file.title; anchor.click(); URL.revokeObjectURL(url); this.finishBusy('دریافت فایل آغاز شد.'); },
      error: error => this.fail(error, 'دریافت فایل انجام نشد.'),
    });
  }

  protected formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes.toLocaleString('fa-IR')} بایت`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} کیلوبایت`;
    return `${(bytes / 1024 / 1024).toFixed(1)} مگابایت`;
  }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date); }

  private loadProducts(): void {
    this.loadingProducts.set(true); this.error.set('');
    this.productsApi.getPaged({ page: this.productPage(), pageSize: 20, search: this.appliedSearch, type: 'Downloadable' }).subscribe({
      next: (result: PagedResult<ProductListItem>) => { this.products.set(result.items); this.productPages.set(Math.max(result.totalPages, 1)); this.loadingProducts.set(false); },
      error: error => { this.loadingProducts.set(false); this.error.set(this.errorText(error, 'دریافت محصولات انجام نشد.')); },
    });
  }
  private loadProductFiles(productId: number): void {
    this.loadingFiles.set(true);
    this.productsApi.getFiles(productId).subscribe({ next: items => { this.productFiles.set(items); this.loadingFiles.set(false); }, error: error => { this.loadingFiles.set(false); this.error.set(this.errorText(error, 'دریافت فایل‌های محصول انجام نشد.')); } });
  }
  private loadLibrary(): void {
    this.loadingLibrary.set(true);
    this.filesApi.getPaged(1, 50, this.fileSearch, '', null).subscribe({
      next: result => { this.libraryFiles.set(result.items); this.loadingLibrary.set(false); },
      error: error => { this.libraryFiles.set([]); this.loadingLibrary.set(false); this.error.set(this.errorText(error, 'دریافت کتابخانه فایل‌ها انجام نشد.')); },
    });
  }
  private startBusy(): void { this.busy.set(true); this.error.set(''); this.message.set(''); }
  private finishBusy(message: string): void { this.busy.set(false); this.message.set(message); }
  private fail(error: unknown, fallback: string): void { this.busy.set(false); this.error.set(this.errorText(error, fallback)); }
  private errorText(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'حساب شما مجوز این عملیات را ندارد.';
      if (error.status === 404) return 'محصول یا فایل موردنظر پیدا نشد.';
      if (error.status === 409) return error.error?.detail ?? 'API این عملیات را نپذیرفت؛ ممکن است فایل قبلاً متصل شده باشد.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
