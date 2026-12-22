import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { FileApiService } from '../../core/files/file-api.service';
import { FileManagerSettings, ManagedFile, ManagedFileDetails } from '../../core/files/file.models';

@Component({
  selector: 'app-file-manager',
  imports: [FormsModule],
  template: `
    <section class="space-y-6">
      <header class="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 class="text-xl font-bold text-slate-900">فایل‌منیجر</h2>
          <p class="mt-2 text-sm leading-7 text-slate-500">فایل‌های قابل دانلود را در یک کتابخانه مرکزی بارگذاری و مدیریت کنید.</p>
        </div>
        <button type="button" (click)="reload()" [disabled]="loading() || busy()" class="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 disabled:opacity-50">تازه‌سازی</button>
      </header>

      <div class="relative space-y-6" (dragover)="onDragOver($event)" (dragleave)="onDragLeave($event)" (drop)="onFileDrop($event)">
        @if (dragActive()) {
          <div class="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl border-2 border-dashed border-indigo-500 bg-indigo-50/80 text-sm font-bold text-indigo-700">فایل را برای انتخاب جهت بارگذاری رها کنید</div>
        }

      @if (error()) { <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-700">{{ error() }}</div> }
      @if (message()) { <div role="status" class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-700">{{ message() }}</div> }

      @if (canUpload()) {
        <section class="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm sm:px-6 sm:py-6">
          <div class="mb-5">
            <h3 class="font-bold text-slate-900">بارگذاری فایل جدید</h3>
            @if (settings(); as limits) {
              <p class="mt-1 text-xs leading-6 text-slate-500">حداکثر حجم: {{ formatSize(limits.maxUploadBytes) }} · پسوندهای مجاز: {{ limits.allowedExtensions.join('، ') }}</p>
            }
          </div>
          <form class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]" (ngSubmit)="upload(fileInput)">
            <label class="block text-xs font-semibold text-slate-600">عنوان فایل (اختیاری)
              <input [(ngModel)]="uploadTitle" name="uploadTitle" maxlength="200" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-4 text-sm font-normal" placeholder="در صورت خالی‌بودن از نام فایل استفاده می‌شود">
            </label>
            <div
              class="media-file-dropzone flex min-h-24 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-5 py-4 text-center transition"
              [class.media-file-dropzone--active]="dragActive()"
              >
              <span class="text-xs font-semibold text-slate-700">فایل را اینجا رها کنید</span>
              <span class="text-[11px] text-slate-500">یا از دستگاه انتخاب کنید · هر بار یک فایل</span>
              <label class="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700">
                انتخاب فایل
                <input #fileInput type="file" [attr.accept]="settings()?.allowedExtensions?.join(',') || null" (change)="selectedFile.set($any($event.target).files?.[0] ?? null)" class="hidden">
              </label>
            </div>
            <button type="submit" [disabled]="busy() || !selectedFile()" class="h-11 self-end rounded-xl bg-slate-900 px-5 text-xs font-bold text-white disabled:opacity-40">{{ busy() ? 'در حال انجام...' : 'بارگذاری فایل' }}</button>
          </form>
          @if (selectedFile(); as chosen) { <p class="mt-2 text-xs text-slate-500">{{ chosen.name }} · {{ formatSize(chosen.size) }}</p> }
        </section>
      }

      <section class="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm sm:px-6 sm:py-6">
        <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_180px_auto]">
          <label class="block text-xs font-semibold text-slate-600">جست‌وجوی فایل
            <input [(ngModel)]="searchText" [ngModelOptions]="{standalone:true}" (keydown.enter)="$event.preventDefault(); search()" type="search" placeholder="عنوان یا نام فایل..." class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-4 text-sm font-normal">
          </label>
          <label class="block text-xs font-semibold text-slate-600">پسوند
            <select [(ngModel)]="extension" [ngModelOptions]="{standalone:true}" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal">
              <option value="">همه پسوندها</option>
              @for (item of extensions(); track item) { <option [value]="item">{{ item }}</option> }
            </select>
          </label>
          <label class="block text-xs font-semibold text-slate-600">وضعیت استفاده
            <select [(ngModel)]="usageFilter" [ngModelOptions]="{standalone:true}" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal">
              <option value="all">همه فایل‌ها</option>
              <option value="unused">استفاده‌نشده</option>
              <option value="used">متصل به محصول</option>
            </select>
          </label>
          <button type="button" (click)="search()" [disabled]="loading()" class="h-11 self-end rounded-xl border border-slate-200 px-5 text-xs font-semibold text-slate-700 disabled:opacity-50">اعمال فیلتر</button>
        </div>

        @if (loading()) {
          <p class="py-10 text-center text-sm text-slate-500">در حال دریافت فایل‌ها...</p>
        } @else if (files().length) {
          <div class="mt-6 overflow-x-auto">
            <table class="w-full min-w-[720px] text-right text-sm">
              <thead class="border-b border-slate-100 text-xs text-slate-500"><tr><th class="px-4 py-4 font-semibold">فایل</th><th class="px-4 py-4 font-semibold">پسوند</th><th class="px-4 py-4 font-semibold">حجم</th><th class="px-4 py-4 font-semibold">اتصال‌ها</th><th class="px-4 py-4 font-semibold">تاریخ بارگذاری</th><th class="px-4 py-4 font-semibold">عملیات</th></tr></thead>
              <tbody class="divide-y divide-slate-100">
                @for (file of files(); track file.id) {
                  <tr [class.bg-slate-50]="selected()?.id === file.id">
                    <td class="px-4 py-4"><button type="button" (click)="openDetails(file)" class="max-w-[260px] text-right"><span class="block truncate font-semibold text-slate-800">{{ file.title }}</span><span class="mt-1 block truncate text-xs text-slate-400">{{ file.originalFileName }}</span></button></td>
                    <td class="px-4 py-4 text-xs text-slate-600" dir="ltr">{{ file.extension }}</td>
                    <td class="px-4 py-4 text-xs text-slate-600">{{ formatSize(file.size) }}</td>
                    <td class="px-4 py-4"><span class="rounded-lg px-2.5 py-1 text-xs" [class.bg-emerald-50]="file.isUsed" [class.text-emerald-700]="file.isUsed" [class.bg-slate-100]="!file.isUsed" [class.text-slate-600]="!file.isUsed">{{ file.usageCount.toLocaleString('fa-IR') }} محصول</span></td>
                    <td class="px-4 py-4 text-xs text-slate-500">{{ formatDate(file.createdAt) }}</td>
                    <td class="px-4 py-4"><div class="flex items-center gap-3"><button type="button" (click)="download(file)" [disabled]="busy()" class="text-xs font-semibold text-indigo-700 disabled:opacity-40">دانلود</button><button type="button" (click)="openDetails(file)" class="text-xs font-semibold text-slate-600">جزئیات</button></div></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-5 text-xs text-slate-500">
            <span>صفحه {{ page().toLocaleString('fa-IR') }} از {{ totalPages().toLocaleString('fa-IR') }} · {{ totalCount().toLocaleString('fa-IR') }} فایل</span>
            <div class="flex gap-2"><button type="button" (click)="changePage(page()-1)" [disabled]="page() <= 1 || loading()" class="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(page()+1)" [disabled]="page() >= totalPages() || loading()" class="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40" aria-label="صفحه بعد">←</button></div>
          </div>
        } @else {
          <div class="mt-6 rounded-xl border border-dashed border-slate-200 p-8 text-center sm:p-10"><p class="text-sm font-semibold text-slate-700">فایلی پیدا نشد</p><p class="mt-2 text-xs text-slate-500">فیلترها را تغییر دهید یا فایل جدیدی بارگذاری کنید.</p></div>
        }
      </section>

      @if (selected(); as detail) {
        <section class="rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm sm:px-6 sm:py-6">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div><p class="text-xs text-slate-500">جزئیات فایل</p><h3 class="mt-1 text-lg font-bold text-slate-900">{{ detail.title }}</h3><p class="mt-1 break-all text-xs text-slate-500">{{ detail.originalFileName }}</p></div>
            <button type="button" (click)="selected.set(null)" class="text-xs font-semibold text-slate-500">بستن</button>
          </div>
          <div class="mt-4 grid gap-4 text-xs text-slate-600 sm:grid-cols-3"><p>نوع محتوا: <span dir="ltr">{{ detail.contentType }}</span></p><p>حجم: {{ formatSize(detail.size) }}</p><p>تعداد اتصال: {{ detail.usages.length.toLocaleString('fa-IR') }}</p></div>
          @if (canManage()) {
            <form class="mt-6 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-end" (ngSubmit)="saveTitle()">
              <label class="min-w-0 flex-1 text-xs font-semibold text-slate-600">ویرایش عنوان<input [(ngModel)]="editTitle" name="editTitle" maxlength="200" required class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-4 text-sm font-normal"></label>
              <button type="submit" [disabled]="busy() || !editTitle.trim() || editTitle.trim() === detail.title" class="h-11 self-end rounded-xl border border-slate-200 px-5 text-xs font-semibold text-slate-700 disabled:opacity-40">ذخیره عنوان</button>
              <button type="button" (click)="deleteSelected()" [disabled]="busy() || detail.usages.length > 0" class="h-11 self-end rounded-xl border border-rose-200 px-5 text-xs font-semibold text-rose-600 disabled:cursor-not-allowed disabled:opacity-40">حذف فایل</button>
            </form>
            @if (detail.usages.length > 0) { <p class="mt-2 text-xs text-amber-700">این فایل به محصول متصل است؛ ابتدا باید اتصال آن از محصول برداشته شود.</p> }
          }
          <div class="mt-6 border-t border-slate-100 pt-5">
            <h4 class="text-sm font-bold text-slate-800">محصولات متصل</h4>
            @if (detail.usages.length) {
              <ul class="mt-4 divide-y divide-slate-100">
                @for (usage of detail.usages; track usage.productFileId) { <li class="flex items-center justify-between gap-4 py-4 text-sm"><a [href]="'/admin/products/' + usage.productId" class="font-semibold text-indigo-700 hover:underline">{{ usage.productName }}</a><span class="text-xs text-slate-400">شناسه {{ usage.productId.toLocaleString('fa-IR') }}</span></li> }
              </ul>
            } @else { <p class="mt-2 text-xs text-slate-500">این فایل هنوز به محصولی متصل نشده است.</p> }
          </div>
        </section>
      }
      </div>
    </section>
  `,
})
export class FileManagerComponent {
  private readonly api = inject(FileApiService);
  private readonly auth = inject(AuthService);
  protected readonly files = signal<ManagedFile[]>([]);
  protected readonly settings = signal<FileManagerSettings | null>(null);
  protected readonly selected = signal<ManagedFileDetails | null>(null);
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly dragActive = signal(false);
  protected readonly extensions = signal<string[]>([]);
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly totalCount = signal(0);
  protected searchText = '';
  protected extension = '';
  protected usageFilter: 'all' | 'unused' | 'used' = 'all';
  protected uploadTitle = '';
  protected editTitle = '';
  private appliedSearch = '';

