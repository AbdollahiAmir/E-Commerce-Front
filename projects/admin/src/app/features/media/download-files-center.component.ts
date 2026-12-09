import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProductApiService, ProductFileItem, ProductFileSettings } from '../../core/products/product-api.service';
import { PagedResult, ProductListItem } from '../../core/products/product.models';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
@Component({
  selector: 'app-download-files-center',
  imports: [FormsModule, HasPermissionDirective],
  template: `
    <section class="space-y-5">
      <header class="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p class="text-xs font-semibold text-slate-700">مدیریت فایل‌های محصولات دانلودی</p>
          <h2 class="mt-1 text-xl font-bold text-slate-900">فایل‌های دانلودی</h2>
          <p class="mt-2 text-sm leading-7 text-slate-500">فایل‌هایی که مشتری پس از خرید محصول دانلودی دریافت می‌کند، از این بخش مدیریت کنید.</p>
        </div>
        <button type="button" (click)="reload()" [disabled]="loadingProducts() || loadingFiles()" class="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 disabled:opacity-50">تازه‌سازی</button>
      </header>

      @if (error()) { <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm leading-6 text-rose-700">{{ error() }}</div> }
      @if (message()) { <div role="status" class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm leading-6 text-emerald-700">{{ message() }}</div> }

      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div class="mb-4 flex flex-col gap-3 sm:flex-row">
          <label class="min-w-0 flex-1">
            <span class="mb-2 block text-xs font-semibold text-slate-600">جست‌وجوی محصول</span>
            <input [(ngModel)]="searchText" [ngModelOptions]="{standalone:true}" (keydown.enter)="$event.preventDefault(); searchProducts()" type="search" placeholder="نام محصول..." class="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-slate-400">
          </label>
          <button type="button" (click)="searchProducts()" [disabled]="loadingProducts()" class="h-11 self-end rounded-xl border border-slate-200 px-5 text-xs font-semibold text-slate-700 disabled:opacity-50">جست‌وجو</button>
        </div>

        @if (loadingProducts()) {
          <p class="py-5 text-sm text-slate-500">در حال دریافت محصولات...</p>
        } @else if (products().length) {
          <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            @for (product of products(); track product.id) {
              <button type="button" (click)="selectProduct(product)" [disabled]="product.type !== 'Downloadable'" [class.border-slate-400]="selectedProduct()?.id === product.id" [class.bg-slate-100]="selectedProduct()?.id === product.id" class="rounded-xl border border-slate-200 p-3 text-right transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-45">
                <span class="block truncate text-sm font-semibold text-slate-800">{{ product.name }}</span>
                <span class="mt-1 block text-[11px] text-slate-500">شناسه {{ product.id.toLocaleString('fa-IR') }} · نوع {{ productTypeLabel(product.type) }} · {{ product.isActive ? 'فعال' : 'غیرفعال' }}</span>
                @if (product.type !== 'Downloadable') { <span class="mt-1 block text-[10px] text-amber-700">فقط محصولات دانلودی قابل انتخاب هستند</span> }
              </button>
            }
          </div>
      } @else {
          <div class="rounded-xl border border-dashed border-slate-200 p-8 text-center">
            <p class="text-sm font-semibold text-slate-700">در این صفحه محصولی وجود ندارد</p>
            <p class="mt-2 text-xs leading-6 text-slate-500">به صفحه بعد بروید یا عبارت جست‌وجو را تغییر دهید.</p>
          </div>
        }
        @if (productPages() > 1) {
          <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span>صفحه {{ productPage().toLocaleString('fa-IR') }} از {{ productPages().toLocaleString('fa-IR') }}</span>
            <div class="flex gap-2">
              <button type="button" (click)="changeProductPage(productPage()-1)" [disabled]="productPage() <= 1 || loadingProducts()" class="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40">قبلی</button>
              <button type="button" (click)="changeProductPage(productPage()+1)" [disabled]="productPage() >= productPages() || loadingProducts()" class="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40">بعدی</button>
            </div>
          </div>
        }
      </section>

      @if (selectedProduct(); as product) {
        <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          @if (fileSettings(); as limits) { <p class="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-6 text-slate-600">محدودیت‌های ثبت‌شده در سرور: حداکثر {{ limits.maxFilesPerProduct.toLocaleString('fa-IR') }} فایل برای هر محصول · حداکثر حجم هر فایل {{ formatSize(limits.maxUploadBytes) }} · پسوندهای مجاز: {{ limits.allowedExtensions.join('، ') }}</p> }
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="text-xs text-slate-500">مدیریت فایل‌های محصول</p>
              <h3 class="mt-1 text-lg font-bold text-slate-900">{{ product.name }}</h3>
            </div>
            <span class="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">{{ files().length.toLocaleString('fa-IR') }} فایل ثبت‌شده</span>
          </div>

          @if (loadingFiles()) {
            <p class="py-8 text-center text-sm text-slate-500">در حال دریافت فایل‌های محصول...</p>
          } @else if (files().length) {
            <div class="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-100">
              @for (file of files(); track file.id) {
                <div class="flex flex-wrap items-center gap-3 p-3 sm:p-4">
                  <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg text-slate-700">↓</span>
                  <div class="min-w-0 flex-1">
                    <p class="break-words text-sm font-semibold text-slate-800">{{ file.title }}</p>
                    <p class="mt-1 break-all text-[11px] leading-5 text-slate-500">{{ file.fileName || file.externalUrl || 'فایل ذخیره‌شده در سرور' }}</p>
                    <p class="mt-1 text-[10px] text-slate-400">{{ file.size === null ? 'لینک خارجی' : formatSize(file.size) }} · ثبت {{ formatDate(file.createdAt) }}</p>
                  </div>
                  @if (file.externalUrl) {
                    <a [href]="file.externalUrl" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-slate-700">بازکردن لینک</a>
                  } @else {
                    <button *appHasPermission="'products.edit'" type="button" (click)="downloadFile(file)" [disabled]="busy()" class="text-xs font-semibold text-indigo-700 disabled:opacity-40">دریافت فایل</button>
                  }
                  <button *appHasPermission="'products.edit'" type="button" (click)="beginEdit(file)" [disabled]="busy()" class="text-xs font-semibold text-slate-700 disabled:opacity-40">ویرایش</button>
                  @if (editingFileId() === file.id) {
                    <form class="w-full space-y-2 rounded-lg bg-slate-50 p-3" (ngSubmit)="saveFileEdit(file)">
                      <label class="block text-xs font-semibold text-slate-600">عنوان فایل<input [(ngModel)]="editTitle" [ngModelOptions]="{standalone:true}" class="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal"></label>
                      @if (file.externalUrl) { <label class="block text-xs font-semibold text-slate-600">نشانی لینک<input [(ngModel)]="editUrl" [ngModelOptions]="{standalone:true}" dir="ltr" class="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-left text-sm font-normal"></label> }
                      <div class="flex gap-2"><button *appHasPermission="'products.edit'" type="submit" [disabled]="busy() || !editTitle.trim()" class="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">ذخیره</button><button type="button" (click)="editingFileId.set(null)" [disabled]="busy()" class="text-xs text-slate-500">انصراف</button></div>
                    </form>
                  }
                  @if (deletingId() === file.id) {
                    <div class="flex items-center gap-2">
                      <button *appHasPermission="'products.edit'" type="button" (click)="deleteFile(file)" [disabled]="busy()" class="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">تأیید حذف</button>
                      <button type="button" (click)="deletingId.set(null)" [disabled]="busy()" class="text-xs text-slate-500">انصراف</button>
                    </div>
                  } @else {
                    <button *appHasPermission="'products.edit'" type="button" (click)="deletingId.set(file.id)" [disabled]="busy()" class="text-xs font-semibold text-rose-600 disabled:opacity-40">حذف</button>
                  }
                </div>
              }
            </div>
          } @else {
            <div class="mt-5 rounded-xl border border-dashed border-slate-200 p-7 text-center">
              <p class="text-sm font-semibold text-slate-700">هنوز فایلی برای این محصول ثبت نشده است</p>
              <p class="mt-2 text-xs text-slate-500">برای اینکه محصول دانلودی قابل استفاده باشد، دست‌کم یک فایل به آن اضافه کنید.</p>
            </div>
          }

          <div class="mt-6 grid gap-5 border-t border-slate-100 pt-5 lg:grid-cols-2">
            <form class="space-y-3" (ngSubmit)="uploadFile(fileInput)">
              <h4 class="text-sm font-bold text-slate-800">بارگذاری فایل از دستگاه</h4>
              <label class="block text-xs font-semibold text-slate-600">عنوانی که مشتری می‌بیند
                <input [(ngModel)]="uploadTitle" name="uploadTitle"  required class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-slate-400" placeholder="مثلاً راهنمای استفاده">
              </label>
              <input #fileInput type="file" [attr.accept]="fileSettings()?.allowedExtensions?.join(',') || null" (change)="selectedFile.set($any($event.target).files?.[0] ?? null)" class="block w-full text-xs text-slate-600">
              @if (selectedFile(); as chosen) { <p class="text-[11px] text-slate-500">{{ chosen.name }} · {{ formatSize(chosen.size) }}</p> }
              <button type="submit" [disabled]="busy() || !uploadTitle.trim() || !selectedFile()" class="rounded-lg bg-slate-800 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40">{{ busy() ? 'در حال انجام...' : 'بارگذاری فایل' }}</button>
            </form>

            <form *appHasPermission="'products.edit'" class="space-y-3" (ngSubmit)="addExternalLink()">
              <h4 class="text-sm font-bold text-slate-800">ثبت لینک فایل خارجی</h4>
              <label class="block text-xs font-semibold text-slate-600">عنوانی که مشتری می‌بیند
                <input [(ngModel)]="linkTitle" name="linkTitle"  required class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-slate-400" placeholder="مثلاً فایل راهنما">
              </label>
              <label class="block text-xs font-semibold text-slate-600">نشانی کامل فایل (HTTP یا HTTPS)
                <input [(ngModel)]="linkUrl" name="linkUrl" type="text"  required dir="ltr" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-left text-sm font-normal outline-none focus:border-slate-400" placeholder="https://example.com/file.zip">
              </label>
              <button type="submit" [disabled]="busy() || !linkTitle.trim() || !linkUrl.trim()" class="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 disabled:opacity-40">ثبت لینک خارجی</button>
              <p class="text-[10px] leading-5 text-slate-400">نشانی باید کامل و با http یا https شروع شود.</p>
            </form>
          </div>
        </section>
      } @else {
        <div class="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">در فهرست فعلی، فقط محصولاتی با نوع «دانلودی» قابل انتخاب هستند. API موجود فیلتر نوع محصول ندارد؛ محصولات دیگر برای جلوگیری از خطای ثبت غیرفعال شده‌اند.</div>
      }
    </section>
  `,
})
export class DownloadFilesCenterComponent {
  private readonly api = inject(ProductApiService);
  protected readonly products = signal<ProductListItem[]>([]);
  protected readonly selectedProduct = signal<ProductListItem | null>(null);
  protected readonly files = signal<ProductFileItem[]>([]);
  protected readonly fileSettings = signal<ProductFileSettings | null>(null);
  protected readonly editingFileId = signal<number | null>(null);
  protected editTitle = '';
  protected editUrl = '';
  protected readonly loadingProducts = signal(false);
  protected readonly loadingFiles = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly deletingId = signal<number | null>(null);
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly productPage = signal(1);
  protected readonly productPages = signal(1);
  protected searchText = '';
  protected uploadTitle = '';
  protected linkTitle = '';
  protected linkUrl = '';
  private appliedSearch = '';

