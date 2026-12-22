import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { IconComponent } from '../../shared/ui/icon.component';
import { CatalogApiService } from '../../core/products/catalog-api.service';
import { BrandDetails, BrandListItem, CreateBrandRequest, PagedBrands } from '../../core/products/catalog.models';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
@Component({
  selector: 'app-brands-page',
  imports: [FormsModule, MediaCenterComponent, HasPermissionDirective, IconComponent],
  template: `
    <section class="space-y-6">
      <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p class="text-sm font-semibold text-indigo-600">مدیریت کاتالوگ</p>
          <h1 class="mt-2 text-2xl font-bold text-slate-900">برندها</h1>
          <p class="mt-2 max-w-2xl text-sm leading-7 text-slate-500">برندهای محصولات را مدیریت کنید. هر برند می‌تواند لوگو، نشانی اختصاصی و توضیحات داشته باشد.</p>
        </div>
        <button *appHasPermission="'brands.manage'" type="button" (click)="showForm.set(!showForm())" class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white">{{ showForm() ? 'بستن فرم' : 'افزودن برند' }}</button>
      </header>

      @if (error()) { <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{{ error() }}</div> }
      @if (success()) { <div role="status" class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{{ success() }}</div> }

      @if (showForm()) {
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 class="font-bold text-slate-900">{{ editing() ? 'ویرایش برند' : 'ایجاد برند جدید' }}</h2>
          <form class="mt-5 grid gap-4 md:grid-cols-2" (ngSubmit)="save()">
            <label class="block"><span class="mb-2 block text-xs font-semibold text-slate-600">نام برند *</span><input name="name" [(ngModel)]="name" required  class="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"></label>
            <label class="block"><span class="mb-2 block text-xs font-semibold text-slate-600">نشانی (Slug)</span><input name="slug" [(ngModel)]="slug"  dir="ltr" class="h-11 w-full rounded-xl border border-slate-200 px-3 text-left text-sm" placeholder="brand-name"></label>
            <label class="block md:col-span-2"><span class="mb-2 block text-xs font-semibold text-slate-600">توضیحات</span><textarea name="description" [(ngModel)]="description"  rows="3" class="w-full rounded-xl border border-slate-200 p-3 text-sm"></textarea></label>
            <div class="md:col-span-2">
              <app-media-center label="لوگوی برند" [selectedIds]="logoId() ? [logoId()!] : []" (selectedIdsChange)="setLogoSelection($event)" />
              <label class="mt-3 block"><span class="mb-2 block text-xs font-semibold text-slate-600">متن جایگزین لوگو (Alt)</span><input name="logoAlt" [(ngModel)]="logoAlt"  class="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"></label>
            </div>
            <label class="flex items-center gap-2 text-sm text-slate-700 md:col-span-2"><input type="checkbox" name="isActive" [(ngModel)]="isActive" class="size-4 accent-indigo-600"> برند فعال باشد</label>
            <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end md:col-span-2">
              <button type="button" (click)="cancelForm()" class="h-10 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600">انصراف</button>
              <button *appHasPermission="'brands.manage'" type="submit" [disabled]="saving() || !name.trim()" class="h-10 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white disabled:opacity-50">{{ saving() ? 'در حال ذخیره...' : 'ذخیره برند' }}</button>
            </div>
          </form>
        </section>
      }

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
          <div><h2 class="font-bold text-slate-900">فهرست برندها</h2><p class="mt-1 text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} برند</p></div>
          <form class="flex gap-2" (ngSubmit)="search()"><input name="query" [(ngModel)]="query" type="search" placeholder="جست‌وجوی برند..." class="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm sm:w-64"><button class="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold">جست‌وجو</button></form>
        </div>
        @if (loading()) {
          <div class="space-y-4 p-5">@for (n of [1,2,3,4]; track n) { <div class="h-12 animate-pulse rounded-xl bg-slate-100"></div> }</div>
        } @else if (items().length) {
          <div class="hidden overflow-x-auto md:block"><table class="w-full min-w-[720px] text-right">
            <thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-5 py-4">برند</th><th class="px-4 py-4">نشانی</th><th class="px-4 py-4">تعداد محصولات</th><th class="px-4 py-4">وضعیت</th><th class="px-5 py-4">عملیات</th></tr></thead>
            <tbody class="divide-y divide-slate-100">@for (item of items(); track item.id) {
              <tr class="hover:bg-slate-50/70">
                <td class="px-5 py-4"><div class="flex items-center gap-3">@if (item.logoMediaId) { <img [src]="api.imageUrl(item.logoMediaId)" [alt]="item.name" class="size-10 rounded-lg border border-slate-100 object-contain"> } @else { <div class="flex size-10 items-center justify-center border border-slate-200 text-slate-400"><app-icon name="image" size="19" /></div> }<span class="text-sm font-semibold text-slate-800">{{ item.name }}</span></div></td>
                <td class="px-4 py-4 text-xs text-slate-500" dir="ltr">{{ item.slug }}</td><td class="px-4 py-4 text-sm text-slate-600">{{ item.productCount.toLocaleString('fa-IR') }}</td>
                <td class="px-4 py-4"><button *appHasPermission="'brands.manage'" type="button" (click)="toggleActive(item)" [disabled]="busyId() !== null" [class]="item.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" class="rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50">{{ item.isActive ? 'فعال' : 'غیرفعال' }}</button></td>
                <td class="px-5 py-4"><div class="flex gap-2"><button *appHasPermission="'brands.manage'" type="button" (click)="edit(item)" [disabled]="busyId() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">ویرایش</button><button *appHasPermission="'brands.manage'" type="button" (click)="delete(item)" [disabled]="busyId() !== null" class="rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40">{{ deletingId() === item.id ? 'تأیید حذف؟' : 'حذف' }}</button>@if (deletingId() === item.id) { <button type="button" (click)="deletingId.set(null)" class="text-xs text-slate-500">لغو</button> }</div></td>
              </tr>
            }</tbody>
          </table></div>
          <div class="space-y-3 p-4 md:hidden">@for (item of items(); track item.id) {
            <article class="rounded-xl border border-slate-100 p-4">
              <div class="flex items-center gap-3">@if (item.logoMediaId) { <img [src]="api.imageUrl(item.logoMediaId)" [alt]="item.name" class="size-11 rounded-lg object-contain"> } @else { <div class="size-11 rounded-lg bg-slate-100"></div> }<div class="min-w-0 flex-1"><h3 class="font-semibold">{{ item.name }}</h3><p class="mt-1 truncate text-xs text-slate-400" dir="ltr">{{ item.slug }}</p></div><button *appHasPermission="'brands.manage'" type="button" (click)="toggleActive(item)" [disabled]="busyId() !== null" [class]="item.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" class="rounded-full px-2 py-1 text-[11px] font-semibold disabled:opacity-50">{{ item.isActive ? 'فعال' : 'غیرفعال' }}</button></div>
              <p class="mt-3 text-xs text-slate-500">{{ item.productCount.toLocaleString('fa-IR') }} محصول</p>
              <div class="mt-3 flex gap-2 border-t border-slate-100 pt-3"><button *appHasPermission="'brands.manage'" type="button" (click)="edit(item)" [disabled]="busyId() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">ویرایش</button><button *appHasPermission="'brands.manage'" type="button" (click)="delete(item)" [disabled]="busyId() !== null" class="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 disabled:opacity-40">{{ deletingId() === item.id ? 'تأیید حذف؟' : 'حذف' }}</button>@if (deletingId() === item.id) { <button type="button" (click)="deletingId.set(null)" class="text-xs text-slate-500">لغو</button> }</div>
            </article>
          }</div>
          <div class="flex items-center justify-between border-t border-slate-100 px-5 py-4"><span class="text-xs text-slate-500">صفحه {{ page().toLocaleString('fa-IR') }} از {{ pages().toLocaleString('fa-IR') }}</span><div class="flex gap-2"><button type="button" (click)="changePage(page()-1)" [disabled]="page() <= 1" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(page()+1)" [disabled]="page() >= pages()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button></div></div>
        } @else { <div class="px-5 py-16 text-center"><h3 class="font-bold text-slate-900">برندی پیدا نشد</h3><p class="mt-2 text-sm text-slate-500">عبارت جست‌وجو را تغییر دهید یا برند جدیدی اضافه کنید.</p></div> }
      </section>
    </section>
  `,
})
export class BrandsPage {
  protected readonly api = inject(CatalogApiService);
  protected readonly items = signal<BrandListItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly showForm = signal(false);
  protected readonly editing = signal<BrandDetails | null>(null);
  protected readonly logoId = signal<string | null>(null);
  protected readonly busyId = signal<number | null>(null);
  protected readonly deletingId = signal<number | null>(null);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected readonly page = signal(1);
  protected readonly pages = signal(1);
  protected readonly totalCount = signal(0);
  protected query = '';
  private appliedQuery = '';
  protected name = '';
  protected slug = '';
  protected description = '';
  protected logoAlt = '';
  protected isActive = false;