  constructor() {
    this.api.getSettings().subscribe({
      next: value => { this.settings.set(value); this.extensions.set(value.allowedExtensions); },
      error: error => this.error.set(this.errorText(error, 'دریافت محدودیت‌های فایل انجام نشد.')),
    });
    this.load();
  }

  protected canUpload(): boolean { return this.auth.hasPermission(['files.manage', 'products.create', 'products.edit']); }
  protected canManage(): boolean { return this.auth.hasPermission('files.manage'); }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.busy()) this.dragActive.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    event.preventDefault();
    const current = event.currentTarget as HTMLElement | null;
    const next = event.relatedTarget as Node | null;
    if (current && next && current.contains(next)) return;
    this.dragActive.set(false);
  }

  protected onFileDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
    if (this.busy() || !this.canUpload()) return;
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (!files.length) return;
    this.selectedFile.set(files[0]);
    this.message.set(files.length > 1
      ? 'فقط اولین فایل انتخاب شد؛ فایل‌های دیگر را جداگانه رها کنید.'
      : 'فایل برای بارگذاری انتخاب شد.');
    this.error.set('');
  }

  protected search(): void { this.appliedSearch = this.searchText.trim(); this.page.set(1); this.load(); }
  protected changePage(value: number): void { if (value < 1 || value > this.totalPages()) return; this.page.set(value); this.load(); }
  protected reload(): void { this.load(); const item = this.selected(); if (item) this.openDetails({ id: item.id } as ManagedFile); }

  protected upload(input: HTMLInputElement): void {
    const file = this.selectedFile();
    if (!file || this.busy() || !this.canUpload()) return;
    this.startBusy();
    this.api.upload(file, this.uploadTitle).subscribe({
      next: created => {
        this.finishBusy('فایل با موفقیت بارگذاری شد.');
        this.uploadTitle = '';
        this.selectedFile.set(null);
        input.value = '';
        this.load();
        this.openDetails({ id: created.id } as ManagedFile);
      },
      error: error => this.fail(error, 'بارگذاری فایل انجام نشد.'),
    });
  }

  protected openDetails(file: ManagedFile): void {
    this.api.getById(file.id).subscribe({
      next: detail => { this.selected.set(detail); this.editTitle = detail.title; },
      error: error => this.error.set(this.errorText(error, 'دریافت جزئیات فایل انجام نشد.')),
    });
  }

  protected saveTitle(): void {
    const detail = this.selected();
    const title = this.editTitle.trim();
    if (!detail || !title || this.busy() || !this.canManage()) return;
    this.startBusy();
    this.api.update(detail.id, { rowVersion: detail.rowVersion, title }).subscribe({
      next: updated => { this.selected.set(updated); this.editTitle = updated.title; this.finishBusy('عنوان فایل به‌روزرسانی شد.'); this.load(); },
      error: error => this.fail(error, 'ویرایش فایل انجام نشد.'),
    });
  }

  protected deleteSelected(): void {
    const detail = this.selected();
    if (!detail || detail.usages.length || this.busy() || !this.canManage()) return;
    if (!globalThis.confirm('این فایل برای همیشه حذف شود؟')) return;
    this.startBusy();
    this.api.delete(detail.id).subscribe({
      next: () => { this.selected.set(null); this.finishBusy('فایل حذف شد.'); this.load(); },
      error: error => this.fail(error, 'حذف فایل انجام نشد.'),
    });
  }

  protected download(file: ManagedFile): void {
    if (this.busy()) return;
    this.startBusy();
    this.api.download(file.id).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = file.originalFileName;
        anchor.click();
        URL.revokeObjectURL(url);
        this.finishBusy('دریافت فایل آغاز شد.');
      },
      error: error => this.fail(error, 'دریافت فایل انجام نشد.'),
    });
  }

  protected formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes.toLocaleString('fa-IR')} بایت`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} کیلوبایت`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} مگابایت`;
    return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} گیگابایت`;
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date);
  }

  private load(): void {
    this.loading.set(true);
    const unused = this.usageFilter === 'all' ? null : this.usageFilter === 'unused';
    this.api.getPaged(this.page(), 20, this.appliedSearch, this.extension, unused).subscribe({
      next: result => {
        this.files.set(result.items);
        this.totalPages.set(Math.max(result.totalPages, 1));
        this.totalCount.set(result.totalCount);
        this.loading.set(false);
      },
      error: error => { this.loading.set(false); this.error.set(this.errorText(error, 'دریافت فهرست فایل‌ها انجام نشد.')); },
    });
  }

  private startBusy(): void { this.busy.set(true); this.error.set(''); this.message.set(''); }
  private finishBusy(message: string): void { this.busy.set(false); this.message.set(message); }
  private fail(error: unknown, fallback: string): void { this.busy.set(false); this.error.set(this.errorText(error, fallback)); }
  private errorText(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'برای این عملیات مجوز کافی ندارید.';
      if (error.status === 404) return 'فایل موردنظر پیدا نشد.';
      if (error.status === 409) return error.error?.detail ?? 'فایل در حال استفاده است یا هم‌زمان تغییر کرده است.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
