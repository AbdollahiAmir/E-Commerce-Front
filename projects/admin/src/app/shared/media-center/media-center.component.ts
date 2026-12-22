import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MediaApiService } from '../../core/media/media-api.service';
import { MediaItem, PagedMedia } from '../../core/media/media.models';
import { IconComponent } from '../ui/icon.component';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
@Component({
  selector: 'app-media-center',
  imports: [FormsModule, HasPermissionDirective, IconComponent],
  template: `
    <div class="space-y-6">
      @if (!pageMode) {
        <div class="space-y-3">
          @if (label) { <p class="text-xs font-semibold text-slate-600">{{ label }}</p> }
          @if (selectedIds.length) {
            <div class="flex flex-wrap gap-3">
              @for (id of selectedIds; track id) {
                <div class="group relative">
                  <img [src]="api.fileUrl(id, true)" [alt]="label" class="size-20 rounded-xl border border-slate-200 bg-slate-50 object-contain p-1">
                  <button type="button" (click)="removeSelected(id)" class="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-rose-600 text-xs font-bold text-white shadow" aria-label="حذف تصویر انتخاب‌شده"><app-icon name="close" size="13" /></button>
                </div>
              }
            </div>
          } @else {
            <div class="flex min-h-20 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-4 text-xs text-slate-400">هنوز تصویری انتخاب نشده است.</div>
          }
          <div class="flex flex-wrap gap-2">
            <button type="button" (click)="openPicker()" class="h-10 rounded-xl border border-indigo-200 bg-indigo-50 px-5 text-xs font-bold text-indigo-700 hover:bg-indigo-100">انتخاب یا بارگذاری تصویر</button>
          </div>
          @if (multiple) { <p class="text-[11px] leading-5 text-slate-400">می‌توانید چند تصویر انتخاب کنید. با تأیید، شناسه همه تصاویر به فرم برمی‌گردد.</p> }
        </div>
      }

      @if (pageMode || isOpen()) {
        <div [class]="pageMode ? 'w-full' : 'media-center-picker__overlay fixed inset-0 z-[100] overflow-y-auto p-2 sm:p-5'" [attr.role]="pageMode ? null : 'dialog'" [attr.aria-modal]="pageMode ? null : 'true'" [attr.aria-label]="pageMode ? null : 'انتخاب از مدیا سنتر'">
          <section [class]="pageMode ? 'mx-auto w-full max-w-7xl space-y-6' : 'media-center-picker__panel mx-auto my-2 max-w-6xl space-y-5 rounded-xl px-5 py-4 shadow-2xl sm:my-4 sm:px-6 sm:py-6'">
            <header class="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 pb-4 pt-4 sm:flex-row sm:items-center sm:gap-4">
              <div class="flex min-w-0 flex-col gap-1">
                <p class="text-xs font-semibold leading-5 text-indigo-600">مدیریت فایل‌های تصویری</p>
                <h2 class="text-xl font-bold leading-8 text-slate-900">{{ pageMode ? 'مدیا سنتر' : 'انتخاب تصویر از مدیا سنتر' }}</h2>
                <p class="text-xs leading-6 text-slate-500">{{ pageMode ? 'همه تصاویر بارگذاری‌شده فروشگاه در یک محل' : (multiple ? 'یک یا چند تصویر را انتخاب کنید.' : 'یک تصویر را برای این فیلد انتخاب کنید.') }}</p>
              </div>
              @if (!pageMode) {
                <button type="button" (click)="closePicker()" [disabled]="uploading()" class="flex size-10 shrink-0 items-center justify-center self-start rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 disabled:opacity-40 sm:self-center" aria-label="بستن مدیا سنتر" title="بستن"><app-icon name="close" size="18" /></button>
              }
            </header>

            @if (error()) { <div role="alert" class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-6 text-rose-700">{{ error() }}</div> }
            @if (success()) { <div role="status" class="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs leading-6 text-emerald-700">{{ success() }}</div> }

            <div class="relative space-y-5 rounded-xl" (dragover)="onDragOver($event)" (dragleave)="onDragLeave($event)" (drop)="onDrop($event)">
              @if (dragActive()) {
                <div class="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl border-2 border-dashed border-indigo-500 bg-indigo-50/80 text-sm font-bold text-indigo-700">تصاویر را برای بارگذاری رها کنید</div>
              }
            <div class="media-center-picker__toolbar flex flex-col gap-3 rounded-lg border px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex min-w-0 flex-1 gap-2">
                <input name="search" [(ngModel)]="query" [ngModelOptions]="{ standalone: true }" (keydown.enter)="$event.preventDefault(); search()" type="search" placeholder="جست‌وجو بر اساس نام فایل..." class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-4 text-xs outline-none focus:border-indigo-500">
                <button type="button" (click)="search()" [disabled]="loading() || uploading()" class="h-10 shrink-0 rounded-lg border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-600 disabled:opacity-40">جست‌وجو</button>
              </div>
              <div
                class="media-center-picker__dropzone flex min-h-20 flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-5 py-3 text-center transition sm:min-w-56"
                [class.media-center-picker__dropzone--active]="dragActive()"
                [class.opacity-60]="uploading()"
                >
                <span class="text-xs font-semibold">فایل تصویری را اینجا رها کنید</span>
                <span class="text-[11px] text-slate-500">یا از دستگاه انتخاب کنید</span>
                <label class="inline-flex h-8 cursor-pointer items-center justify-center rounded-md bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700">
                  {{ uploading() ? 'در حال بارگذاری...' : 'انتخاب تصویر' }}
                  <input type="file" accept="image/*" [multiple]="multiple || pageMode" [disabled]="uploading()" (change)="uploadFiles($event)" class="hidden">
                </label>
              </div>
            </div>

            <div class="flex items-center justify-between px-5 text-xs text-slate-500">
              <span>{{ totalCount().toLocaleString('fa-IR') }} فایل تصویری</span>
              @if (!pageMode && multiple) { <span>{{ selected().length.toLocaleString('fa-IR') }} انتخاب‌شده</span> }
            </div>

            @if (loading()) {
              <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">@for (n of [1,2,3,4,5,6,7,8,9,10]; track n) { <div class="aspect-square animate-pulse rounded-xl bg-slate-100"></div> }</div>
            } @else if (items().length) {
              <div class="media-center-picker__grid grid grid-cols-2 gap-3 px-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                @for (item of items(); track item.id) {
                  <article class="overflow-hidden rounded-xl border bg-white transition" [class.border-indigo-500]="isSelected(item.id)" [class.ring-2]="isSelected(item.id)" [class.ring-indigo-100]="isSelected(item.id)" [class.border-slate-200]="!isSelected(item.id)">
                    <button type="button" (click)="choose(item)" [disabled]="pageMode" class="block w-full text-right disabled:cursor-default">
                      <div class="relative aspect-square bg-slate-100">
                        <img [src]="api.fileUrl(item.id, true)" [alt]="item.originalFileName" loading="lazy" class="size-full object-contain">
                        @if (isSelected(item.id) && !pageMode) { <span class="absolute left-2 top-2 flex size-7 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white"><app-icon name="check" size="15" /></span> }
                        @if (item.isUsed) { <span class="absolute bottom-2 right-2 rounded-md bg-slate-900/75 px-2 py-1 text-[10px] font-semibold text-white">در حال استفاده</span> }
                      </div>
                    </button>
                    <div class="space-y-1.5 px-4 py-3">
                      <p class="truncate text-xs font-semibold text-slate-700" [title]="item.originalFileName">{{ item.originalFileName }}</p>
                      <p class="text-[10px] text-slate-400">{{ formatSize(item.size) }} · {{ item.width ?? '؟' }}×{{ item.height ?? '؟' }}</p>
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-[10px] text-slate-400">{{ formatDate(item.createdAt) }}</span>
                        @if (pageMode) {
                          @if (deletingId() === item.id) {
                            <button *appHasPermission="'media.manage'" type="button" (click)="deleteItem(item)" [disabled]="busyDeleteId() === item.id" class="text-[10px] font-bold text-rose-700 disabled:opacity-40">{{ busyDeleteId() === item.id ? 'در حال حذف...' : 'تأیید' }}</button>
                            <button type="button" (click)="deletingId.set(null)" [disabled]="busyDeleteId() === item.id" class="text-[10px] text-slate-500 disabled:opacity-40">لغو</button>
                          } @else {
                            <button *appHasPermission="'media.manage'" type="button" (click)="requestDelete(item)" [disabled]="item.isUsed || busyDeleteId() === item.id" [title]="item.isUsed ? 'این فایل در یک بخش سایت استفاده می‌شود و قابل حذف نیست.' : 'حذف فایل'" class="text-[10px] font-semibold text-rose-600 disabled:cursor-not-allowed disabled:opacity-30">حذف</button>
                          }
                        }
                      </div>
                    </div>
                  </article>
                }
              </div>
            } @else {
              <div class="mx-5 rounded-xl border border-dashed border-slate-200 px-6 py-8 text-center sm:py-10">
                <div class="mx-auto flex size-12 items-center justify-center border border-slate-200 text-slate-400"><app-icon name="image" size="25" /></div>
                <h3 class="mt-3 font-bold text-slate-800">تصویری پیدا نشد</h3>
                <p class="mt-1 text-xs text-slate-500">عبارت جست‌وجو را تغییر دهید یا تصویر جدیدی بارگذاری کنید.</p>
              </div>
            }

            <footer class="flex flex-col-reverse items-center justify-between gap-3 border-t border-slate-100 px-5 pt-4 sm:flex-row">
              <span class="text-xs text-slate-500">صفحه {{ page().toLocaleString('fa-IR') }} از {{ pages().toLocaleString('fa-IR') }}</span>
              <div class="flex w-full gap-2 sm:w-auto">
                <button type="button" (click)="changePage(page()-1)" [disabled]="page() <= 1 || loading()" class="h-9 flex-1 rounded-lg border border-slate-200 px-5 text-xs font-semibold disabled:opacity-40 sm:flex-none" aria-label="صفحه قبل">→</button>
                <button type="button" (click)="changePage(page()+1)" [disabled]="page() >= pages() || loading()" class="h-10 flex-1 rounded-lg border border-slate-200 px-5 text-xs font-semibold disabled:opacity-40 sm:flex-none" aria-label="صفحه بعد">←</button>
              </div>
              @if (!pageMode) {
                <div class="flex w-full gap-2 sm:w-auto">
                  <button type="button" (click)="closePicker()" [disabled]="uploading()" class="h-9 flex-1 rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-600 disabled:opacity-40 sm:flex-none">انصراف</button>
                  <button type="button" (click)="confirmSelection()" [disabled]="selected().length === 0 || uploading()" class="h-9 flex-1 rounded-lg bg-indigo-600 px-5 text-xs font-bold text-white disabled:opacity-40 sm:flex-none">تأیید انتخاب ({{ selected().length }})</button>
                </div>
              }
            </footer>
            </div>
          </section>
        </div>
      }
    </div>
  `,
})
export class MediaCenterComponent implements OnInit {
  protected readonly api = inject(MediaApiService);