  constructor() { this.load(); }

  protected load(): void {
    this.loading.set(true);
    this.api.getBrands(this.page(), 20, this.appliedQuery).subscribe({
      next: (result: PagedBrands) => { this.items.set(result.items); this.pages.set(Math.max(result.totalPages, 1)); this.totalCount.set(result.totalCount); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(this.errorText(error, 'دریافت برندها انجام نشد.')); },
    });
  }

  protected search(): void { this.appliedQuery = this.query.trim(); this.page.set(1); this.load(); }
  protected changePage(value: number): void { if (value < 1 || value > this.pages()) return; this.page.set(value); this.load(); }

  protected edit(item: BrandListItem): void {
    this.busyId.set(item.id); this.error.set('');
    this.api.getBrand(item.id).subscribe({
      next: (detail) => { this.busyId.set(null); this.editing.set(detail); this.name = detail.name; this.slug = detail.slug; this.description = detail.description ?? ''; this.logoId.set(detail.logoMediaId); this.logoAlt = detail.logoAlt ?? ''; this.isActive = detail.isActive; this.showForm.set(true); },
      error: (error: unknown) => { this.busyId.set(null); this.error.set(this.errorText(error, 'دریافت اطلاعات برند انجام نشد.')); },
    });
  }

  protected toggleActive(item: BrandListItem): void {
    if (this.busyId() !== null) return;
    this.busyId.set(item.id);
    this.api.getBrand(item.id).subscribe({
      next: (detail) => this.api.editBrand(item.id, { isActive: !detail.isActive, rowVersion: detail.rowVersion }).subscribe({
        next: () => { this.busyId.set(null); this.load(); },
        error: (error: unknown) => { this.busyId.set(null); this.error.set(this.errorText(error, 'تغییر وضعیت برند انجام نشد.')); },
      }),
      error: (error: unknown) => { this.busyId.set(null); this.error.set(this.errorText(error, 'دریافت اطلاعات برند انجام نشد.')); },
    });
  }