  constructor() {
    this.loadProducts();
    this.api.getFileSettings().subscribe({ next: settings => this.fileSettings.set(settings), error: error => this.error.set(this.errorText(error, 'دریافت محدودیت‌های فایل از سرور انجام نشد.')) });
  }

  protected searchProducts(): void {
    this.appliedSearch = this.searchText.trim();
    this.productPage.set(1);
    this.loadProducts();
  }

  protected changeProductPage(page: number): void {
    if (page < 1 || page > this.productPages()) return;
    this.productPage.set(page);
    this.loadProducts();
  }

  protected selectProduct(product: ProductListItem): void {
    this.selectedProduct.set(product);
    this.files.set([]);
    this.error.set('');
    this.message.set('');
    this.deletingId.set(null);
    this.editingFileId.set(null);
    this.loadFiles(product.id);
  }

  protected reload(): void {
    this.loadProducts();
    const selected = this.selectedProduct();
    if (selected) this.loadFiles(selected.id);
  }

  protected uploadFile(input: HTMLInputElement): void {
    const product = this.selectedProduct();
    const file = this.selectedFile();
    const title = this.uploadTitle.trim();
    if (!product || !file || !title || this.busy()) return;
    this.startBusy();
    this.api.uploadFile(product.id, title, file).subscribe({
      next: () => {
        this.finishBusy('فایل با موفقیت ثبت شد.');
        this.uploadTitle = '';
        this.selectedFile.set(null);
        input.value = '';
        this.loadFiles(product.id);
      },
      error: error => this.fail(error, 'بارگذاری فایل انجام نشد.'),
    });
  }