  @Input() pageMode = false;
  @Input() autoOpen = false;
  @Input() multiple = false;
  @Input() label = 'تصویر';
  @Input() selectedIds: string[] = [];
  @Output() readonly selectedIdsChange = new EventEmitter<string[]>();
  @Output() readonly closed = new EventEmitter<void>();

  protected readonly items = signal<MediaItem[]>([]);
  protected readonly selected = signal<string[]>([]);
  protected readonly loading = signal(false);
  protected readonly uploading = signal(false);
  protected readonly dragActive = signal(false);
  protected readonly isOpen = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected readonly page = signal(1);
  protected readonly pages = signal(1);
  protected readonly totalCount = signal(0);
  protected readonly deletingId = signal<string | null>(null);
  protected readonly busyDeleteId = signal<string | null>(null);
  protected query = '';
  private appliedQuery = '';

  constructor() {}

  ngOnInit(): void {
    if (this.pageMode) this.load();
    else if (this.autoOpen) this.openPicker();
  }

  protected openPicker(): void {
    this.selected.set([...this.selectedIds]);
    this.error.set('');
    this.success.set('');
    this.isOpen.set(true);
    this.load();
  }

  protected closePicker(): void {
    this.isOpen.set(false);
    this.error.set('');
    this.closed.emit();
  }

