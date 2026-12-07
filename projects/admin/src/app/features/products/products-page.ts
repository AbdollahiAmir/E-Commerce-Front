import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductApiService } from '../../core/products/product-api.service';
import { PagedResult, ProductListItem } from '../../core/products/product.models';

@Component({
  selector: 'app-products-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section>
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p class="text-sm font-semibold text-indigo-600">مدیریت فروشگاه</p>
          <h1 class="mt-2 text-2xl font-bold text-slate-900">محصولات</h1>
          <p class="mt-2 text-sm leading-7 text-slate-500">فهرست محصولات ثبت‌شده در فروشگاه را جست‌وجو و بررسی کنید.</p>
          <a routerLink="/admin/products/new" class="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white transition hover:bg-indigo-700">افزودن محصول</a>
        </div>
        <button
          type="button"
          class="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 sm:self-auto"
          (click)="loadProducts()"
          [disabled]="isLoading()"
        >
          <span aria-hidden="true">↻</span>
          تازه‌سازی
        </button>
      </div>

      <section class="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="فیلتر محصولات">
        <form class="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_220px_auto]" (ngSubmit)="applyFilters()">
          <label class="block">
            <span class="mb-2 block text-xs font-semibold text-slate-500">جست‌وجوی محصول</span>
            <input
              type="search"
              [formControl]="searchControl"
              placeholder="نام یا نشانی محصول..."
              class="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
            />
          </label>

          <label class="block">
            <span class="mb-2 block text-xs font-semibold text-slate-500">وضعیت انتشار</span>
            <select
              [formControl]="statusControl"
              class="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
            >
              <option value="all">همه محصولات</option>
              <option value="active">فعال</option>
              <option value="inactive">غیرفعال</option>
            </select>
          </label>

          <div class="flex items-end">
            <button type="submit" class="h-11 w-full rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white transition hover:bg-indigo-700 md:w-auto">
              اعمال فیلتر
            </button>
          </div>
        </form>
      </section>

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <h2 class="font-bold text-slate-900">فهرست محصولات</h2>
          <p class="text-xs text-slate-500">
            @if (result(); as data) {
              {{ data.totalCount.toLocaleString('fa-IR') }} محصول
            } @else {
              در حال دریافت اطلاعات...
            }
          </p>
        </div>

        @if (isLoading()) {
          <div class="space-y-4 p-5" aria-label="در حال بارگذاری محصولات" aria-live="polite">
            @for (row of loadingRows; track row) {
              <div class="flex animate-pulse items-center gap-4">
                <div class="size-10 rounded-xl bg-slate-100"></div>
                <div class="flex-1">
                  <div class="h-3 w-1/3 rounded bg-slate-100"></div>
                  <div class="mt-2 h-2.5 w-1/5 rounded bg-slate-100"></div>
                </div>
                <div class="h-7 w-16 rounded-full bg-slate-100"></div>
              </div>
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
              <thead class="bg-slate-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th class="px-5 py-4">محصول</th>
                  <th class="px-4 py-4">برند</th>
                  <th class="px-4 py-4">تعداد نوع</th>
                  <th class="px-4 py-4">وضعیت</th>
                  <th class="px-5 py-4">تاریخ ایجاد</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (product of result()?.items ?? []; track product.id) {
                  <tr class="transition hover:bg-slate-50/70">
                    <td class="px-5 py-4">
                      <a [routerLink]="['/admin/products', product.id]" class="text-sm font-semibold text-indigo-700 hover:text-indigo-800">{{ product.name }}</a>
                      <p class="mt-1 text-xs text-slate-400" dir="ltr">{{ product.slug }}</p>
                      <p class="mt-1 text-[11px] text-slate-400">شناسه: {{ product.id.toLocaleString('fa-IR') }}</p>
                    </td>
                    <td class="px-4 py-4 text-sm text-slate-600">{{ product.brandName || 'بدون برند' }}</td>
                    <td class="px-4 py-4 text-sm text-slate-600">{{ product.variantCount.toLocaleString('fa-IR') }}</td>
                    <td class="px-4 py-4">
                      <span [class]="product.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="inline-flex rounded-full px-3 py-1 text-xs font-semibold">
                        {{ product.isActive ? 'فعال' : 'غیرفعال' }}
                      </span>
                    </td>
                    <td class="px-5 py-4 text-sm text-slate-500">{{ formatDate(product.createdAt) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="space-y-3 p-4 md:hidden">
            @for (product of result()?.items ?? []; track product.id) {
              <article class="rounded-xl border border-slate-100 p-4">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <h3 class="font-semibold text-slate-800"><a [routerLink]="['/admin/products', product.id]" class="hover:text-indigo-700">{{ product.name }}</a></h3>
                    <p class="mt-1 truncate text-xs text-slate-400" dir="ltr">{{ product.slug }}</p>
                  </div>
                  <span [class]="product.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="shrink-0 rounded-full px-3 py-1 text-xs font-semibold">
                    {{ product.isActive ? 'فعال' : 'غیرفعال' }}
                  </span>
                </div>
                <div class="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs">
                  <div>
                    <p class="text-slate-400">برند</p>
                    <p class="mt-1 font-medium text-slate-700">{{ product.brandName || 'بدون برند' }}</p>
                  </div>
                  <div>
                    <p class="text-slate-400">تعداد نوع</p>
                    <p class="mt-1 font-medium text-slate-700">{{ product.variantCount.toLocaleString('fa-IR') }}</p>
                  </div>
                  <div class="col-span-2">
                    <p class="text-slate-400">تاریخ ایجاد</p>
                    <p class="mt-1 font-medium text-slate-700">{{ formatDate(product.createdAt) }}</p>
                  </div>
                </div>
              </article>
            }
          </div>

          <div class="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
            <p class="text-xs text-slate-500">
              صفحه {{ currentPage().toLocaleString('fa-IR') }} از {{ totalPages().toLocaleString('fa-IR') }}
            </p>
            <div class="flex items-center gap-2">
              <button type="button" class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" [disabled]="currentPage() <= 1" (click)="changePage(currentPage() - 1)">قبلی</button>
              <button type="button" class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" [disabled]="currentPage() >= totalPages()" (click)="changePage(currentPage() + 1)">بعدی</button>
            </div>
          </div>
        } @else {
          <div class="px-5 py-16 text-center">
            <div class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-500">▣</div>
            <h3 class="mt-4 font-bold text-slate-900">محصولی پیدا نشد</h3>
            <p class="mt-2 text-sm text-slate-500">عبارت جست‌وجو یا فیلتر وضعیت را تغییر دهید.</p>
            <button type="button" class="mt-4 text-sm font-semibold text-indigo-600 hover:text-indigo-700" (click)="clearFilters()">پاک‌کردن فیلترها</button>
          </div>
        }
      </section>
    </section>
  `,
})
export class ProductsPage {
  private readonly productApi = inject(ProductApiService);
  private requestNumber = 0;

  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly statusControl = new FormControl('all', { nonNullable: true });
  protected readonly result = signal<PagedResult<ProductListItem> | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly currentPage = signal(1);
  protected readonly loadingRows = [1, 2, 3, 4, 5];

  protected totalPages(): number {
    return Math.max(this.result()?.totalPages ?? 1, 1);
  }

  constructor() {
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
    if (page < 1 || page > this.totalPages()) {
      return;
    }

    this.currentPage.set(page);
    this.loadProducts();
  }

  protected loadProducts(): void {
    const requestNumber = ++this.requestNumber;
    const status = this.statusControl.value;
    const query = {
      page: this.currentPage(),
      pageSize: 20,
      search: this.searchControl.value.trim(),
      ...(status === 'active' ? { isActive: true } : {}),
      ...(status === 'inactive' ? { isActive: false } : {}),
    };

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.productApi.getPaged(query).subscribe({
      next: (result) => {
        if (requestNumber !== this.requestNumber) {
          return;
        }

        this.result.set(result);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        if (requestNumber !== this.requestNumber) {
          return;
        }

        this.isLoading.set(false);
        this.errorMessage.set(this.getErrorMessage(error));
      },
    });
  }

  protected formatDate(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return '—';
    }

    return new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(date);
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) {
        return 'حساب کاربری شما مجوز مشاهده محصولات را ندارد. از مدیر سیستم بخواهید دسترسی products.view را برای نقش شما فعال کند.';
      }

      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;

      if (typeof message === 'string') {
        return message;
      }

      if (error.status === 0) {
        return 'ارتباط با API برقرار نشد. مطمئن شوید بک‌اند روی آدرس https://localhost:7269 در حال اجراست.';
      }
    }

    return 'هنگام دریافت فهرست محصولات خطایی رخ داد. دوباره تلاش کنید.';
  }
}
