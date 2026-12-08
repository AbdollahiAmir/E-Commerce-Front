import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { BrandOption, CategoryTreeItem, ProductDetails } from '../../core/products/product.models';
import { ProductApiService } from '../../core/products/product-api.service';
import { ProductLookupService } from '../../core/products/product-lookup.service';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';

@Component({
  selector: 'app-product-editor',
  imports: [ReactiveFormsModule, RouterLink, MediaCenterComponent],
  template: `
    <section class="mx-auto max-w-4xl">
      <div class="mb-6">
        <a routerLink="/admin/products" class="text-sm font-semibold text-indigo-600 hover:text-indigo-700">← بازگشت به محصولات</a>
        <p class="mt-5 text-sm font-semibold text-indigo-600">مدیریت فروشگاه</p>
        <h1 class="mt-2 text-2xl font-bold text-slate-900">{{ productId ? 'ویرایش محصول' : 'افزودن محصول' }}</h1>
        <p class="mt-2 text-sm leading-7 text-slate-500">{{ form.controls.type.value === 'Downloadable' ? 'اطلاعات محصول دانلودی و محدودیت‌های دریافت فایل را مشخص کنید.' : form.controls.type.value === 'Simple' ? 'اطلاعات محصول ساده، قیمت و موجودی اولیه را وارد کنید.' : 'اطلاعات محصول متغیر را وارد کنید؛ قیمت و موجودی هر تنوع جداگانه مدیریت می‌شود.' }}</p>
      </div>

      @if (isLoading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت اطلاعات فرم...</div>
      } @else {
        @if (errorMessage()) {
          <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ errorMessage() }}</div>
        }
        <form [formGroup]="form" (ngSubmit)="save()" class="space-y-5">
          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 class="font-bold text-slate-900">اطلاعات عمومی</h2>
            <div class="mt-5 grid gap-5 sm:grid-cols-2">
              @if (!productId) { <label class="block sm:col-span-2"><span class="mb-2 block text-sm font-semibold text-slate-700">نوع محصول</span><select formControlName="type" class="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="Variable">متغیر (دارای چند تنوع)</option><option value="Simple">ساده (یک قیمت و موجودی)</option><option value="Downloadable">دانلودی (فایل یا لینک)</option></select><span class="mt-1 block text-xs text-slate-400">نوع محصول پس از ایجاد قابل تغییر نیست.</span></label> }
              <label class="block sm:col-span-2">
                <span class="mb-2 block text-sm font-semibold text-slate-700">نام محصول <span class="text-rose-500">*</span></span>
                <input formControlName="name" maxlength="200" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" placeholder="مثلاً گوشی موبایل">
                @if (form.controls.name.touched && form.controls.name.invalid) {
                  <span class="mt-1 block text-xs text-rose-600">نام محصول الزامی است و حداکثر ۲۰۰ کاراکتر دارد.</span>
                }
              </label>
              <label class="block sm:col-span-2">
                <span class="mb-2 block text-sm font-semibold text-slate-700">نشانی محصول (Slug)</span>
                <input formControlName="slug" maxlength="250" dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-left text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" placeholder="product-url">
                <span class="mt-1 block text-xs text-slate-400">در صورت خالی‌بودن، نشانی از نام محصول ساخته می‌شود.</span>
              </label>
              <label class="block sm:col-span-2">
                <span class="mb-2 block text-sm font-semibold text-slate-700">توضیحات</span>
                <textarea formControlName="description" maxlength="2000" rows="5" class="w-full rounded-xl border border-slate-200 p-4 text-sm leading-7 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" placeholder="توضیح کوتاهی درباره محصول..."></textarea>
              </label>
              @if (!productId && form.controls.type.value !== 'Variable') { <label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">SKU <span class="text-rose-500">*</span></span><input formControlName="sku" maxlength="100" dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label><label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">قیمت فروش <span class="text-rose-500">*</span></span><input formControlName="price" type="number" min="0" step="0.01" dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label><label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">قیمت تمام‌شده</span><input formControlName="costPrice" type="number" min="0" step="0.01" dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label>@if (form.controls.type.value === 'Simple') { <label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">موجودی اولیه</span><input formControlName="stockQuantity" type="number" min="0" dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label> } }
              @if ((!productId && form.controls.type.value === 'Downloadable') || (productId && product?.type === 'Downloadable')) { <div class="sm:col-span-2 grid gap-4 sm:grid-cols-2 rounded-xl border border-violet-100 bg-violet-50 p-4"><label class="block text-sm font-semibold text-slate-700">حداکثر دفعات دانلود<input formControlName="downloadLimit" type="number" min="0" max="1000" placeholder="خالی = بدون محدودیت" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 font-normal" dir="ltr"></label><label class="block text-sm font-semibold text-slate-700">اعتبار دانلود (روز)<input formControlName="downloadExpiryDays" type="number" min="0" max="3650" placeholder="خالی = بدون انقضا" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 font-normal" dir="ltr"></label><p class="sm:col-span-2 text-xs leading-6 text-violet-800">مقدار صفر یا خالی به معنی بدون محدودیت است. پس از ایجاد محصول، فایل یا لینک دانلود را در صفحه جزئیات ثبت کنید.</p></div> }
              @if (form.controls.type.value !== 'Downloadable') {
              <label class="block sm:col-span-2">
                <span class="mb-2 block text-sm font-semibold text-slate-700">برند</span>
                <select formControlName="brandId" class="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10">
                  <option value="">بدون برند</option>
                  @for (brand of brands(); track brand.id) {
                    <option [value]="brand.id" [disabled]="!brand.isActive">{{ brand.name }}{{ brand.isActive ? '' : ' (غیرفعال)' }}</option>
                  }
                </select>
              </label>
              }
            </div>
          </section>

          <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h2 class="font-bold text-slate-900">دسته‌بندی‌ها</h2>
                <p class="mt-1 text-xs leading-6 text-slate-500">حداقل یک و حداکثر ده دسته‌بندی انتخاب کنید.</p>
              </div>
              <span class="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{{ selectedCategoryIds().length }} از ۱۰</span>
            </div>
            @if (categories().length) {
              <div class="mt-5 grid gap-2 sm:grid-cols-2">
                @for (category of categories(); track category.id) {
                  <label class="flex items-center gap-3 rounded-xl border border-slate-100 p-3 text-sm text-slate-700 hover:bg-slate-50">
                    <input type="checkbox" [checked]="selectedCategoryIds().includes(category.id)" [disabled]="!category.isActive && !selectedCategoryIds().includes(category.id)" (change)="toggleCategory(category.id, $any($event.target).checked)" class="size-4 accent-indigo-600">
                    <span>{{ category.name }}</span>
                    @if (!category.isActive) { <span class="ms-auto text-[11px] text-slate-400">غیرفعال</span> }
                  </label>
                }
              </div>
            } @else {
              <p class="mt-4 rounded-xl bg-amber-50 p-4 text-sm leading-7 text-amber-800">دسته‌بندی فعالی برای انتخاب در دسترس نیست یا مجوز دریافت دسته‌بندی‌ها را ندارید.</p>
            }
            @if (categoryError()) {
              <p class="mt-3 text-xs text-rose-600">{{ categoryError() }}</p>
            }
          </section>

          @if (!productId && form.controls.type.value === 'Variable') {
            <div class="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-7 text-sky-800">برای فعال‌سازی محصول متغیر، ابتدا حداقل یک تنوع فعال به آن اضافه کنید.</div>
          }

          @if (!productId) {
            <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <h2 class="font-bold text-slate-900">تصاویر محصول</h2>
              <p class="mt-1 text-xs leading-6 text-slate-500">تصاویر را همین حالا انتخاب کنید؛ پس از ایجاد محصول به گالری آن اضافه می‌شوند.</p>
              <app-media-center class="mt-4 block" label="انتخاب تصاویر محصول" [multiple]="true" [selectedIds]="selectedImageIds()" (selectedIdsChange)="selectedImageIds.set($event.slice(0, 10))" />
              <p class="mt-2 text-xs text-slate-400">حداکثر ۱۰ تصویر قابل انتخاب است. اولین تصویر به‌عنوان تصویر اصلی ثبت می‌شود.</p>
            </section>
          }



          <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <a routerLink="/admin/products" class="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-600 hover:bg-slate-50">انصراف</a>
            <button type="submit" [disabled]="isSaving()" class="inline-flex h-12 items-center justify-center rounded-xl bg-indigo-600 px-8 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
              {{ isSaving() ? 'در حال ذخیره...' : (productId ? 'ذخیره تغییرات' : 'ایجاد محصول') }}
            </button>
          </div>
        </form>
      }
    </section>
  `,
})
export class ProductEditorPage {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ProductApiService);
  private readonly lookups = inject(ProductLookupService);

  readonly productId = Number(this.route.snapshot.paramMap.get('id')) || null;
  protected readonly isLoading = signal(true);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly categoryError = signal('');
  protected readonly brands = signal<BrandOption[]>([]);
  protected readonly categories = signal<CategoryTreeItem[]>([]);
  protected readonly selectedCategoryIds = signal<number[]>([]);
  protected readonly selectedImageIds = signal<string[]>([]);
  protected product: ProductDetails | null = null;

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    slug: ['', [Validators.maxLength(250)]],
    description: ['', [Validators.maxLength(2000)]],
    brandId: [''],
    type: ['Variable' as 'Variable' | 'Simple' | 'Downloadable'],
    sku: [''],
    price: [0],
    costPrice: [null as number | null],
    stockQuantity: [0],
    downloadLimit: [null as number | null],
    downloadExpiryDays: [null as number | null],
  });

  constructor() {
    forkJoin({
      brands: this.lookups.getBrands(),
      categories: this.lookups.getCategoryTree(),
      product: this.productId ? this.api.getById(this.productId) : of(null),
    }).subscribe({
      next: ({ brands, categories, product }) => {
        this.brands.set(brands.items.filter((brand) => brand.isActive || product?.brandId === brand.id));
        this.categories.set(this.flattenCategories(categories));
        this.product = product;
        if (product) {
          this.form.patchValue({
            name: product.name,
            slug: product.slug,
            description: product.description ?? '',
            brandId: product.brandId?.toString() ?? '',
            type: product.type,
            downloadLimit: product.downloadLimit,
            downloadExpiryDays: product.downloadExpiryDays,
          });
          this.selectedCategoryIds.set(product.categories.map((category) => category.id));
        }
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.readError(error, 'اطلاعات محصول یا گزینه‌های انتخابی دریافت نشدند.'));
      },
    });
  }

  protected toggleCategory(id: number, checked: boolean): void {
    const selected = this.selectedCategoryIds();
    if (checked && selected.length >= 10) {
      this.categoryError.set('هر محصول حداکثر می‌تواند در ۱۰ دسته‌بندی قرار بگیرد.');
      return;
    }
    this.categoryError.set('');
    this.selectedCategoryIds.set(checked ? [...selected, id] : selected.filter((value) => value !== id));
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    if (!this.productId && this.form.controls.type.value !== 'Variable' && (!this.form.controls.sku.value.trim() || this.form.controls.price.value < 0)) { this.errorMessage.set('برای محصول ساده یا دانلودی، SKU و قیمت معتبر الزامی است.'); return; }
    if (this.selectedCategoryIds().length < 1 || this.selectedCategoryIds().length > 10) {
      this.categoryError.set('لطفاً بین ۱ تا ۱۰ دسته‌بندی انتخاب کنید.');
      return;
    }

    const value = this.form.getRawValue();
    const brandId = value.brandId ? Number(value.brandId) : null;
    const common = {
      name: value.name.trim(),
      description: value.description.trim(),
      categoryIds: this.selectedCategoryIds(),
    };
    this.isSaving.set(true);
    this.errorMessage.set('');

    const request = this.productId && this.product
      ? this.api.edit(this.productId, {
          ...common,
          ...(value.slug.trim() ? { slug: value.slug.trim() } : {}),
          ...(this.product.type !== 'Downloadable' && brandId ? { brandId } : {}),
          ...((this.product.type === 'Downloadable' || !brandId) && this.product.brandId ? { removeBrand: true } : {}),
          ...(this.product.type === 'Downloadable' ? { downloadLimit: Number(value.downloadLimit ?? 0), downloadExpiryDays: Number(value.downloadExpiryDays ?? 0) } : {}),
          rowVersion: this.product.rowVersion,
        })
      : this.api.create({
          ...common,
          slug: value.slug.trim() || null,
          ...(value.type !== 'Downloadable' && brandId ? { brandId } : {}),
          type: value.type,
          ...(value.type !== 'Variable' ? { sku: value.sku.trim(), price: Number(value.price), costPrice: value.costPrice === null ? null : Number(value.costPrice), stockQuantity: value.type === 'Downloadable' ? 0 : Number(value.stockQuantity) } : {}),
          ...(value.type === 'Downloadable' ? { downloadLimit: value.downloadLimit ? Number(value.downloadLimit) : null, downloadExpiryDays: value.downloadExpiryDays ? Number(value.downloadExpiryDays) : null } : {}),
          isActive: false,
        });

    request.subscribe({
      next: (saved) => {
        const imageIds = this.productId ? [] : this.selectedImageIds();
        if (!imageIds.length) {
          this.isSaving.set(false);
          void this.router.navigateByUrl(`/admin/products/${saved.id}`);
          return;
        }
        this.attachProductImages(saved.id, imageIds, 0);
      },
      error: (error: unknown) => {
        this.isSaving.set(false);
        this.errorMessage.set(this.readError(error, 'ذخیره اطلاعات محصول انجام نشد.'));
      },
    });
  }

  private attachProductImages(productId: number, ids: string[], index: number): void {
    if (index >= ids.length) {
      this.isSaving.set(false);
      void this.router.navigateByUrl(`/admin/products/${productId}`);
      return;
    }
    this.api.addImage(productId, { mediaId: ids[index], displayOrder: index, isMain: index === 0 }).subscribe({
      next: () => this.attachProductImages(productId, ids, index + 1),
      error: (error: unknown) => {
        this.isSaving.set(false);
        this.errorMessage.set(this.readError(error, 'محصول ایجاد شد، اما اتصال یکی از تصاویر انجام نشد. می‌توانید تصویر را از صفحه جزئیات محصول اضافه کنید.'));
        void this.router.navigateByUrl(`/admin/products/${productId}`);
      },
    });
  }

  private flattenCategories(tree: CategoryTreeItem[]): CategoryTreeItem[] {
    const result: CategoryTreeItem[] = [];
    const visit = (items: CategoryTreeItem[]) => {
      for (const item of items) {
        result.push(item);
        visit(item.children ?? []);
      }
    };
    visit(tree);
    return result;
  }

  private readError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'برای این عملیات یا دریافت گزینه‌ها مجوز کافی ندارید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