  protected addExternalLink(): void {
    const product = this.selectedProduct();
    const title = this.linkTitle.trim();
    const url = this.linkUrl.trim();
    if (!product || !title || !url || this.busy()) return;
    this.startBusy();
    this.api.addFileLink(product.id, { title, url }).subscribe({
      next: () => {
        this.finishBusy('لینک خارجی با موفقیت ثبت شد.');
        this.linkTitle = '';
        this.linkUrl = '';
        this.loadFiles(product.id);
      },
      error: error => this.fail(error, 'ثبت لینک خارجی انجام نشد.'),
    });
  }

  protected beginEdit(file: ProductFileItem): void {
    this.editingFileId.set(file.id);
    this.editTitle = file.title;
    this.editUrl = file.externalUrl ?? '';
  }

  protected saveFileEdit(file: ProductFileItem): void {
    const product = this.selectedProduct();
    if (!product || !this.editTitle.trim() || this.busy()) return;
    this.startBusy();
    this.api.updateFile(product.id, file.id, {
      title: this.editTitle.trim(),
      ...(file.externalUrl ? { url: this.editUrl.trim() } : {}),
    }).subscribe({
      next: () => {
        this.editingFileId.set(null);
        this.finishBusy('اطلاعات فایل به‌روزرسانی شد.');
        this.loadFiles(product.id);
      },
      error: error => this.fail(error, 'ویرایش فایل انجام نشد.'),
    });
  }