  protected save(): void {
    if (this.saving()) return;
    const cleanName = this.name.trim();
    if (!cleanName) return;
    this.saving.set(true); this.error.set(''); this.success.set('');
    const current = this.editing();
    if (!current) {
      const request: CreateBrandRequest = { name: cleanName, slug: this.slug.trim() || null, description: this.description.trim() || null, logoMediaId: this.logoId(), logoAlt: this.logoAlt.trim() || null, isActive: this.isActive };
      this.api.createBrand(request).subscribe({ next: (created) => { this.saving.set(false); this.cancelForm(); this.success.set(`برند «${created.name}» ایجاد شد.`); this.page.set(1); this.load(); }, error: (error: unknown) => { this.saving.set(false); this.error.set(this.errorText(error, 'ایجاد برند انجام نشد.')); } });
    } else {
      this.api.editBrand(current.id, { name: cleanName, slug: this.slug.trim(), description: this.description.trim(), logoMediaId: this.logoId(), logoAlt: this.logoAlt.trim() || undefined, removeLogo: !!current.logoMediaId && !this.logoId(), isActive: this.isActive, rowVersion: current.rowVersion }).subscribe({
        next: (updated) => { this.saving.set(false); this.cancelForm(); this.success.set(`برند «${updated.name}» ذخیره شد.`); this.load(); },
        error: (error: unknown) => { this.saving.set(false); this.error.set(this.errorText(error, 'ویرایش برند انجام نشد.')); },
      });
    }
  }

  protected setLogoSelection(ids: string[]): void { this.logoId.set(ids[0] ?? null); }

  protected delete(item: BrandListItem): void {
    if (this.busyId() !== null) return;
    if (this.deletingId() !== item.id) { this.deletingId.set(item.id); return; }
    this.busyId.set(item.id); this.error.set(''); this.success.set('');
    this.api.deleteBrand(item.id).subscribe({
      next: () => { this.busyId.set(null); this.deletingId.set(null); this.success.set(`برند «${item.name}» حذف شد.`); if (this.items().length === 1 && this.page() > 1) this.page.update(v => v - 1); this.load(); },
      error: (error: unknown) => { this.busyId.set(null); this.deletingId.set(null); this.error.set(this.errorText(error, 'حذف برند انجام نشد. ممکن است هنوز محصولی به آن وابسته باشد.')); },
    });
  }

  protected cancelForm(): void { this.showForm.set(false); this.editing.set(null); this.name=''; this.slug=''; this.description=''; this.logoId.set(null); this.logoAlt=''; this.isActive=false; }
  private errorText(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'شما به این بخش دسترسی ندارید.';
      if (error.status === 409) return error.error?.detail ?? 'اطلاعات برند هم‌زمان تغییر کرده است؛ دوباره اطلاعات را دریافت کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
