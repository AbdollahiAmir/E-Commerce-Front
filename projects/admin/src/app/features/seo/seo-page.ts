import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { SeoApiService } from '../../core/seo/seo-api.service';
import { SeoDetails, SeoListItem, SeoTarget } from '../../core/seo/seo.models';

@Component({
  selector: 'app-seo-page',
  imports: [ReactiveFormsModule],
  template: `
    <section>
      <div class="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">بهینه‌سازی موتور جست‌وجو</p><h1 class="mt-2 text-2xl font-bold text-slate-900">مدیریت SEO</h1><p class="mt-2 text-sm leading-7 text-slate-500">عنوان، توضیحات، نشانی canonical و وضعیت index صفحات را مدیریت کنید.</p><p class="mt-1 text-xs leading-6 text-slate-400">متن جایگزین تصاویر محصول و واریانت در جزئیات محصول، و Alt لوگو و تصویر دسته‌بندی در فرم همان بخش مدیریت می‌شود.</p></div><button type="button" (click)="loadSeo()" [disabled]="isLoading()" class="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 disabled:opacity-50">تازه‌سازی</button></div>
      @if (pageError()) { <div role="alert" class="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700"><span>{{ pageError() }}</span><button type="button" (click)="loadSeo()" [disabled]="isLoading()" class="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50">تلاش دوباره</button></div> }
      <section class="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><label class="block text-xs font-semibold text-slate-500">نوع محتوا<select formControlName="target" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal">@for (item of targets; track item.value) { <option [value]="item.value">{{ item.label }}</option> }</select></label><label class="block text-xs font-semibold text-slate-500">جست‌وجو<input formControlName="search" maxlength="200" placeholder="نام یا slug..." class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"></label><label class="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-700"><input type="checkbox" formControlName="onlyIncomplete" class="size-4 accent-indigo-600"> فقط موارد ناقص</label><div class="flex items-end gap-2"><button type="submit" [disabled]="isLoading()" class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-50">اعمال فیلتر</button><button type="button" (click)="clearFilters()" [disabled]="isLoading()" class="h-11 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 disabled:opacity-50">پاک‌کردن</button></div></form></section>
      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div class="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 class="font-bold text-slate-900">{{ targetLabel() }}</h2><span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} مورد</span></div>
        @if (isLoading()) { <p class="p-6 text-sm text-slate-500">در حال دریافت اطلاعات SEO...</p> }
        @else if (items().length) { <div class="divide-y divide-slate-100">@for (item of items(); track item.id) { <article class="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"><div class="min-w-0"><div class="flex flex-wrap items-center gap-2"><p class="text-sm font-semibold text-slate-800">{{ item.name }}</p><span [class]="item.isComplete ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'" class="rounded-full px-2.5 py-1 text-[10px] font-semibold">{{ item.isComplete ? 'کامل' : 'ناقص' }}</span>@if (item.noIndex) { <span class="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] text-slate-600">NoIndex</span> }</div><p class="mt-1 truncate text-xs text-slate-400" dir="ltr">{{ item.slug }}</p><p class="mt-1 truncate text-xs text-slate-500">{{ item.metaTitle || 'بدون عنوان سئو' }} · {{ item.metaDescription || 'بدون توضیحات سئو' }}</p><p class="mt-1 truncate text-[11px] text-slate-400" dir="ltr">{{ item.canonicalUrl || 'Canonical تنظیم نشده؛ آدرس پیش‌فرض صفحه استفاده می‌شود.' }}</p></div>@if (canEditSeo()) { <button type="button" (click)="editSeo(item)" [disabled]="editorLoadingId() !== null" class="shrink-0 rounded-lg border border-indigo-200 px-4 py-2 text-xs font-semibold text-indigo-700 disabled:opacity-40">{{ editorLoadingId() === item.id ? 'در حال دریافت...' : 'ویرایش SEO' }}</button> } @else { <span class="shrink-0 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-400">فقط مشاهده</span> }</article> }</div>
          <div class="flex items-center justify-between border-t border-slate-100 px-5 py-4"><span class="text-xs text-slate-500">صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button></div></div>
        } @else { <p class="p-12 text-center text-sm text-slate-500">موردی با این فیلترها پیدا نشد.</p> }
      </section>

      @if (selectedItem(); as item) { <div class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="ویرایش اطلاعات SEO"><section class="my-6 w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl"><div class="flex items-start justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">{{ targetLabel() }}</p><h2 class="mt-1 text-lg font-bold text-slate-900">{{ item.name }}</h2><p class="mt-1 text-xs text-slate-400" dir="ltr">{{ item.slug }}</p></div><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">بستن</button></div>
        @if (editorError()) { <p role="alert" class="mt-4 rounded-lg bg-rose-50 p-3 text-xs leading-6 text-rose-700">{{ editorError() }}</p> }
        <form [formGroup]="form" (ngSubmit)="saveSeo()" class="mt-5 space-y-4"><label class="block text-xs font-semibold text-slate-600">عنوان سئو<input formControlName="metaTitle" maxlength="200" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" placeholder="عنوانی روشن و مرتبط با محتوای صفحه"></label><p class="-mt-2 text-[10px] text-slate-400">{{ form.controls.metaTitle.value.length }} / ۲۰۰ نویسه</p><label class="block text-xs font-semibold text-slate-600">توضیحات سئو<textarea formControlName="metaDescription" maxlength="320" rows="3" class="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal" placeholder="خلاصه‌ای دقیق از محتوای این صفحه"></textarea></label><p class="-mt-2 text-[10px] text-slate-400">{{ form.controls.metaDescription.value.length }} / ۳۲۰ نویسه</p><label class="block text-xs font-semibold text-slate-600">Canonical URL<input formControlName="canonicalUrl" maxlength="500" dir="ltr" placeholder="https://example.com/page یا /page" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal"></label><p class="-mt-2 text-[10px] text-slate-400">فقط URL کامل با http/https یا مسیر داخلی که با / شروع شود. حداکثر ۵۰۰ نویسه.</p><label class="flex items-start gap-3 rounded-xl bg-slate-50 p-4 text-sm"><input type="checkbox" formControlName="noIndex" class="mt-0.5 size-4 accent-indigo-600"><span><span class="block font-semibold text-slate-700">NoIndex</span><span class="mt-1 block text-xs leading-5 text-slate-500">به موتور جست‌وجو اعلام می‌کند این صفحه را در نتایج جست‌وجو فهرست نکند.</span></span></label>@if (item.target === 4) { <div class="rounded-xl border border-slate-100 bg-slate-50 p-4"><label class="block text-xs font-semibold text-slate-600">متن جایگزین تصویر شاخص<input formControlName="coverAlt" maxlength="200" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal" placeholder="توضیح کوتاه و دقیق تصویر"></label><p class="mt-2 text-[10px] leading-5 text-slate-400">{{ form.controls.coverAlt.value.length }} / ۲۰۰ نویسه · برای مطلب دارای تصویر شاخص</p><div class="mt-3 flex justify-end">@if (canEditSeo()) { <button type="button" (click)="saveCoverAlt()" [disabled]="saving() || !form.controls.coverAlt.value.trim() || form.controls.coverAlt.value.trim() === (item.coverAlt ?? '')" class="rounded-lg border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-indigo-700 disabled:opacity-40">ذخیره Alt تصویر</button> }</div></div> }<div class="flex justify-end gap-2 pt-2"><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold disabled:opacity-40">انصراف</button><button type="submit" [disabled]="saving() || form.invalid" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">{{ saving() ? 'در حال ذخیره...' : 'ذخیره SEO' }}</button></div></form></section></div> }
    </section>
  `,
})
export class SeoPage {
  private readonly api = inject(SeoApiService);
  private readonly auth = inject(AuthService);
  private requestNumber = 0;
  private readonly allTargets: { value: SeoTarget; label: string }[] = [
    { value: 'Product', label: 'محصولات' },
    { value: 'Brand', label: 'برندها' },
    { value: 'Category', label: 'دسته‌بندی‌ها' },
    { value: 'BlogPost', label: 'مطالب بلاگ' },
    { value: 'BlogCategory', label: 'دسته‌بندی بلاگ' },
    { value: 'BlogTag', label: 'تگ‌های بلاگ' },
  ];
  protected readonly targets = this.allTargets.filter((item) => this.canReadTarget(item.value));
  protected readonly filterForm = new FormGroup({
    target: new FormControl<SeoTarget>(this.targets[0]?.value ?? 'Product', { nonNullable: true }),
    search: new FormControl('', { nonNullable: true }),
    onlyIncomplete: new FormControl(false, { nonNullable: true }),
  });
  protected readonly form = new FormGroup({
    metaTitle: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(200)] }),
    metaDescription: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(320)] }),
    canonicalUrl: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(500), Validators.pattern(/^(?:https?:\/\/\S+|\/(?!\/)[^\s]*)?$/i)] }),
    noIndex: new FormControl(false, { nonNullable: true }),
    coverAlt: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(200)] }),
  });
  protected readonly items = signal<SeoListItem[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly selectedItem = signal<SeoDetails | null>(null);
  protected readonly editorLoadingId = signal<number | null>(null);
  protected readonly editorError = signal('');
  protected readonly saving = signal(false);

  constructor() { this.loadSeo(); }

  protected targetLabel(): string { return this.targets.find((item) => item.value === this.filterForm.controls.target.value)?.label ?? 'SEO'; }

  private canReadTarget(target: SeoTarget): boolean {
    switch (target) {
      case 'Product': return this.auth.hasPermission(['products.view', 'seo.manage']);
      case 'Brand': return this.auth.hasPermission(['brands.manage', 'products.view', 'seo.manage']);
      case 'Category': return this.auth.hasPermission(['categories.manage', 'products.view', 'seo.manage']);
      case 'BlogPost': return this.auth.hasPermission(['blog.write', 'blog.publish', 'blog.delete', 'blog.manage_all', 'seo.manage']);
      case 'BlogCategory':
      case 'BlogTag': return this.auth.hasPermission(['blog.write', 'blog.publish', 'blog.delete', 'blog.manage_all', 'blog.categories.manage', 'seo.manage']);
      default: return false;
    }
  }

  protected canEditSeo(): boolean {
    const target = this.filterForm.controls.target.value;
    switch (target) {
      case 'Product': return this.auth.hasPermission(['seo.manage', 'products.edit']);
      case 'Brand': return this.auth.hasPermission(['seo.manage', 'brands.manage']);
      case 'Category': return this.auth.hasPermission(['seo.manage', 'categories.manage']);
      case 'BlogPost': return this.auth.hasPermission(['seo.manage', 'blog.write', 'blog.manage_all']);
      case 'BlogCategory':
      case 'BlogTag': return this.auth.hasPermission(['seo.manage', 'blog.categories.manage']);
      default: return false;
    }
  }
  protected applyFilters(): void { this.currentPage.set(1); this.loadSeo(); }
  protected clearFilters(): void { this.filterForm.reset({ target: this.targets[0]?.value ?? 'Product', search: '', onlyIncomplete: false }); this.currentPage.set(1); this.loadSeo(); }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.isLoading()) return; this.currentPage.set(page); this.loadSeo(); }

  protected loadSeo(): void {
    const requestId = ++this.requestNumber;
    const value = this.filterForm.getRawValue();
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getPaged(value.target, this.currentPage(), 20, value.search, value.onlyIncomplete).subscribe({
      next: (result) => { if (requestId !== this.requestNumber) return; this.items.set(result.items); this.totalCount.set(result.totalCount); this.totalPages.set(Math.max(1, result.totalPages)); this.isLoading.set(false); },
      error: (error: unknown) => { if (requestId !== this.requestNumber) return; this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت اطلاعات SEO انجام نشد.')); },
    });
  }

  protected editSeo(item: SeoListItem): void {
    if (this.editorLoadingId() !== null || this.saving()) return;
    const target = this.filterForm.controls.target.value;
    this.editorLoadingId.set(item.id);
    this.api.getById(target, item.id).subscribe({
      next: (details) => { this.editorLoadingId.set(null); this.selectedItem.set(details); this.form.reset({ metaTitle: details.metaTitle ?? '', metaDescription: details.metaDescription ?? '', canonicalUrl: details.canonicalUrl ?? '', noIndex: details.noIndex, coverAlt: details.coverAlt ?? '' }); this.editorError.set(''); },
      error: (error: unknown) => { this.editorLoadingId.set(null); this.pageError.set(this.errorMessage(error, 'دریافت جزئیات SEO انجام نشد.')); },
    });
  }

  protected saveCoverAlt(): void {
    const item = this.selectedItem();
    const altText = this.form.controls.coverAlt.value.trim();
    if (!item || item.target !== 4 || !item.rowVersion || this.saving()) return;
    this.saving.set(true);
    this.editorError.set('');
    this.api.updateBlogCoverAlt(item.id, { altText, rowVersion: item.rowVersion }).subscribe({
      next: () => this.api.getById('BlogPost', item.id).subscribe({
        next: (updated) => { this.saving.set(false); this.selectedItem.set(updated); this.form.controls.coverAlt.setValue(updated.coverAlt ?? ''); },
        error: (error: unknown) => { this.saving.set(false); this.editorError.set(this.errorMessage(error, 'Alt ذخیره شد، اما تازه‌سازی اطلاعات انجام نشد. پنجره را دوباره باز کنید.')); },
      }),
      error: (error: unknown) => { this.saving.set(false); this.editorError.set(this.errorMessage(error, 'ذخیره Alt تصویر شاخص انجام نشد.')); },
    });
  }

  protected saveSeo(): void {
    const item = this.selectedItem();
    if (!item || this.saving() || this.form.invalid) return;
    const value = this.form.getRawValue();
    const canonical = value.canonicalUrl.trim();
    const target = this.filterForm.controls.target.value;
    this.saving.set(true);
    this.editorError.set('');
    this.api.update(target, item.id, {
      metaTitle: value.metaTitle.trim() || null,
      metaDescription: value.metaDescription.trim() || null,
      canonicalUrl: canonical || null,
      noIndex: value.noIndex,
      rowVersion: item.rowVersion,
    }).subscribe({
      next: (updated) => { this.saving.set(false); this.selectedItem.set(null); this.loadSeo(); },
      error: (error: unknown) => { this.saving.set(false); this.editorError.set(this.errorMessage(error, 'ذخیره اطلاعات SEO انجام نشد.')); },
    });
  }

  protected closeEditor(): void { if (!this.saving()) this.selectedItem.set(null); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'مجوز مشاهده یا ویرایش SEO برای این نوع محتوا را ندارید.';
      if (error.status === 409) return error.error?.detail ?? 'اطلاعات SEO هم‌زمان تغییر کرده است؛ دوباره دریافت و تلاش کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