  protected downloadFile(file: ProductFileItem): void {
    const product = this.selectedProduct();
    if (!product || file.externalUrl || this.busy()) return;
    this.startBusy();
    this.api.downloadFile(product.id, file.id).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = file.fileName || file.title;
        anchor.click();
        URL.revokeObjectURL(url);
        this.finishBusy('دریافت فایل آغاز شد.');
      },
      error: error => this.fail(error, 'دریافت فایل انجام نشد.'),
    });
  }

  protected deleteFile(file: ProductFileItem): void {
    const product = this.selectedProduct();
    if (!product || this.deletingId() !== file.id || this.busy()) return;
    this.startBusy();
    this.api.deleteFile(product.id, file.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.finishBusy('فایل حذف شد.');
        this.loadFiles(product.id);
      },
      error: error => {
        this.deletingId.set(null);
        this.fail(error, 'حذف فایل انجام نشد.');
      },
    });
  }

  protected productTypeLabel(type: ProductListItem['type']): string { return type === 'Downloadable' ? 'دانلودی' : type === 'Variable' ? 'متغیر' : 'ساده'; }

  protected formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes.toLocaleString('fa-IR')} بایت`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} کیلوبایت`;
    return `${(bytes / 1024 / 1024).toFixed(1)} مگابایت`;
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date);
  }

  private loadProducts(): void {
    this.loadingProducts.set(true);
    this.error.set('');
    this.api.getPaged({ page: this.productPage(), pageSize: 20, search: this.appliedSearch }).subscribe({
      next: (result: PagedResult<ProductListItem>) => {
        this.products.set(result.items);
        this.productPages.set(Math.max(result.totalPages, 1));
        this.loadingProducts.set(false);
      },
      error: error => {
        this.loadingProducts.set(false);
        this.error.set(this.errorText(error, 'دریافت محصولات دانلودی انجام نشد.'));
      },
    });
  }

  private loadFiles(productId: number): void {
    this.loadingFiles.set(true);
    this.api.getFiles(productId).subscribe({
      next: items => { this.files.set(items); this.loadingFiles.set(false); },
      error: error => {
        this.loadingFiles.set(false);
        this.error.set(this.errorText(error, 'دریافت فایل‌های این محصول انجام نشد.'));
      },
    });
  }

  private startBusy(): void { this.busy.set(true); this.error.set(''); this.message.set(''); }
  private finishBusy(message: string): void { this.busy.set(false); this.message.set(message); }
  private fail(error: unknown, fallback: string): void { this.busy.set(false); this.error.set(this.errorText(error, fallback)); }

  private errorText(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'حساب شما مجوز مدیریت فایل‌های محصول را ندارد.';
      if (error.status === 404) return 'محصول یا فایل موردنظر پیدا نشد.';
      if (error.status === 409) return error.error?.detail ?? 'API این عملیات را نپذیرفت؛ جزئیات پاسخ سرور را بررسی کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
