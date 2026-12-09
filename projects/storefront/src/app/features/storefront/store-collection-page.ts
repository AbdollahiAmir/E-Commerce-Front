import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { StoreApiService } from '../../../../../admin/src/app/core/store/store-api.service';
import { StoreBrand, StoreCategory, StoreProductListItem } from '../../../../../admin/src/app/core/store/store.models';

type Collection = StoreBrand | StoreCategory;

@Component({
  selector: 'app-store-collection-page',
  imports: [RouterLink, FormsModule],
  template: `
    <style>
    .price-range-thumb { pointer-events: none; }
    .price-range-thumb::-webkit-slider-thumb { pointer-events: auto; appearance: none; width: 18px; height: 18px; border-radius: 9999px; border: 3px solid white; background: #4f46e5; box-shadow: 0 0 0 1px #4f46e5, 0 1px 4px rgb(15 23 42 / .25); cursor: grab; }
    .price-range-thumb::-moz-range-thumb { pointer-events: auto; width: 12px; height: 12px; border-radius: 9999px; border: 3px solid white; background: #4f46e5; box-shadow: 0 0 0 1px #4f46e5, 0 1px 4px rgb(15 23 42 / .25); cursor: grab; }
  </style>
    <section>
      <a routerLink="/products" class="text-xs font-semibold text-slate-500 hover:text-slate-800">بازگشت به محصولات</a>
      @if (loadingDetails()) {
        <div class="mt-5 h-40 animate-pulse rounded-2xl bg-slate-100"></div>
      } @else if (error()) {
        <div role="alert" class="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">{{ error() }}</div>
      } @else if (collection(); as item) {
        <header class="mt-5 flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:p-7">
          @if (imageId(item); as mediaId) {
            <img [src]="api.imageUrl(mediaId, true)" [alt]="imageAlt(item)" class="size-24 shrink-0 rounded-xl border border-slate-100 bg-slate-50 object-contain">
          }
          <div class="min-w-0">
            <p class="text-xs font-semibold text-slate-500">{{ isBrand ? 'برند' : 'دسته‌بندی' }}</p>
            <h1 class="mt-1 text-2xl font-bold text-slate-900">{{ item.name }}</h1>
            @if (item.description) { <p class="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{{ item.description }}</p> }
            <p class="mt-3 text-xs text-slate-400">{{ item.productCount.toLocaleString('fa-IR') }} محصول</p>
          </div>
        </header>

        @if (!isBrand && isCategory(item) && item.children.length) {
          <nav aria-label="زیر دسته‌بندی‌ها" class="mt-5 flex flex-wrap gap-2">
            @for (child of item.children; track child.id) {
              <a [routerLink]="['/categories', child.slug]" class="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-slate-400">{{ child.name }}</a>
            }
          </nav>
        }

        <form (ngSubmit)="applyPriceFilter()" class="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
          <div class="text-xs font-semibold text-slate-600 sm:col-span-2">
            <div class="flex items-center justify-between gap-2"><span>محدوده قیمت</span><span class="font-bold text-slate-800">{{ (minPrice() ?? 0).toLocaleString('fa-IR') }} تا {{ (maxPrice() ?? 100000000).toLocaleString('fa-IR') }} تومان</span></div>
            <div class="relative mt-3 h-10" dir="ltr">
              <div class="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-slate-200"></div>
              <input type="range" min="0" max="100000000" step="10000" [value]="minPrice() ?? 0" (input)="minPrice.set(+$any($event.target).value)" [max]="maxPrice() ?? 100000000" aria-label="حداقل قیمت" class="price-range-thumb absolute inset-x-0 top-1/2 z-20 h-8 w-full -translate-y-1/2 appearance-none bg-transparent">
              <input type="range" min="0" max="100000000" step="10000" [value]="maxPrice() ?? 100000000" (input)="maxPrice.set(+$any($event.target).value)" [min]="minPrice() ?? 0" aria-label="حداکثر قیمت" class="price-range-thumb absolute inset-x-0 top-1/2 z-30 h-8 w-full -translate-y-1/2 appearance-none bg-transparent">
            </div>
            <div class="flex justify-between text-[10px] font-normal text-slate-400"><span>۰ تومان</span><span>100,000,000 تومان</span></div>
          </div>
          <div class="flex items-end gap-2">
            <button type="submit" [disabled]="loadingProducts()" class="h-10 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white disabled:opacity-50">اعمال فیلتر قیمت</button>
            <button type="button" (click)="clearPriceFilter()" [disabled]="loadingProducts()" class="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold disabled:opacity-50">پاک‌کردن</button>
          </div>
          @if (priceFilterError()) { <p role="alert" class="text-xs text-rose-600 sm:col-span-3">{{ priceFilterError() }}</p> }
        </form>

        <div class="mt-8 flex items-center justify-between gap-3">
          <h2 class="text-lg font-bold text-slate-900">محصولات {{ isBrand ? 'این برند' : 'این دسته‌بندی' }}</h2>
          <span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} محصول</span>
        </div>
        @if (loadingProducts()) {
          <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">@for (n of skeletons; track n) { <div class="h-72 animate-pulse rounded-xl bg-slate-100"></div> }</div>
        } @else if (products().length) {
          <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            @for (product of products(); track product.id) {
              <a [routerLink]="['/products', product.slug]" class="overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-400">
                @if (product.imageMediaId) { <img [src]="api.imageUrl(product.imageMediaId, true)" [alt]="product.imageAlt || product.name" loading="lazy" decoding="async" class="aspect-square w-full bg-slate-50 object-cover"> }
                @else { <div class="flex aspect-square items-center justify-center bg-slate-50 text-4xl text-slate-300">▧</div> }
                <div class="p-4">
                  <h3 class="line-clamp-2 min-h-12 text-sm font-semibold leading-6 text-slate-800">{{ product.name }}</h3>
                  <div class="mt-3 flex items-center justify-between gap-2"><span class="text-sm font-bold text-slate-900">{{ priceRange(product) }}</span><span class="text-[11px]" [class.text-emerald-700]="product.inStock" [class.text-slate-500]="!product.inStock">{{ product.inStock ? 'موجود' : 'ناموجود' }}</span></div>
                </div>
              </a>
            }
          </div>
          <div class="mt-6 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
            <span class="text-xs text-slate-500">صفحه {{ page() }} از {{ totalPages() }}</span>
            <div class="flex gap-2">
              <button type="button" (click)="changePage(page()-1)" [disabled]="page() <= 1 || loadingProducts()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">قبلی</button>
              <button type="button" (click)="changePage(page()+1)" [disabled]="page() >= totalPages() || loadingProducts()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">بعدی</button>
            </div>
          </div>
        } @else {
          <div class="mt-4 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">در حال حاضر محصولی در این بخش وجود ندارد.</div>
        }
      }
    </section>
  `,
})
export class StoreCollectionPage implements OnDestroy {
  protected readonly api = inject(StoreApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private subscription = new Subscription();
  protected readonly isBrand = this.route.snapshot.data['collectionType'] === 'brand';
  protected readonly collection = signal<Collection | null>(null);
  protected readonly products = signal<StoreProductListItem[]>([]);
  protected readonly loadingDetails = signal(true);
  protected readonly loadingProducts = signal(false);
  protected readonly error = signal('');
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly totalCount = signal(0);
  protected readonly minPrice = signal<number | null>(null);
  protected readonly maxPrice = signal<number | null>(null);
  protected readonly priceFilterError = signal('');
  protected readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8];
  private canonicalLink: HTMLLinkElement | null = null;

