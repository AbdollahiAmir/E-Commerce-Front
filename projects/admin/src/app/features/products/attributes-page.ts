import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AttributeApiService } from '../../core/products/attribute-api.service';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import { IconComponent } from '../../shared/ui/icon.component';
import {
  AttributeDetails,
  AttributeListItem,
  CreateAttributeRequest,
  PagedAttributes,
} from '../../core/products/attribute.models';

@Component({
  selector: 'app-attributes-page',
  imports: [FormsModule, HasPermissionDirective, IconComponent],
  template: `
    <section class="space-y-6">
      <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p class="text-sm font-semibold text-indigo-600">مدیریت کاتالوگ</p>
          <h1 class="mt-2 text-2xl font-bold text-slate-900">ویژگی‌های محصولات</h1>
          <p class="mt-2 max-w-2xl text-sm leading-7 text-slate-500">ویژگی‌هایی مثل رنگ، سایز و ظرفیت را تعریف کنید تا هنگام ساخت تنوع‌های محصول از آن‌ها استفاده شود.</p>
        </div>
        <button *appHasPermission="'products.create'" type="button" (click)="toggleCreateForm()" class="inline-flex h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-700">
          {{ showCreateForm() ? 'بستن فرم' : 'افزودن ویژگی' }}
        </button>
      </header>

      @if (errorMessage()) {
        <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ errorMessage() }}</div>
      }
      @if (successMessage()) {
        <div role="status" class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-7 text-emerald-700">{{ successMessage() }}</div>
      }

      @if (showCreateForm()) {
        <section class="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6">
          <div class="mb-5">
            <h2 class="font-bold text-slate-900">ایجاد ویژگی جدید</h2>
            <p class="mt-1 text-xs leading-6 text-slate-500">کد ویژگی شناسه‌ی فنی و ثابت آن است؛ پس از ایجاد قابل تغییر نیست. ویژگی ابتدا غیرفعال ساخته می‌شود.</p>
          </div>
          <form (ngSubmit)="createAttribute()" class="grid gap-4 md:grid-cols-2">
            <label class="block">
              <span class="mb-2 block text-xs font-semibold text-slate-600">نام ویژگی</span>
              <input [(ngModel)]="newName" name="newName" required  class="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500" placeholder="مثلاً رنگ">
            </label>
            <label class="block">
              <span class="mb-2 block text-xs font-semibold text-slate-600">کد فنی (انگلیسی)</span>
              <input [(ngModel)]="newCode" name="newCode" required  dir="ltr" class="h-11 w-full rounded-xl border border-slate-200 px-3 text-left text-sm outline-none focus:border-indigo-500" placeholder="مثلاً color">
              <span class="mt-1 block text-[11px] text-slate-400">فقط حروف کوچک انگلیسی، عدد و زیرخط؛ شروع با حرف</span>
            </label>
            <label class="flex items-center gap-2 text-sm text-slate-700 md:col-span-2">
              <input type="checkbox" [(ngModel)]="newIsColor" name="newIsColor" class="size-4 accent-indigo-600">
              این ویژگی از نوع رنگ است (برای نمایش کد رنگ در تنوع محصول)
            </label>
            <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end md:col-span-2">
              <button type="button" (click)="resetCreateForm()" class="h-10 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600">انصراف</button>
              <button *appHasPermission="['products.create', 'products.edit']" type="submit" [disabled]="isCreating() || !isCreateFormValid()" class="h-10 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{{ isCreating() ? 'در حال ایجاد...' : 'ایجاد ویژگی' }}</button>
            </div>
          </form>
        </section>
      }

      @if (editingAttribute(); as editing) {
        <section class="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 sm:p-6">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="font-bold text-slate-900">ویرایش ویژگی</h2>
              <p class="mt-1 text-xs text-slate-500">کد فنی: <span dir="ltr">{{ editing.code }}</span> · نوع رنگ: {{ editing.isColor ? 'بله' : 'خیر' }}</p>
            </div>
            <button type="button" (click)="cancelEdit()" class="text-xs font-semibold text-slate-500 underline">بستن</button>
          </div>
          <form (ngSubmit)="saveEdit()" class="mt-4 flex flex-col gap-3 sm:flex-row">
            <label class="min-w-0 flex-1">
              <span class="mb-2 block text-xs font-semibold text-slate-600">نام ویژگی</span>
              <input [(ngModel)]="editName" name="editName" required  class="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
            </label>
            <div class="flex items-end">
              <button *appHasPermission="['products.create', 'products.edit']" type="submit" [disabled]="isSavingEdit() || !editName.trim()" class="h-11 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white disabled:opacity-50">{{ isSavingEdit() ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}</button>
            </div>
          </form>
        </section>
      }

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="border-b border-slate-100 p-4 sm:p-5">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 class="font-bold text-slate-900">فهرست ویژگی‌ها</h2>
              <p class="mt-1 text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} ویژگی ثبت شده</p>
            </div>
            <form (ngSubmit)="applySearch()" class="flex gap-2">
              <input [(ngModel)]="searchText" name="searchText" type="search" class="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm sm:w-64" placeholder="جست‌وجوی نام یا کد...">
              <button type="submit" class="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50">جست‌وجو</button>
            </form>
          </div>
        </div>

        @if (isLoading()) {
          <div class="space-y-4 p-5" aria-live="polite">
            @for (row of loadingRows; track row) {
              <div class="flex animate-pulse items-center gap-4">
                <div class="size-10 rounded-xl bg-slate-100"></div>
                <div class="flex-1"><div class="h-3 w-1/3 rounded bg-slate-100"></div><div class="mt-2 h-2.5 w-1/5 rounded bg-slate-100"></div></div>
              </div>
            }
          </div>
        } @else if (items().length) {
          <div class="hidden overflow-x-auto md:block">
            <table class="w-full min-w-[760px] text-right">
              <thead class="bg-slate-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th class="px-5 py-4">ویژگی</th>
                  <th class="px-4 py-4">کد فنی</th>
                  <th class="px-4 py-4">نوع</th>
                  <th class="px-4 py-4">استفاده در تنوع‌ها</th>
                  <th class="px-4 py-4">وضعیت</th>
                  <th class="px-5 py-4">عملیات</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (item of items(); track item.id) {
                  <tr class="hover:bg-slate-50/70">
                    <td class="px-5 py-4 text-sm font-semibold text-slate-800">{{ item.name }}</td>
                    <td class="px-4 py-4 text-xs text-slate-500" dir="ltr">{{ item.code }}</td>
                    <td class="px-4 py-4 text-xs text-slate-600">{{ item.isColor ? 'رنگ' : 'متنی' }}</td>
                    <td class="px-4 py-4 text-sm text-slate-600">{{ item.usageCount.toLocaleString('fa-IR') }}</td>
                    <td class="px-4 py-4"><button *appHasPermission="'products.activate'" type="button" (click)="toggleActive(item)" [disabled]="isRowBusy(item.id)" [class]="item.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" class="rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50">{{ isRowBusy(item.id) ? '...' : (item.isActive ? 'فعال' : 'غیرفعال') }}</button></td>
                    <td class="px-5 py-4">
                      <div class="flex items-center gap-2">
                        <button *appHasPermission="'products.edit'" type="button" (click)="beginEdit(item)" [disabled]="isRowBusy(item.id)" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-white disabled:opacity-50">ویرایش</button>
                        <button *appHasPermission="'products.activate'" type="button" (click)="toggleActive(item)" [disabled]="isRowBusy(item.id)" [class]="item.isActive ? 'text-amber-700 hover:bg-amber-50' : 'text-emerald-700 hover:bg-emerald-50'" class="rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50">{{ isRowBusy(item.id) ? '...' : (item.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی') }}</button>
                        @if (item.usageCount === 0) {
                          <button *appHasPermission="'products.delete'" type="button" (click)="requestDelete(item)" [disabled]="isRowBusy(item.id)" class="rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50">{{ pendingDeleteId() === item.id ? 'تأیید حذف؟' : 'حذف' }}</button>
                          @if (pendingDeleteId() === item.id) { <button type="button" (click)="cancelDelete()" class="text-xs text-slate-500">لغو</button> }
                        } @else {
                          <span class="text-[11px] text-slate-400">در حال استفاده؛ حذف‌ناپذیر</span>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="space-y-3 p-4 md:hidden">
            @for (item of items(); track item.id) {
              <article class="rounded-xl border border-slate-100 p-4">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0"><h3 class="font-semibold text-slate-800">{{ item.name }}</h3><p class="mt-1 text-xs text-slate-400" dir="ltr">{{ item.code }}</p></div>
                  <button *appHasPermission="'products.activate'" type="button" (click)="toggleActive(item)" [disabled]="isRowBusy(item.id)" [class]="item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="shrink-0 rounded-full px-3 py-1 text-xs disabled:opacity-50">{{ isRowBusy(item.id) ? '...' : (item.isActive ? 'فعال' : 'غیرفعال') }}</button>
                </div>
                <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{{ item.isColor ? 'ویژگی رنگی' : 'ویژگی متنی' }}</span><span>·</span><span>{{ item.usageCount.toLocaleString('fa-IR') }} تنوع</span>
                </div>
                <div class="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  <button *appHasPermission="'products.edit'" type="button" (click)="beginEdit(item)" [disabled]="isRowBusy(item.id)" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold">ویرایش</button>
                  
                  @if (item.usageCount === 0) {
                    <button *appHasPermission="'products.delete'" type="button" (click)="requestDelete(item)" [disabled]="isRowBusy(item.id)" class="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{{ pendingDeleteId() === item.id ? 'تأیید حذف؟' : 'حذف' }}</button>
                    @if (pendingDeleteId() === item.id) { <button type="button" (click)="cancelDelete()" class="px-2 text-xs text-slate-500">لغو</button> }
                  }
                </div>
              </article>
            }
          </div>

          <div class="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
            <p class="text-xs text-slate-500">صفحه {{ currentPage().toLocaleString('fa-IR') }} از {{ totalPages().toLocaleString('fa-IR') }}</p>
            <div class="flex items-center gap-2">
              <button type="button" (click)="changePage(currentPage() - 1)" [disabled]="currentPage() <= 1" class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-40" aria-label="صفحه قبل">→</button>
              <button type="button" (click)="changePage(currentPage() + 1)" [disabled]="currentPage() >= totalPages()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-40" aria-label="صفحه بعد">←</button>
            </div>
          </div>
        } @else {
          <div class="px-5 py-16 text-center">
            <div class="mx-auto flex size-14 items-center justify-center border border-slate-200 text-slate-500"><app-icon name="tag" size="24" /></div>
            <h3 class="mt-4 font-bold text-slate-900">ویژگی‌ای پیدا نشد</h3>
            <p class="mt-2 text-sm text-slate-500">می‌توانید یک ویژگی جدید ایجاد کنید یا عبارت جست‌وجو را تغییر دهید.</p>
          </div>
        }
      </section>
      <p class="rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-500">ویژگی‌ای که در یک یا چند تنوع محصول استفاده شده باشد قابل حذف نیست؛ برای کنار گذاشتن آن، غیرفعالش کنید. کدهای فنی نیز پس از ایجاد ثابت می‌مانند.</p>
    </section>
  `,
})
export class AttributesPage {
  private readonly api = inject(AttributeApiService);
  private requestNumber = 0;

