import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductApiService } from '../../core/products/product-api.service';
import { PagedResult, ProductListItem } from '../../core/products/product.models';
import { CategoryTreeItem } from '../../core/products/catalog.models';
import { CatalogApiService } from '../../core/products/catalog-api.service';
import { ProductLookupService } from '../../core/products/product-lookup.service';
import { VariantApiService } from '../../core/products/variant-api.service';
import { VariantListItem } from '../../core/products/variant.models';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';

@Component({
  selector: 'app-products-page',
  imports: [ReactiveFormsModule, RouterLink, HasPermissionDirective],
  template: `
    <section>
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p class="text-sm font-semibold text-indigo-600">مدیریت فروشگاه</p>
          <h1 class="mt-2 text-2xl font-bold text-slate-900">محصولات</h1>
          <p class="mt-2 text-sm leading-7 text-slate-500">دسته‌بندی موردنظر را انتخاب کنید یا همه محصولات فروشگاه را ببینید.</p>
          <a *appHasPermission="'products.create'" routerLink="/admin/products/new" class="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white transition hover:bg-indigo-700">افزودن محصول</a>
        </div>
        <button type="button" class="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 sm:self-auto" (click)="refresh()" [disabled]="isLoading() || isCategoriesLoading()">
          <span aria-hidden="true">↻</span> تازه‌سازی
        </button>
      </div>

      <section class="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="دسته‌بندی محصولات">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-bold text-slate-900">{{ categoryPath().length ? 'زیر‌دسته‌ها' : 'دسته‌بندی‌های اصلی' }}</h2>
            <p class="mt-1 text-xs leading-6 text-slate-500">{{ categoryPath().length ? 'برای ورود به زیر‌دسته، آن را انتخاب کنید.' : 'برای محدود کردن فهرست، یکی از دسته‌بندی‌ها را انتخاب کنید.' }}</p>
          </div>
          @if (categoryPath().length) {
            <button type="button" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50" (click)="goToParentCategory()">بازگشت</button>
          }
        </div>

        @if (categoryError()) {
          <div class="mt-4 rounded-xl bg-rose-50 p-4 text-sm leading-7 text-rose-700" role="alert">
            {{ categoryError() }}
            <button type="button" class="ms-2 font-bold underline" (click)="loadCategories()">تلاش دوباره</button>
          </div>
        } @else if (isCategoriesLoading()) {
          <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" aria-label="در حال دریافت دسته‌بندی‌ها">
            @for (item of loadingRows; track item) {
              <div class="h-24 animate-pulse rounded-xl bg-slate-100"></div>
            }
          </div>
        } @else {
          @if (categoryPath().length) {
            <nav class="mt-4 flex flex-wrap items-center gap-2 text-xs" aria-label="مسیر دسته‌بندی">
              <button type="button" class="font-semibold text-indigo-700 hover:underline" (click)="goToRoot()">همه دسته‌ها</button>
              @for (item of categoryPath(); track item.id; let i = $index) {
                <span class="text-slate-300">/</span>
                @if (i === categoryPath().length - 1) {
                  <span class="font-semibold text-slate-700">{{ item.name }}</span>
                } @else {
                  <button type="button" class="text-indigo-700 hover:underline" (click)="goToPath(i)">{{ item.name }}</button>
                }
              }
            </nav>
          }
          @if (visibleCategories().length) {
            <div #categoryCarousel class="mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3" aria-label="کاروسل دسته‌بندی‌ها">
              @for (category of visibleCategories(); track category.id) {
                <button type="button" (click)="selectCategory(category)" class="group w-36 shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200 bg-white text-start transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md sm:w-44">
                  <div class="aspect-[4/3] overflow-hidden bg-slate-100">
                    @if (category.imageMediaId) { <img [src]="catalogApi.imageUrl(category.imageMediaId)" [alt]="category.name" loading="lazy" decoding="async" class="h-full w-full object-cover transition duration-300 group-hover:scale-105"> }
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
          } @else if (categoryPath().length) {
            <p class="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">این دسته‌بندی زیر‌دسته‌ای ندارد؛ محصولات آن در فهرست پایین نمایش داده می‌شوند.</p>
          } @else {
            <p class="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">دسته‌بندی فعالی برای نمایش وجود ندارد. فهرست همه محصولات در ادامه قابل مشاهده است.</p>
          }
        }
      </section>

      <section class="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="فیلتر محصولات">
        <form class="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_220px_auto]" (ngSubmit)="applyFilters()">
          <label class="block">
            <span class="mb-2 block text-xs font-semibold text-slate-500">جست‌وجوی محصول</span>
            <input type="search" [formControl]="searchControl" placeholder="نام یا نشانی محصول..." class="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10" />
          </label>
          <label class="block">
            <span class="mb-2 block text-xs font-semibold text-slate-500">وضعیت انتشار</span>
            <select [formControl]="statusControl" class="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10">
              <option value="all">همه محصولات</option>
              <option value="active">فعال</option>
              <option value="inactive">غیرفعال</option>
            </select>
          </label>
          <div class="flex items-end">
            <button type="submit" class="h-11 w-full rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white transition hover:bg-indigo-700 md:w-auto">اعمال فیلتر</button>
          </div>
        </form>
        @if (categoryPath().length) {
          <div class="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span class="text-xs text-slate-500">فیلتر دسته‌بندی:</span>
            <span class="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">{{ categoryPath()[categoryPath().length - 1].name }}</span>
            <button type="button" class="text-xs font-semibold text-slate-500 underline hover:text-slate-800" (click)="goToRoot()">حذف فیلتر دسته‌بندی</button>
          </div>
        }
      </section>

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="font-bold text-slate-900">فهرست محصولات</h2>
            @if (categoryPath().length) { <p class="mt-1 text-xs text-slate-500">محصولات دسته «{{ categoryPath()[categoryPath().length - 1].name }}»</p> }
          </div>
          <p class="text-xs text-slate-500">
            @if (result(); as data) { {{ data.totalCount.toLocaleString('fa-IR') }} محصول } @else { در حال دریافت اطلاعات... }
          </p>
        </div>

        @if (isLoading()) {
          <div class="space-y-4 p-5" aria-label="در حال بارگذاری محصولات" aria-live="polite">
            @for (row of loadingRows; track row) {
              <div class="flex animate-pulse items-center gap-4"><div class="size-10 rounded-xl bg-slate-100"></div><div class="flex-1"><div class="h-3 w-1/3 rounded bg-slate-100"></div><div class="mt-2 h-2.5 w-1/5 rounded bg-slate-100"></div></div><div class="h-7 w-16 rounded-full bg-slate-100"></div></div>
            }
          </div>
        } @else if (errorMessage()) {
          <div class="px-5 py-14 text-center" role="alert">
            <div class="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-xl text-rose-600">!</div>
            <h3 class="mt-4 font-bold text-slate-900">دریافت محصولات انجام نشد</h3>
            <p class="mx-auto mt-2 max-w-lg text-sm leading-7 text-slate-500">{{ errorMessage() }}</p>
            <button type="button" class="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700" (click)="loadProducts()">تلاش دوباره</button>
          </div>
        } @else if (result()?.items?.length) {
          <div class="hidden overflow-x-auto md:block">
            <table class="w-full min-w-[760px] text-right">
              <thead class="bg-slate-50 text-xs font-semibold text-slate-500"><tr><th class="px-5 py-4">محصول</th><th class="px-4 py-4">برند</th><th class="px-4 py-4">نوع محصول</th><th class="px-4 py-4">وضعیت</th><th class="px-5 py-4">تاریخ ایجاد</th><th class="px-5 py-4">عملیات</th></tr></thead>
              <tbody class="divide-y divide-slate-100">
                @for (product of result()?.items ?? []; track product.id) {
                  <tr class="transition hover:bg-slate-50/70">
                    <td class="px-5 py-4"><a *appHasPermission="'products.view'" [routerLink]="['/admin/products', product.id]" class="text-sm font-semibold text-indigo-700 hover:text-indigo-800">{{ product.name }}</a><p class="mt-1 text-xs text-slate-400" dir="ltr">{{ product.slug }}</p><p class="mt-1 text-[11px] text-slate-400">شناسه: {{ product.id.toLocaleString('fa-IR') }}</p></td>
                    <td class="px-4 py-4 text-sm text-slate-600">{{ product.brandName || 'بدون برند' }}</td>
                    <td class="px-4 py-4">@if (product.type === 'Variable') { <button *appHasPermission="'products.view'" type="button" (click)="toggleVariants(product.id)" class="text-sm font-semibold text-indigo-700 hover:underline">{{ product.variantCount.toLocaleString('fa-IR') }} تنوع {{ expandedProductId() === product.id ? '−' : '+' }}</button> } @else { <span class="text-sm text-slate-600">{{ product.type === 'Simple' ? 'ساده · یک نسخه' : 'دانلودی · یک نسخه' }}</span> }</td>
                    <td class="px-4 py-4"><button *appHasPermission="'products.activate'" type="button" (click)="toggleActive(product)" [disabled]="busyProductId() === product.id" [class]="product.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" class="inline-flex rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50">{{ busyProductId() === product.id ? '...' : (product.isActive ? 'فعال' : 'غیرفعال') }}</button></td>
                    <td class="px-5 py-4 text-sm text-slate-500">{{ formatDate(product.createdAt) }}</td>
                    <td class="px-5 py-4"><div class="flex gap-2"><a *appHasPermission="'products.edit'" [routerLink]="['/admin/products', product.id, 'edit']" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold">ویرایش</a><button *appHasPermission="'products.delete'" type="button" (click)="deleteProduct(product)" [disabled]="deletingProductId() === product.id" class="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 disabled:opacity-50">{{ deleteConfirmId() === product.id ? 'تأیید حذف' : 'حذف' }}</button></div></td>
                  </tr>
                  @if (product.type === 'Variable' && expandedProductId() === product.id) {
                    <tr class="bg-slate-50/70"><td colspan="6" class="px-6 py-4">
                      @if (loadingVariantsId() === product.id) { <p class="text-xs text-slate-500">در حال دریافت تنوع‌ها...</p> }
                      @else if ((variantRows()[product.id] ?? []).length) {
                        <div class="space-y-2">@for (variant of variantRows()[product.id] ?? []; track variant.id) {
                          <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs"><div><strong dir="ltr">{{ variant.sku }}</strong><span class="ms-3 text-slate-500">{{ variant.price.toLocaleString('fa-IR') }} تومان</span><span class="ms-3 text-slate-500">موجودی {{ variant.stockQuantity.toLocaleString('fa-IR') }}</span></div><button *appHasPermission="'products.activate'" type="button" (click)="toggleListVariantActive(variant)" [disabled]="busyVariantId() === variant.id" class="font-semibold disabled:opacity-50" [class]="variant.isActive ? 'text-emerald-700' : 'text-slate-500'">{{ busyVariantId() === variant.id ? '...' : (variant.isActive ? 'فعال' : 'غیرفعال') }}</button><a *appHasPermission="'products.view'" [routerLink]="['/admin/products', product.id, 'variants']" class="font-semibold text-indigo-700">مدیریت تنوع‌ها</a></div>
                        }</div>
                      } @else { <p class="text-xs text-slate-500">برای این محصول هنوز تنوعی ثبت نشده است.</p> }
                    </td></tr>
                  }
                }
              </tbody>
            </table>
          </div>

          <div class="space-y-3 p-4 md:hidden">
            @for (product of result()?.items ?? []; track product.id) {
              <article class="rounded-xl border border-slate-100 p-4">
                <div class="flex items-start justify-between gap-3"><div class="min-w-0"><h3 class="font-semibold text-slate-800"><a *appHasPermission="'products.view'" [routerLink]="['/admin/products', product.id]" class="hover:text-indigo-700">{{ product.name }}</a></h3><p class="mt-1 truncate text-xs text-slate-400" dir="ltr">{{ product.slug }}</p></div><button *appHasPermission="'products.activate'" type="button" (click)="toggleActive(product)" [disabled]="busyProductId() === product.id" [class]="product.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="shrink-0 rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50">{{ busyProductId() === product.id ? '...' : (product.isActive ? 'فعال' : 'غیرفعال') }}</button></div>
                <div class="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs"><div><p class="text-slate-400">برند</p><p class="mt-1 font-medium text-slate-700">{{ product.brandName || 'بدون برند' }}</p></div><div><p class="text-slate-400">نوع محصول</p>@if (product.type === 'Variable') { <button *appHasPermission="'products.view'" type="button" (click)="toggleVariants(product.id)" class="mt-1 font-semibold text-indigo-700">{{ product.variantCount.toLocaleString('fa-IR') }} تنوع {{ expandedProductId() === product.id ? '−' : '+' }}</button> } @else { <p class="mt-1 font-medium text-slate-700">{{ product.type === 'Simple' ? 'ساده · یک نسخه' : 'دانلودی · یک نسخه' }}</p> }</div><div class="col-span-2"><p class="text-slate-400">تاریخ ایجاد</p><p class="mt-1 font-medium text-slate-700">{{ formatDate(product.createdAt) }}</p></div></div>
                @if (expandedProductId() === product.id) {
                  <div class="mt-3 space-y-2 border-t border-slate-100 pt-3">
                    @if (loadingVariantsId() === product.id) { <p class="text-xs text-slate-500">در حال دریافت تنوع‌ها...</p> }
                    @else { @for (variant of variantRows()[product.id] ?? []; track variant.id) { <div class="rounded-lg bg-slate-50 p-3 text-xs"><div class="flex justify-between gap-2"><strong dir="ltr">{{ variant.sku }}</strong><button *appHasPermission="'products.activate'" type="button" (click)="toggleListVariantActive(variant)" [disabled]="busyVariantId() === variant.id" class="font-semibold disabled:opacity-50">{{ busyVariantId() === variant.id ? '...' : (variant.isActive ? 'فعال' : 'غیرفعال') }}</button></div><p class="mt-2 text-slate-500">{{ variant.price.toLocaleString('fa-IR') }} تومان · موجودی {{ variant.stockQuantity.toLocaleString('fa-IR') }}</p></div> } }
                    <a *appHasPermission="'products.view'" [routerLink]="['/admin/products', product.id, 'variants']" class="inline-flex pt-1 text-xs font-semibold text-indigo-700">مدیریت تنوع‌ها ←</a>
                  </div>
                }
                <div class="mt-3 flex gap-2 border-t border-slate-100 pt-3"><a *appHasPermission="'products.edit'" [routerLink]="['/admin/products', product.id, 'edit']" class="rounded-lg border border-slate-200 px-3 py-2 text-xs">ویرایش</a><button *appHasPermission="'products.delete'" type="button" (click)="deleteProduct(product)" [disabled]="deletingProductId() === product.id" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600 disabled:opacity-50">{{ deleteConfirmId() === product.id ? 'تأیید حذف' : 'حذف' }}</button></div>
              </article>
            }
          </div>

          <div class="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
            <p class="text-xs text-slate-500">صفحه {{ currentPage().toLocaleString('fa-IR') }} از {{ totalPages().toLocaleString('fa-IR') }}</p>
            <div class="flex items-center gap-2"><button type="button" class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" [disabled]="currentPage() <= 1" (click)="changePage(currentPage() - 1)">قبلی</button><button type="button" class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" [disabled]="currentPage() >= totalPages()" (click)="changePage(currentPage() + 1)">بعدی</button></div>
          </div>
        } @else {
          <div class="px-5 py-16 text-center">
            <div class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-500">▣</div>
            <h3 class="mt-4 font-bold text-slate-900">محصولی پیدا نشد</h3>
            <p class="mt-2 text-sm text-slate-500">{{ categoryPath().length ? 'در این دسته‌بندی محصولی با فیلترهای فعلی پیدا نشد.' : 'عبارت جست‌وجو یا فیلتر وضعیت را تغییر دهید.' }}</p>
            <div class="mt-4 flex flex-wrap justify-center gap-3"><button type="button" class="text-sm font-semibold text-indigo-600 hover:text-indigo-700" (click)="clearFilters()">پاک‌کردن فیلترها</button>@if (categoryPath().length) { <button type="button" class="text-sm font-semibold text-slate-600 hover:text-slate-900" (click)="goToRoot()">نمایش همه محصولات</button> }</div>
          </div>
        }
      </section>
    </section>
  `,
})
export class ProductsPage {
  private readonly productApi = inject(ProductApiService);
  private readonly productLookup = inject(ProductLookupService);
  protected readonly catalogApi = inject(CatalogApiService);
  private readonly variantApi = inject(VariantApiService);
  private requestNumber = 0;

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly statusControl = new FormControl('all', { nonNullable: true });
  protected readonly result = signal<PagedResult<ProductListItem> | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly currentPage = signal(1);
  protected readonly loadingRows = [1, 2, 3, 4, 5];
  protected readonly expandedProductId = signal<number | null>(null);
  protected readonly variantRows = signal<Record<number, VariantListItem[]>>({});
  protected readonly loadingVariantsId = signal<number | null>(null);
  protected readonly busyVariantId = signal<number | null>(null);
  protected readonly busyProductId = signal<number | null>(null);
  protected readonly deletingProductId = signal<number | null>(null);
  protected readonly deleteConfirmId = signal<number | null>(null);
  protected readonly rootCategories = signal<CategoryTreeItem[]>([]);
  protected readonly categoryPath = signal<CategoryTreeItem[]>([]);
  protected readonly isCategoriesLoading = signal(true);
  protected readonly categoryError = signal('');