  constructor() {
    this.subscription.add(this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      if (slug) this.loadCollection(slug);
    }));
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
    if (this.canonicalLink) this.canonicalLink.remove();
  }

  protected isCategory(item: Collection): item is StoreCategory {
    return 'children' in item;
  }

  protected imageId(item: Collection): string | null {
    return this.isCategory(item) ? item.imageMediaId : item.logoMediaId;
  }

  protected imageAlt(item: Collection): string {
    return (this.isCategory(item) ? item.imageAlt : item.logoAlt) || item.name;
  }

  protected applyPriceFilter(): void {
    const min = this.minPrice();
    const max = this.maxPrice();
    if ((min !== null && min < 0) || (max !== null && max < 0) || (min !== null && max !== null && min > max)) {
      this.priceFilterError.set('محدوده قیمت واردشده معتبر نیست.');
      return;
    }
    this.priceFilterError.set('');
    this.page.set(1);
    this.loadProducts();
  }

  protected clearPriceFilter(): void {
    this.minPrice.set(null);
    this.maxPrice.set(null);
    this.priceFilterError.set('');
    this.page.set(1);
    this.loadProducts();
  }

  protected changePage(next: number): void {
    if (next < 1 || next > this.totalPages() || this.loadingProducts()) return;
    this.page.set(next);
    this.loadProducts();
  }

  protected priceRange(product: StoreProductListItem): string {
    const min = product.minPrice.toLocaleString('fa-IR');
    const max = product.maxPrice.toLocaleString('fa-IR');
    return min === max ? `${min} تومان` : `از ${min} تا ${max} تومان`;
  }

  private loadCollection(slug: string): void {
    this.loadingDetails.set(true);
    this.loadingProducts.set(false);
    this.error.set('');
    this.collection.set(null);
    this.products.set([]);
    this.page.set(1);
    const request: Observable<Collection> = this.isBrand ? this.api.getBrand(slug) : this.api.getCategory(slug);
    this.subscription.add(request.subscribe({
      next: (item: Collection) => {
        this.collection.set(item);
        this.loadingDetails.set(false);
        this.title.setTitle(item.metaTitle || item.name);
        this.meta.updateTag({ name: 'description', content: item.metaDescription || item.description || '' });
        this.meta.updateTag({ name: 'robots', content: item.noIndex ? 'noindex, nofollow' : 'index, follow' });
        this.setCanonical(item.canonicalUrl);
        this.loadProducts();
      },
      error: (error: unknown) => {
        this.loadingDetails.set(false);
        this.error.set(error instanceof HttpErrorResponse ? error.error?.detail ?? 'دریافت اطلاعات این بخش انجام نشد.' : 'دریافت اطلاعات این بخش انجام نشد.');
      },
    }));
  }

  private loadProducts(): void {
    const item = this.collection();
    if (!item) return;
    this.loadingProducts.set(true);
    const filters = this.isBrand
      ? { brand: item.slug, minPrice: this.minPrice(), maxPrice: this.maxPrice() }
      : { category: item.slug, minPrice: this.minPrice(), maxPrice: this.maxPrice() };
    this.subscription.add(this.api.getProducts(this.page(), 24, filters).subscribe({
      next: result => {
        this.products.set(result.items);
        this.totalCount.set(result.totalCount);
        this.totalPages.set(Math.max(result.totalPages, 1));
        this.loadingProducts.set(false);
      },
      error: (error: unknown) => {
        this.loadingProducts.set(false);
        this.error.set(error instanceof HttpErrorResponse ? error.error?.detail ?? 'دریافت محصولات انجام نشد.' : 'دریافت محصولات انجام نشد.');
      },
    }));
  }

  private setCanonical(url: string | null): void {
    if (!url) {
      this.canonicalLink?.remove();
      this.canonicalLink = null;
      return;
    }
    if (!this.canonicalLink) {
      this.canonicalLink = this.document.createElement('link');
      this.canonicalLink.rel = 'canonical';
      this.document.head.appendChild(this.canonicalLink);
    }
    this.canonicalLink.href = url;
  }
}