  protected choose(item: MediaItem): void {
    if (this.multiple) {
      this.selected.update((ids) => ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id]);
    } else {
      this.selected.set([item.id]);
    }
  }

  protected isSelected(id: string): boolean {
    return this.selected().includes(id);
  }

  protected confirmSelection(): void {
    if (this.uploading() || !this.selected().length) return;
    this.selectedIdsChange.emit([...this.selected()]);
    this.closePicker();
  }

  protected removeSelected(id: string): void {
    this.selectedIdsChange.emit(this.selectedIds.filter((value) => value !== id));
  }

  protected search(): void {
    this.appliedQuery = this.query.trim();
    this.page.set(1);
    this.load();
  }

  protected changePage(value: number): void {
    if (value < 1 || value > this.pages()) return;
    this.page.set(value);
    this.load();
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.uploading()) this.dragActive.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    event.preventDefault();
    const current = event.currentTarget as HTMLElement | null;
    const next = event.relatedTarget as Node | null;
    if (current && next && current.contains(next)) return;
    this.dragActive.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragActive.set(false);
    if (this.uploading()) return;
    const files = Array.from(event.dataTransfer?.files ?? []).filter((file) => file.type.startsWith('image/'));
    this.uploadFileList(files);
  }

  protected uploadFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.uploadFileList(Array.from(input.files ?? []), input);
  }

  private uploadFileList(files: File[], input?: HTMLInputElement): void {
    if (this.uploading() || !files.length) return;
    this.uploading.set(true);
    this.error.set('');
    this.success.set('');
    forkJoin(files.map((file) => this.api.upload(file))).subscribe({
      next: (uploaded) => {
        this.uploading.set(false);
        if (!this.pageMode) {
          const ids = uploaded.map((media) => media.id);
          this.selected.set(this.multiple ? [...new Set([...this.selected(), ...ids])] : [ids[ids.length - 1]]);
        }
        this.success.set(`${uploaded.length.toLocaleString('fa-IR')} تصویر با موفقیت بارگذاری شد.`);
        this.page.set(1);
        this.appliedQuery = '';
        this.query = '';
        this.load();
        if (input) input.value = '';
      },
      error: (error: unknown) => {
        this.uploading.set(false);
        this.error.set(this.errorText(error, 'بارگذاری تصویر انجام نشد.'));
        if (input) input.value = '';
      },
    });
  }

  protected requestDelete(item: MediaItem): void {
    if (item.isUsed) return;
    this.deletingId.set(item.id);
  }

  protected deleteItem(item: MediaItem): void {
    if (item.isUsed || this.deletingId() !== item.id || this.busyDeleteId() === item.id) return;
    this.busyDeleteId.set(item.id);
    this.error.set('');
    this.api.delete(item.id).subscribe({
      next: () => {
        this.busyDeleteId.set(null);
        this.deletingId.set(null);
        this.success.set('تصویر حذف شد.');
        if (this.items().length === 1 && this.page() > 1) this.page.update((value) => value - 1);
        this.load();
      },
      error: (error: unknown) => {
        this.busyDeleteId.set(null);
        this.deletingId.set(null);
        this.error.set(this.errorText(error, 'حذف تصویر انجام نشد. اگر تصویر به بخشی از سایت متصل باشد، امکان حذف آن وجود ندارد.'));
      },
    });
  }

  protected formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} بایت`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} کیلوبایت`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`;
  }

  protected formatDate(value: string): string {
    return new Date(value).toLocaleDateString('fa-IR-u-ca-persian');
  }

  private load(): void {
    this.loading.set(true);
    this.api.getPaged(this.page(), 20, this.appliedQuery).subscribe({
      next: (result: PagedMedia) => {
        this.items.set(result.items);
        this.pages.set(Math.max(result.totalPages, 1));
        this.totalCount.set(result.totalCount);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(this.errorText(error, 'دریافت فایل‌های مدیا سنتر انجام نشد.'));
      },
    });
  }

  private errorText(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'شما به این بخش دسترسی ندارید.';
      if (error.status === 409) return error.error?.detail ?? 'این تصویر در حال استفاده است یا هم‌زمان تغییر کرده است.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