  protected scrollCategories(element: HTMLElement, direction: number): void {
    element.scrollBy({ left: direction * Math.max(element.clientWidth * 0.75, 220), behavior: 'smooth' });
  }

  protected visibleCategories(): CategoryTreeItem[] {
    const path = this.categoryPath();
    return (path.length ? path[path.length - 1].children ?? [] : this.rootCategories()).filter((category) => category.isActive);
  }

  protected totalPages(): number {
    return Math.max(this.result()?.totalPages ?? 1, 1);
  }

  constructor() {
    this.loadCategories();
    this.loadProducts();
  }

  protected refresh(): void {
    this.categoryPath.set([]);
    this.currentPage.set(1);
    this.loadCategories();
    this.loadProducts();
  }

  protected loadCategories(): void {
    this.isCategoriesLoading.set(true);
    this.categoryError.set('');
    this.productLookup.getCategoryTree().subscribe({
      next: (categories) => {
        this.rootCategories.set(categories.filter((category) => category.isActive));
        this.categoryPath.set([]);
        this.isCategoriesLoading.set(false);
      },
      error: (error: unknown) => {
        this.isCategoriesLoading.set(false);
        this.categoryError.set(this.getErrorMessage(error));
      },
    });
  }

  protected selectCategory(category: CategoryTreeItem): void {
    if (!category.isActive) return;
    this.categoryPath.update((path) => [...path, category]);
    this.currentPage.set(1);
    this.expandedProductId.set(null);
    this.loadProducts();
  }