  protected readonly items = signal<AttributeListItem[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly isCreating = signal(false);
  protected readonly isSavingEdit = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly totalCount = signal(0);
  protected readonly showCreateForm = signal(false);
  protected readonly editingAttribute = signal<AttributeDetails | null>(null);
  protected readonly busyRowId = signal<number | null>(null);
  protected readonly pendingDeleteId = signal<number | null>(null);
  protected readonly loadingRows = [1, 2, 3, 4, 5];

  protected searchText = '';
  protected appliedSearch = '';
  protected newName = '';
  protected newCode = '';
  protected newIsColor = false;
  protected editName = '';

  constructor() {
    this.loadAttributes();
  }

  protected isCreateFormValid(): boolean {
    return !!this.newName.trim() && /^[a-z][a-z0-9_]{0,99}$/.test(this.newCode);
  }

  protected totalCountLabel(): string {
    return this.totalCount().toLocaleString('fa-IR');
  }

  protected applySearch(): void {
    this.appliedSearch = this.searchText.trim();
    this.currentPage.set(1);
    this.loadAttributes();
  }

  protected changePage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadAttributes();
  }

  protected loadAttributes(): void {
    const requestNumber = ++this.requestNumber;
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.api.getPaged(this.currentPage(), 20, this.appliedSearch).subscribe({
      next: (result: PagedAttributes) => {
        if (requestNumber !== this.requestNumber) return;
        this.items.set(result.items);
        this.totalPages.set(Math.max(result.totalPages, 1));
        this.totalCount.set(result.totalCount);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        if (requestNumber !== this.requestNumber) return;
        this.isLoading.set(false);
        this.errorMessage.set(this.readError(error, 'دریافت ویژگی‌های محصولات انجام نشد.'));
      },
    });
  }

