import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProductApiService } from '../../core/products/product-api.service';
import { ProductDetails, ProductImage } from '../../core/products/product.models';
import { VariantApiService } from '../../core/products/variant-api.service';
import { ProductVariant } from '../../core/products/variant.models';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import { IconComponent } from '../../shared/ui/icon.component';

@Component({
  selector: 'app-product-detail',
  imports: [IconComponent, RouterLink, HasPermissionDirective],
  template: `
    <section class="mx-auto max-w-5xl">
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <a routerLink="/admin/products" class="text-sm font-semibold text-indigo-600 hover:text-indigo-700"><app-icon name="arrow-left" size="15" /> بازگشت به محصولات</a>
          <p class="mt-5 text-sm font-semibold text-indigo-600">جزئیات محصول</p>
          <h1 class="mt-2 text-2xl font-bold text-slate-900">{{ product()?.name ?? 'محصول' }}</h1>
          <p class="mt-2 text-sm text-slate-500">اطلاعات ثبت‌شده و وضعیت فعلی محصول</p>
        </div>
        @if (product(); as item) {
          <a *appHasPermission="'products.edit'" [routerLink]="['/admin/products', item.id, 'edit']" class="inline-flex h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700">ویرایش محصول</a>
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
            @if (item.type === 'Downloadable') {
              <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 class="font-bold text-slate-900">فایل‌های قابل دانلود</h2>
                <p class="mt-2 text-sm leading-7 text-slate-500">مدیریت فایل‌ها، بارگذاری و ثبت لینک دانلود این محصول از فایل منیجر انجام می‌شود.</p>
                <a *appHasPermission="'products.edit'" routerLink="/admin/files" class="mt-4 inline-flex h-10 items-center justify-center rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50">رفتن به فایل منیجر</a>
              </article>
            }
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
            <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div><h2 class="font-bold text-slate-900">گالری تصاویر محصول</h2><p class="mt-1 text-xs text-slate-500">تصاویر ثبت‌شده برای این محصول</p></div>
                <span class="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{{ productImages().length.toLocaleString('fa-IR') }} تصویر</span>
              </div>
              @if (imagesLoading()) {
                <div class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">@for (n of [1,2,3]; track n) { <div class="aspect-square animate-pulse rounded-xl bg-slate-100"></div> }</div>
              } @else if (imageError()) {
                <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-xs leading-6 text-rose-700">{{ imageError() }}</p>
              } @else if (productImages().length) {
                <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  @for (image of productImages(); track image.id) {
                    <article class="overflow-hidden rounded-xl border border-slate-200">
                      <img [src]="mediaUrl(image.mediaId)" [alt]="image.altText || item.name" class="aspect-square w-full bg-slate-50 object-contain">
                      @if (image.isMain) { <div class="p-2"><span class="inline-flex rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">تصویر اصلی</span></div> }
                    </article>
                  }
                </div>
              } @else { <div class="mt-5 rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">تصویری برای این محصول ثبت نشده است.</div> }
            </article>
            @if (item.type === 'Variable') {
              <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div><h2 class="font-bold text-slate-900">تنوع‌های محصول</h2><p class="mt-1 text-xs text-slate-500">فهرست تنوع‌های ثبت‌شده؛ این بخش فقط برای مشاهده است.</p></div>
                  <span class="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{{ variants().length.toLocaleString('fa-IR') }} تنوع</span>
                </div>
                @if (variantsLoading()) {
                  <p class="mt-5 text-sm text-slate-500">در حال دریافت تنوع‌ها...</p>
                } @else if (variantsError()) {
                  <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-xs leading-6 text-rose-700">{{ variantsError() }}</p>
                } @else if (variants().length) {
                  <div class="mt-5 overflow-x-auto">
                    <table class="w-full min-w-[680px] text-right text-sm">
                      <thead><tr class="border-b border-slate-200 text-xs text-slate-500"><th class="px-3 py-3 font-semibold">SKU</th><th class="px-3 py-3 font-semibold">ویژگی‌ها</th><th class="px-3 py-3 font-semibold">قیمت فروش</th><th class="px-3 py-3 font-semibold">موجودی</th><th class="px-3 py-3 font-semibold">وضعیت</th></tr></thead>
                      <tbody>
                        @for (variant of variants(); track variant.id) {
                          <tr class="border-b border-slate-100 last:border-0">
                            <td class="px-3 py-3 font-medium text-slate-700" dir="ltr">{{ variant.sku || '—' }}</td>
                            <td class="px-3 py-3 text-slate-600">{{ formatAttributes(variant) }}</td>
                            <td class="px-3 py-3 text-[var(--color-price)]">{{ formatMoney(variant.price) }}</td>
                            <td class="px-3 py-3 text-slate-700">{{ variant.stockQuantity.toLocaleString('fa-IR') }}</td>
                            <td class="px-3 py-3"><span [class]="variant.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="rounded-full px-2.5 py-1 text-xs font-semibold">{{ variant.isActive ? 'فعال' : 'غیرفعال' }}</span></td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                } @else { <p class="mt-5 text-sm text-slate-500">هنوز تنوعی برای این محصول ثبت نشده است.</p> }
              </article>
            }
          </section>
          <aside class="space-y-5">
            <article class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 class="font-bold text-slate-900">مشخصات</h2>
              <dl class="mt-4 space-y-4 text-sm">
                <div><dt class="text-xs text-slate-400">شناسه</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.id.toLocaleString('fa-IR') }}</dd></div>
                @if (item.type !== 'Downloadable') { <div><dt class="text-xs text-slate-400">برند</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.brandName || 'بدون برند' }}</dd></div> }
                <div><dt class="text-xs text-slate-400">نوع محصول</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.type === 'Downloadable' ? 'دانلودی' : item.type === 'Simple' ? 'ساده' : 'متغیر' }}</dd></div>
                <div><dt class="text-xs text-slate-400">{{ item.type === 'Variable' ? 'تعداد تنوع‌ها' : 'نسخه' }}</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.type === 'Variable' ? item.variantCount.toLocaleString('fa-IR') : 'نسخه اصلی' }}</dd></div>
                <div><dt class="text-xs text-slate-400">تاریخ ایجاد</dt><dd class="mt-1 font-semibold text-slate-700">{{ formatDate(item.createdAt) }}</dd></div>
                <div><dt class="text-xs text-slate-400">آخرین ویرایش</dt><dd class="mt-1 font-semibold text-slate-700">{{ item.updatedAt ? formatDate(item.updatedAt) : '—' }}</dd></div>
              </dl>
            </article>
          </aside>
        </div>
      }
    </section>
  `,
})
export class ProductDetailPage {
  private readonly api = inject(ProductApiService);
  private readonly variantsApi = inject(VariantApiService);
  private readonly route = inject(ActivatedRoute);
  protected readonly product = signal<ProductDetails | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly productImages = signal<ProductImage[]>([]);
  protected readonly imagesLoading = signal(false);
  protected readonly imageError = signal('');
  protected readonly variants = signal<ProductVariant[]>([]);
  protected readonly variantsLoading = signal(false);
  protected readonly variantsError = signal('');

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id < 1) {
      this.isLoading.set(false);
      this.errorMessage.set('شناسه محصول معتبر نیست.');
      return;
    }
    this.api.getById(id).subscribe({
      next: (item) => { this.product.set(item); this.isLoading.set(false); this.loadImages(item.id); if (item.type === 'Variable') this.loadVariants(item.id); },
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

  protected mediaUrl(mediaId: string): string {
    return `/api/Media/${encodeURIComponent(mediaId)}/file?thumbnail=true`;
  }

  private loadImages(productId: number): void {
    this.imagesLoading.set(true);
    this.api.getImages(productId).subscribe({
      next: (images) => { this.productImages.set(images); this.imagesLoading.set(false); },
      error: (error: unknown) => {
        this.imagesLoading.set(false);
        this.imageError.set(error instanceof HttpErrorResponse && error.status === 403
          ? 'مجوز مشاهده تصاویر محصول را ندارید.'
          : 'دریافت تصاویر محصول انجام نشد.');
      },
    });
  }

  private loadVariants(productId: number): void {
    this.variantsLoading.set(true);
    this.variantsError.set('');
    this.variantsApi.getForProduct(productId).subscribe({
      next: (result) => {
        if (!result.items.length) { this.variants.set([]); this.variantsLoading.set(false); return; }
        forkJoin(result.items.map((variant) => this.variantsApi.getById(variant.id))).subscribe({
          next: (details) => { this.variants.set(details); this.variantsLoading.set(false); },
          error: () => { this.variantsLoading.set(false); this.variantsError.set('دریافت جزئیات تنوع‌ها انجام نشد.'); },
        });
      },
      error: () => { this.variantsLoading.set(false); this.variantsError.set('دریافت فهرست تنوع‌ها انجام نشد.'); },
    });
  }

  protected formatMoney(value: number): string {
    return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value);
  }

  protected formatAttributes(variant: ProductVariant): string {
    return variant.attributes.length
      ? variant.attributes.map((attribute) => `${attribute.attributeName}: ${attribute.value}`).join('، ')
      : '—';
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date);
  }
}