  protected goToRoot(): void {
    if (!this.categoryPath().length) return;
    this.categoryPath.set([]);
    this.currentPage.set(1);
    this.expandedProductId.set(null);
    this.loadProducts();
  }

  protected goToParentCategory(): void {
    if (!this.categoryPath().length) return;
    this.categoryPath.update((path) => path.slice(0, -1));
    this.currentPage.set(1);
    this.expandedProductId.set(null);
    this.loadProducts();
  }

  protected goToPath(index: number): void {
    this.categoryPath.update((path) => path.slice(0, index + 1));
    this.currentPage.set(1);
    this.expandedProductId.set(null);
    this.loadProducts();
  }

  protected applyFilters(): void {
    this.currentPage.set(1);
    this.loadProducts();
  }

  protected clearFilters(): void {
    this.searchControl.setValue('');
    this.statusControl.setValue('all');
    this.currentPage.set(1);
    this.loadProducts();
  }

  protected changePage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadProducts();
  }

  protected loadProducts(): void {
    const requestNumber = ++this.requestNumber;
    const status = this.statusControl.value;
    const selectedCategory = this.categoryPath().at(-1);
    const query = {
      page: this.currentPage(),
      pageSize: 20,
      search: this.searchControl.value.trim(),
      ...(selectedCategory ? { categoryId: selectedCategory.id } : {}),
      ...(status === 'active' ? { isActive: true } : {}),
      ...(status === 'inactive' ? { isActive: false } : {}),
    };

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.productApi.getPaged(query).subscribe({
      next: (result) => {
        if (requestNumber !== this.requestNumber) return;
        this.result.set(result);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        if (requestNumber !== this.requestNumber) return;
        this.isLoading.set(false);
        this.errorMessage.set(this.getErrorMessage(error));
      },
    });
  }

  protected toggleVariants(productId: number): void {
    if (this.expandedProductId() === productId) { this.expandedProductId.set(null); return; }
    this.expandedProductId.set(productId);
    if (this.variantRows()[productId]) return;
    this.loadingVariantsId.set(productId);
    this.variantApi.getForProduct(productId).subscribe({
      next: (result) => { this.variantRows.update((rows) => ({ ...rows, [productId]: result.items })); this.loadingVariantsId.set(null); },
      error: () => this.loadingVariantsId.set(null),
    });
  }

  protected toggleListVariantActive(variant: VariantListItem): void {
    if (this.busyVariantId() !== null) return;
    this.busyVariantId.set(variant.id);
    this.variantApi.getById(variant.id).subscribe({
      next: (detail) => this.variantApi.edit(variant.id, { isActive: !detail.isActive, rowVersion: detail.rowVersion }).subscribe({
        next: () => this.variantApi.getForProduct(variant.productId).subscribe({
          next: (result) => { this.variantRows.update((rows) => ({ ...rows, [variant.productId]: result.items })); this.busyVariantId.set(null); },
          error: () => this.busyVariantId.set(null),
        }),
        error: (error: unknown) => { this.busyVariantId.set(null); this.errorMessage.set(this.getErrorMessage(error)); },
      }),
      error: (error: unknown) => { this.busyVariantId.set(null); this.errorMessage.set(this.getErrorMessage(error)); },
    });
  }

  protected toggleActive(product: ProductListItem): void {
    if (this.busyProductId() !== null) return;
    this.busyProductId.set(product.id);
    this.productApi.getById(product.id).subscribe({
      next: (detail) => this.productApi.setActive(product.id, !detail.isActive, detail.rowVersion).subscribe({
        next: () => { this.busyProductId.set(null); this.loadProducts(); },
        error: (error: unknown) => { this.busyProductId.set(null); this.errorMessage.set(this.getErrorMessage(error)); },
      }),
      error: (error: unknown) => { this.busyProductId.set(null); this.errorMessage.set(this.getErrorMessage(error)); },
    });
  }

  protected deleteProduct(product: ProductListItem): void {
    if (this.deletingProductId() !== null) return;
    if (this.deleteConfirmId() !== product.id) { this.deleteConfirmId.set(product.id); return; }
    this.deletingProductId.set(product.id);
    this.productApi.delete(product.id).subscribe({
      next: () => { this.deletingProductId.set(null); this.deleteConfirmId.set(null); this.loadProducts(); },
      error: (error: unknown) => { this.deletingProductId.set(null); this.deleteConfirmId.set(null); this.errorMessage.set(this.getErrorMessage(error)); },
    });
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date);
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'شما به این بخش دسترسی ندارید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return 'هنگام دریافت اطلاعات خطایی رخ داد. دوباره تلاش کنید.';
  }
}