  protected toggleCreateForm(): void {
    this.showCreateForm.update((value) => !value);
    this.errorMessage.set('');
  }

  protected resetCreateForm(): void {
    this.newName = '';
    this.newCode = '';
    this.newIsColor = false;
    this.showCreateForm.set(false);
  }

  protected createAttribute(): void {
    if (!this.isCreateFormValid()) return;
    const request: CreateAttributeRequest = {
      name: this.newName.trim(),
      code: this.newCode,
      isColor: this.newIsColor,
      isActive: false,
    };
    this.isCreating.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api.create(request).subscribe({
      next: (created) => {
        this.isCreating.set(false);
        this.resetCreateForm();
        this.successMessage.set(`ویژگی «${created.name}» ایجاد شد و در حال حاضر غیرفعال است.`);
        this.currentPage.set(1);
        this.loadAttributes();
      },
      error: (error: unknown) => {
        this.isCreating.set(false);
        this.errorMessage.set(this.readError(error, 'ایجاد ویژگی انجام نشد.'));
      },
    });
  }

  protected beginEdit(item: AttributeListItem): void {
    this.busyRowId.set(item.id);
    this.errorMessage.set('');
    this.api.getById(item.id).subscribe({
      next: (detail) => {
        this.busyRowId.set(null);
        this.editingAttribute.set(detail);
        this.editName = detail.name;
      },
      error: (error: unknown) => {
        this.busyRowId.set(null);
        this.errorMessage.set(this.readError(error, 'دریافت جزئیات ویژگی انجام نشد.'));
      },
    });
  }

