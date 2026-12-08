import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProductApiService } from '../../core/products/product-api.service';
import { ProductDetails } from '../../core/products/product.models';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink],
  template: `
    <section class="mx-auto max-w-5xl">
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <a routerLink="/admin/products" class="text-sm font-semibold text-indigo-600 hover:text-indigo-700">← بازگشت به محصولات</a>
          <p class="mt-5 text-sm font-semibold text-indigo-600">جزئیات محصول</p>
          <h1 class="mt-2 text-2xl font-bold text-slate-900">{{ product()?.name ?? 'محصول' }}</h1>
          <p class="mt-2 text-sm text-slate-500">اطلاعات ثبت‌شده و وضعیت فعلی محصول</p>
        </div>
        @if (product(); as item) {
          <a [routerLink]="['/admin/products', item.id, 'edit']" class="inline-flex h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700">ویرایش محصول</a>
        }
      </div>
      @if (isLoading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت اطلاعات محصول...</div>
      } @else if (errorMessage()) {
        <div role="alert" class="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm leading-7 text-rose-700">{{ errorMessage() }}</div>
      } @else if (product(); as item) {
        <div class="grid gap-5 lg:grid-cols-3">
          <section class="space-y-5 lg:col-span-2">
            <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 class="text-lg font-bold text-slate-900">{{ item.name }}</h2>
                  <p class="mt-2 text-xs text-slate-400" dir="ltr">{{ item.slug }}</p>
                </div>
                <span [class]="item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="rounded-full px-3 py-1.5 text-xs font-semibold">{{ item.isActive ? 'فعال' : 'غیرفعال' }}</span>
              </div>
              <div class="mt-6 border-t border-slate-100 pt-5">
                <h3 class="text-sm font-bold text-slate-700">توضیحات</h3>
                <p class="mt-2 whitespace-pre-wrap text-sm leading-8 text-slate-600">{{ item.description || 'برای این محصول توضیحی ثبت نشده است.' }}</p>
              </div>
            </article>
            <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 class="font-bold text-slate-900">دسته‌بندی‌ها</h2>
              @if (item.categories.length) {
                <div class="mt-4 flex flex-wrap gap-2">
                  @for (category of item.categories; track category.id) {
                    <span class="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700">{{ category.name }}</span>
                  }
                </div>
              } @else {
                <p class="mt-3 text-sm text-slate-500">دسته‌بندی ثبت نشده است.</p>
              }
            </article>
          </section>
          <aside class="space-y-5">
            <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 class="font-bold text-slate-900">مشخصات</h2>
              <dl class="mt-4 space-y-4 text-sm">
                <div><dt class="text-xs text-slate-400">شناسه</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.id.toLocaleString('fa-IR') }}</dd></div>
                <div><dt class="text-xs text-slate-400">برند</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.brandName || 'بدون برند' }}</dd></div>
                <div><dt class="text-xs text-slate-400">تعداد نوع محصول</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.variantCount.toLocaleString('fa-IR') }}</dd></div>
                <div><dt class="text-xs text-slate-400">تاریخ ایجاد</dt><dd class="mt-1 font-semibold text-slate-700">{{ formatDate(item.createdAt) }}</dd></div>
                <div><dt class="text-xs text-slate-400">آخرین ویرایش</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.updatedAt ? formatDate(item.updatedAt) : '—' }}</dd></div>
              </dl>
            </article>
            <article class="rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
              <h3 class="text-sm font-bold text-indigo-900">نوع‌های محصول</h3>
              <p class="mt-2 text-xs leading-7 text-indigo-800">برای این محصول، SKU، قیمت، موجودی، ویژگی‌هایی مثل رنگ و اندازه و وضعیت هر نوع را جداگانه مدیریت کنید.</p>
              <a [routerLink]="['/admin/products', item.id, 'variants']" class="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700">مدیریت نوع‌ها</a>
            </article>
          </aside>
        </div>
      }
    </section>
  `,
})
export class ProductDetailPage {
  private readonly api = inject(ProductApiService);
  private readonly route = inject(ActivatedRoute);
  protected readonly product = signal<ProductDetails | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.isLoading.set(false);
      this.errorMessage.set('شناسه محصول معتبر نیست.');
      return;
    }
    this.api.getById(id).subscribe({
      next: (item) => { this.product.set(item); this.isLoading.set(false); },
      error: (error: unknown) => {
        this.isLoading.set(false);
        if (error instanceof HttpErrorResponse && error.status === 403) {
          this.errorMessage.set('حساب شما مجوز مشاهده جزئیات محصول را ندارد.');
        } else if (error instanceof HttpErrorResponse && error.status === 404) {
          this.errorMessage.set('محصول مورد نظر پیدا نشد.');
        } else {
          this.errorMessage.set('دریافت اطلاعات محصول انجام نشد. دوباره تلاش کنید.');
        }
      },
    });
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(date);
  }
}
