import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { StoreApiService } from '../../../../../admin/src/app/core/store/store-api.service';
import { StoreBrand, StoreCategory, StoreProductListItem } from '../../../../../admin/src/app/core/store/store.models';

@Component({
  selector: 'app-store-products-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <style>
    .price-range-thumb { pointer-events: none; }
    .price-range-thumb::-webkit-slider-thumb { pointer-events: auto; appearance: none; width: 18px; height: 18px; border-radius: 9999px; border: 3px solid white; background: #4f46e5; box-shadow: 0 0 0 1px #4f46e5, 0 1px 4px rgb(15 23 42 / .25); cursor: grab; }
    .price-range-thumb::-moz-range-thumb { pointer-events: auto; width: 12px; height: 12px; border-radius: 9999px; border: 3px solid white; background: #4f46e5; box-shadow: 0 0 0 1px #4f46e5, 0 1px 4px rgb(15 23 42 / .25); cursor: grab; }
  </style>
    <section>
      <header class="mb-7">
        <p class="text-sm font-semibold text-indigo-600">فروشگاه</p>
        <h1 class="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">همه محصولات</h1>
        <p class="mt-2 text-sm leading-7 text-slate-500">محصول موردنظرتان را جست‌وجو و بررسی کنید.</p>
      </header>

      <section class="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="دسته‌بندی محصولات">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-bold text-slate-900">{{ categoryPath().length ? 'زیر‌دسته‌ها' : 'دسته‌بندی‌های محصولات' }}</h2>
            <p class="mt-1 text-xs leading-6 text-slate-500">برای دیدن زیر‌دسته‌ها یا محدود کردن محصولات، یک دسته را انتخاب کنید.</p>
          </div>
          @if (categoryPath().length) {
            <button type="button" (click)="goToParentCategory()" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">بازگشت</button>
          }
        </div>
        @if (categoryPath().length) {
          <nav class="mt-4 flex flex-wrap items-center gap-2 text-xs" aria-label="مسیر دسته‌بندی">
            <button type="button" (click)="goToRoot()" class="font-semibold text-indigo-700 hover:underline">همه دسته‌ها</button>
            @for (item of categoryPath(); track item.id; let i = $index) {
              <span class="text-slate-300">/</span>
              @if (i === categoryPath().length - 1) { <span class="font-semibold text-slate-700">{{ item.name }}</span> }
              @else { <button type="button" (click)="goToPath(i)" class="text-indigo-700 hover:underline">{{ item.name }}</button> }
            }
          </nav>
        }
        @if (visibleCategories().length) {
          <div #categoryCarousel class="mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3" aria-label="کاروسل دسته‌بندی‌ها">
            @for (category of visibleCategories(); track category.id) {
              <button type="button" (click)="selectCategory(category)" class="group w-36 shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200 bg-white text-start transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md sm:w-44">
                <div class="aspect-[4/3] overflow-hidden bg-slate-100">
                  @if (category.imageMediaId) { <img [src]="api.imageUrl(category.imageMediaId, true)" [alt]="category.imageAlt || category.name" loading="lazy" decoding="async" class="h-full w-full object-cover transition duration-300 group-hover:scale-105"> }
                  @else { <div class="flex h-full w-full items-center justify-center text-4xl text-slate-300" aria-hidden="true">▧</div> }
                </div>
                <div class="p-3">
                  <span class="block truncate text-sm font-bold text-slate-800 group-hover:text-indigo-700">{{ category.name }}</span>
                  <span class="mt-1 block text-xs text-slate-500">{{ category.children.length ? category.children.length.toLocaleString('fa-IR') + ' زیر‌دسته' : 'مشاهده محصولات' }}</span>
                </div>
              </button>
            }
          </div>
          @if (visibleCategories().length > 1) {
            <div class="mt-2 flex justify-end gap-2">
              <button type="button" (click)="scrollCategories(categoryCarousel, -1)" class="flex size-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="دسته‌های قبلی">‹</button>
              <button type="button" (click)="scrollCategories(categoryCarousel, 1)" class="flex size-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="دسته‌های بعدی">›</button>
            </div>
          }
        } @else {
          <p class="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">{{ categoryPath().length ? 'این دسته زیر‌دسته‌ای ندارد؛ محصولات آن در ادامه نمایش داده می‌شوند.' : 'دسته‌بندی فعالی برای نمایش وجود ندارد.' }}</p>
        }
      </section>

      <form [formGroup]="filters" (ngSubmit)="applyFilters()" class="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <label class="text-xs font-semibold text-slate-600 lg:col-span-2">جست‌وجو
          <input formControlName="search" placeholder="نام محصول..." class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal">
        </label>
        <label class="text-xs font-semibold text-slate-600">برند
          <select formControlName="brand" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal">
            <option value="">همه برندها</option>
            @for (brand of brands(); track brand.id) { <option [value]="brand.slug">{{ brand.name }}</option> }
          </select>
        </label>
        <div class="text-xs font-semibold text-slate-600 lg:col-span-2">
          <div class="flex items-center justify-between gap-2"><span>محدوده قیمت</span><span class="font-bold text-slate-800">{{ (filters.controls.minPrice.value ?? 0).toLocaleString('fa-IR') }} تا {{ (filters.controls.maxPrice.value ?? 100000000).toLocaleString('fa-IR') }} تومان</span></div>
          <div class="relative mt-3 h-10" dir="ltr">
            <div class="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-slate-200"></div>
            <input type="range" min="0" max="100000000" step="10000" formControlName="minPrice" [max]="filters.controls.maxPrice.value ?? 100000000" aria-label="حداقل قیمت" class="price-range-thumb absolute inset-x-0 top-1/2 z-20 h-8 w-full -translate-y-1/2 appearance-none bg-transparent">
            <input type="range" min="0" max="100000000" step="10000" formControlName="maxPrice" [min]="filters.controls.minPrice.value ?? 0" aria-label="حداکثر قیمت" class="price-range-thumb absolute inset-x-0 top-1/2 z-30 h-8 w-full -translate-y-1/2 appearance-none bg-transparent">
          </div>
          <div class="flex justify-between text-[10px] font-normal text-slate-400"><span>۰ تومان</span><span>100,000,000 تومان</span></div>
        </div>
        <label class="text-xs font-semibold text-slate-600">مرتب‌سازی
          <select formControlName="sort" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal">
            <option value="newest">جدیدترین</option><option value="oldest">قدیمی‌ترین</option><option value="price_asc">ارزان‌ترین</option><option value="price_desc">گران‌ترین</option><option value="name">نام محصول</option>
          </select>
        </label>
        <label class="flex items-center gap-2 self-end rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-600"><input type="checkbox" formControlName="inStock" class="size-4 accent-indigo-600"> فقط موجودها</label>
        @if (filterError()) { <p role="alert" class="text-xs text-rose-600 sm:col-span-2 lg:col-span-6">{{ filterError() }}</p> }
        <div class="flex gap-2 sm:col-span-2 lg:col-span-6">
          <button type="submit" [disabled]="loading()" class="h-10 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white disabled:opacity-50">اعمال فیلتر</button>
          <button type="button" (click)="clearFilters()" [disabled]="loading()" class="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold disabled:opacity-50">پاک‌کردن</button>
        </div>
      </form>

      @if (error()) { <div role="alert" class="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{{ error() }}</div> }
      @if (loading()) {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">@for (item of skeletons; track item) { <div class="h-72 animate-pulse rounded-2xl bg-slate-100"></div> }</div>
      } @else if (products().length) {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          @for (product of products(); track product.id) {
            <a [routerLink]="['/products', product.slug]" class="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-lg">
              @if (product.imageMediaId) { <img [src]="imageUrl(product.imageMediaId)" [alt]="product.imageAlt || product.name" loading="lazy" decoding="async" class="aspect-square w-full bg-slate-100 object-cover"> }
              @else { <div class="flex aspect-square items-center justify-center bg-slate-50 text-4xl text-slate-300">▧</div> }
              <div class="p-4">
                @if (product.brandName) { <p class="text-[11px] font-semibold text-indigo-600">{{ product.brandName }}</p> }
                <h2 class="mt-1 line-clamp-2 min-h-12 font-bold leading-6 text-slate-800 group-hover:text-indigo-700">{{ product.name }}</h2>
                <div class="mt-4 flex items-center justify-between gap-2"><p class="text-sm font-bold text-slate-900">{{ priceRange(product) }}</p><span [class]="product.inStock ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'" class="rounded-full px-2.5 py-1 text-[10px] font-semibold">{{ product.inStock ? 'موجود' : 'ناموجود' }}</span></div>
              </div>
            </a>
          }
        </div>
        <div class="mt-7 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3"><span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} محصول · صفحه {{ page() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(page()-1)" [disabled]="page() <= 1 || loading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">قبلی</button><button type="button" (click)="changePage(page()+1)" [disabled]="page() >= totalPages() || loading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">بعدی</button></div></div>
      } @else { <div class="rounded-2xl border border-slate-200 bg-white p-12 text-center"><h2 class="font-bold text-slate-800">محصولی پیدا نشد</h2><p class="mt-2 text-sm text-slate-500">فیلترها را تغییر دهید یا بعداً دوباره سر بزنید.</p></div> }
    </section>
  `,
})
export class StoreProductsPage {
  private readonly api = inject(StoreApiService);
  protected readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    category: new FormControl('', { nonNullable: true }),
    brand: new FormControl('', { nonNullable: true }),
    sort: new FormControl('newest', { nonNullable: true }),
    minPrice: new FormControl<number>(0, { nonNullable: true }),
    maxPrice: new FormControl<number>(100000000, { nonNullable: true }),
    inStock: new FormControl(false, { nonNullable: true }),
  });
  protected readonly products = signal<StoreProductListItem[]>([]);
  protected readonly categories = signal<StoreCategory[]>([]);
  protected readonly brands = signal<StoreBrand[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly filterError = signal('');
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly totalCount = signal(0);
  protected readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly categoryPath = signal<StoreCategory[]>([]);

  constructor() {
    this.api.getCategories().subscribe({ next: (items) => this.categories.set(items), error: () => undefined });
    this.api.getBrands().subscribe({ next: (items) => this.brands.set(items), error: () => undefined });
    this.load();
  }

  protected scrollCategories(element: HTMLElement, direction: number): void {
    element.scrollBy({ left: direction * Math.max(element.clientWidth * 0.75, 220), behavior: 'smooth' });
  }
  protected visibleCategories(): StoreCategory[] {
    const path = this.categoryPath();
    return path.length ? (path[path.length - 1].children ?? []) : this.categories();
  }
  protected selectCategory(category: StoreCategory): void {
    this.categoryPath.update(path => [...path, category]);
    this.filters.controls.category.setValue(category.slug);
    this.page.set(1);
    this.load();
  }
  protected goToRoot(): void {
    this.categoryPath.set([]);
    this.filters.controls.category.setValue('');
    this.page.set(1);
    this.load();
  }
  protected goToParentCategory(): void {
    this.categoryPath.update(path => path.slice(0, -1));
    this.filters.controls.category.setValue(this.categoryPath().at(-1)?.slug ?? '');
    this.page.set(1);
    this.load();
  }
  protected goToPath(index: number): void {
    this.categoryPath.update(path => path.slice(0, index + 1));
    this.filters.controls.category.setValue(this.categoryPath().at(-1)?.slug ?? '');
    this.page.set(1);
    this.load();
  }
  protected applyFilters(): void {
    const { minPrice, maxPrice } = this.filters.getRawValue();
    if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
      this.filterError.set('حداقل قیمت نمی‌تواند بیشتر از حداکثر قیمت باشد.');
      return;
    }
    if ((minPrice !== null && minPrice < 0) || (maxPrice !== null && maxPrice < 0)) {
      this.filterError.set('قیمت نمی‌تواند منفی باشد.');
      return;
    }
    this.filterError.set('');
    this.page.set(1);
    this.load();
  }
  protected clearFilters(): void {
    this.filters.reset({ search: '', category: '', brand: '', sort: 'newest', minPrice: 0, maxPrice: 100000000, inStock: false });
    this.filterError.set('');
    this.categoryPath.set([]);
    this.page.set(1);
    this.load();
  }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.loading()) return; this.page.set(page); this.load(); }

  private load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getProducts(this.page(), 24, this.filters.getRawValue()).subscribe({
      next: (result) => { this.products.set(result.items); this.totalCount.set(result.totalCount); this.totalPages.set(Math.max(1, result.totalPages)); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(error instanceof HttpErrorResponse ? error.error?.detail ?? 'دریافت محصولات انجام نشد.' : 'دریافت محصولات انجام نشد.'); },
    });
  }

  protected imageUrl(id: string): string { return this.api.imageUrl(id, true); }
  protected priceRange(product: StoreProductListItem): string {
    const min = product.minPrice.toLocaleString('fa-IR');
    const max = product.maxPrice.toLocaleString('fa-IR');
    return min === max ? `${min} تومان` : `از ${min} تا ${max} تومان`;
  }
}