  protected cancelEdit(): void {
    this.editingAttribute.set(null);
    this.editName = '';
  }

  protected saveEdit(): void {
    const detail = this.editingAttribute();
    const name = this.editName.trim();
    if (!detail || !name) return;
    this.isSavingEdit.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api.edit(detail.id, { name, rowVersion: detail.rowVersion }).subscribe({
      next: (updated) => {
        this.isSavingEdit.set(false);
        this.editingAttribute.set(null);
        this.items.update((items) => items.map((item) => item.id === updated.id ? { ...item, name: updated.name } : item));
        this.successMessage.set('نام ویژگی با موفقیت ویرایش شد.');
      },
      error: (error: unknown) => {
        this.isSavingEdit.set(false);
        this.errorMessage.set(this.readError(error, 'ویرایش ویژگی انجام نشد.'));
      },
    });
  }

  protected toggleActive(item: AttributeListItem): void {
    this.busyRowId.set(item.id);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api.getById(item.id).subscribe({
      next: (detail) => {
        this.api.setActive(item.id, { isActive: !detail.isActive, rowVersion: detail.rowVersion }).subscribe({
          next: (updated) => {
            this.busyRowId.set(null);
            this.items.update((items) => items.map((current) => current.id === updated.id ? { ...current, isActive: updated.isActive } : current));
            this.successMessage.set(`ویژگی «${updated.name}» ${updated.isActive ? 'فعال' : 'غیرفعال'} شد.`);
          },
          error: (error: unknown) => {
            this.busyRowId.set(null);
            this.errorMessage.set(this.readError(error, 'تغییر وضعیت ویژگی انجام نشد.'));
          },
        });
      },
      error: (error: unknown) => {
        this.busyRowId.set(null);
        this.errorMessage.set(this.readError(error, 'دریافت اطلاعات وضعیت ویژگی انجام نشد.'));
      },
    });
  }

  protected isRowBusy(id: number): boolean {
    return this.busyRowId() === id;
  }

  protected requestDelete(item: AttributeListItem): void {
    if (item.usageCount > 0) {
      this.errorMessage.set('این ویژگی در تنوع‌های محصول استفاده شده و قابل حذف نیست؛ می‌توانید آن را غیرفعال کنید.');
      return;
    }
    if (this.pendingDeleteId() !== item.id) {
      this.pendingDeleteId.set(item.id);
      return;
    }
    this.busyRowId.set(item.id);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api.delete(item.id).subscribe({
      next: () => {
        this.busyRowId.set(null);
        this.pendingDeleteId.set(null);
        this.successMessage.set(`ویژگی «${item.name}» حذف شد.`);
        if (this.items().length === 1 && this.currentPage() > 1) this.currentPage.update((page) => page - 1);
        this.loadAttributes();
      },
      error: (error: unknown) => {
        this.busyRowId.set(null);
        this.pendingDeleteId.set(null);
        this.errorMessage.set(this.readError(error, 'حذف ویژگی انجام نشد.'));
      },
    });
  }

  protected cancelDelete(): void {
    this.pendingDeleteId.set(null);
  }

  private readError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'شما به این بخش دسترسی ندارید.';
      if (error.status === 409) return error.error?.detail ?? 'این ویژگی هم‌زمان تغییر کرده یا در حال استفاده است. اطلاعات را بازخوانی و دوباره تلاش کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
