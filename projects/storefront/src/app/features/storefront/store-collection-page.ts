import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { StoreApiService } from '../../../../../admin/src/app/core/store/store-api.service';
import { StoreBrand, StoreCategory, StoreFilters, StoreProductListItem } from '../../../../../admin/src/app/core/store/store.models';
import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';

type Collection = StoreBrand | StoreCategory;

@Component({
  selector: 'app-store-collection-page',
  imports: [RouterLink, ReactiveFormsModule, IconComponent],
  template: `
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

        <section class="collection-catalog-layout"><aside class="collection-sidebar"><div class="collection-filter-panel"><input id="collection-filter-toggle" class="collection-filter-panel__toggle" type="checkbox" aria-label="باز و بسته کردن فیلترها"><label for="collection-filter-toggle" class="collection-filter-panel__backdrop" aria-label="بستن فیلترها"></label><label for="collection-filter-toggle" class="collection-filter-panel__summary"><app-icon name="sliders-horizontal" size="17" /> فیلترها <app-icon name="chevron-down" size="15" class="collection-filter-panel__chevron" /></label><div class="collection-filter-panel__content"><div class="collection-filter-panel__drawer-heading"><strong>فیلتر محصولات</strong><label for="collection-filter-toggle" class="collection-filter-panel__close"><app-icon name="x" size="19" /> بستن</label></div>
        <form [formGroup]="priceFilters" (ngSubmit)="applyPriceFilter()" class="collection-filter mt-0 grid gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-background)] p-4">
          <div class="text-xs font-semibold text-[var(--color-text-muted)]">
            <div class="flex items-center justify-between gap-2"><span>محدوده قیمت</span><span class="font-bold text-[var(--color-heading)]">{{ (priceFilters.controls.minPrice.value ?? 0).toLocaleString('fa-IR') }} تا {{ (priceFilters.controls.maxPrice.value ?? priceLimit()).toLocaleString('fa-IR') }} تومان</span></div>
            <div class="price-range mt-3">
              <div class="price-range__track" [style.--range-start]="(100 - maxPricePercent()) + '%'" [style.--range-end]="(100 - minPricePercent()) + '%'"></div>
              <input type="range" [min]="priceFloor()" [max]="priceLimit()" step="10000" formControlName="minPrice" (input)="normalizePriceRange('min')" aria-label="حداقل قیمت" class="price-range__input price-range__input--min">
              <input type="range" [min]="priceFloor()" [max]="priceLimit()" step="10000" formControlName="maxPrice" (input)="normalizePriceRange('max')" aria-label="حداکثر قیمت" class="price-range__input price-range__input--max">
            </div>
            <div class="mt-1 flex justify-between text-[10px] font-normal text-[var(--color-text-muted)]"><span>{{ priceFloor().toLocaleString('fa-IR') }} تومان</span><span>{{ priceLimit().toLocaleString('fa-IR') }} تومان</span></div>
          </div>
          <label class="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" [checked]="inStockOnly()" (change)="inStockOnly.set($any($event.target).checked)" class="size-4 accent-indigo-600"> فقط کالاهای موجود</label>
          <div class="flex items-end gap-2">
            <button type="submit" [disabled]="loadingProducts()" class="h-10 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white disabled:opacity-50">اعمال فیلتر قیمت</button>
            <button type="button" (click)="clearPriceFilter()" [disabled]="loadingProducts()" class="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold disabled:opacity-50">پاک‌کردن</button>
          </div>
          @if (priceFilterError()) { <p role="alert" class="text-xs text-rose-600">{{ priceFilterError() }}</p> }
        </form>

        @if (filterOptions()?.attributes?.length) {
          <details class="mt-4 border border-slate-200 bg-white p-4" open>
            <summary class="cursor-pointer text-sm font-bold text-slate-800">فیلتر بر اساس ویژگی‌ها</summary>
            <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              @for (attribute of filterOptions()!.attributes; track attribute.code) {
                <fieldset class="min-w-0"><legend class="mb-2 text-xs font-bold text-slate-700">{{ attribute.name }}</legend><div class="flex flex-wrap gap-2">
                  @for (option of attribute.values; track option.value) {
                    <label class="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-2.5 py-2 text-xs text-slate-700">
                      <input type="checkbox" [checked]="isAttributeSelected(attribute.code,option.value)" (change)="toggleAttributeFilter(attribute.code,option.value,$any($event.target).checked)" class="accent-indigo-600">
                      @if (attribute.isColor && option.colorCode) { <span class="size-3 rounded-full border border-black/10" [style.background-color]="option.colorCode"></span> }
                      <span>{{ option.value }}</span><span class="text-[10px] text-slate-400">({{ option.count }})</span>
                    </label>
                  }
                </div></fieldset>
              }
            </div>
          </details>
        }

        </div></div></aside><div class="collection-main">
        <div class="collection-results-heading mt-0 flex items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3">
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
                @else { <div class="flex aspect-square items-center justify-center bg-slate-50 text-slate-300"><app-icon name="image" size="28" /></div> }
                <div class="p-4">
                  <h3 class="line-clamp-2 min-h-12 text-sm font-semibold leading-6 text-slate-800">{{ product.name }}</h3>
                  <div class="mt-3 flex items-center justify-between gap-2"><span class="text-sm font-bold text-[var(--color-price)]">{{ priceRange(product) }}</span><span class="text-[11px]" [class.text-emerald-700]="product.inStock" [class.text-slate-500]="!product.inStock">{{ product.inStock ? 'موجود' : 'ناموجود' }}</span></div>
                </div>
              </a>
            }
          </div>
          <div class="mt-6 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
            <span class="text-xs text-slate-500">صفحه {{ page() }} از {{ totalPages() }}</span>
            <div class="flex gap-2">
              <button type="button" (click)="changePage(page()-1)" [disabled]="page() <= 1 || loadingProducts()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه قبل">→</button>
              <button type="button" (click)="changePage(page()+1)" [disabled]="page() >= totalPages() || loadingProducts()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button>
            </div>
          </div>
        } @else {
          <div class="mt-4 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">در حال حاضر محصولی در این بخش وجود ندارد.</div>
        }
        </div></section>
      }
    </section>
  `,
  styles: [`
    :host { display:block; min-width:0; }
    .collection-catalog-layout { display:grid; grid-template-columns:minmax(15rem,18rem) minmax(0,1fr); align-items:start; gap:1.25rem; margin-top:1.5rem; }
    .collection-sidebar,.collection-main { min-width:0; }
    .collection-filter-panel__toggle { position:absolute; width:1px; height:1px; opacity:0; pointer-events:none; }
    .collection-filter-panel__backdrop,.collection-filter-panel__drawer-heading,.collection-filter-panel__summary { display:none; }
    .collection-filter-panel__content { display:grid; gap:1rem; }
    .collection-filter { grid-template-columns:minmax(0,1fr); }
    .collection-filter input[type="checkbox"] { accent-color:var(--color-primary); }
    .collection-filter .price-range { position:relative; height:2rem; margin-top:.75rem; direction:ltr; }
    .collection-filter .price-range__track { position:absolute; top:50%; right:0; left:0; height:4px; background:var(--color-surface-alt); transform:translateY(-50%); }
    .collection-filter .price-range__track::after { position:absolute; top:0; right:var(--range-start); left:var(--range-end); height:100%; background:var(--color-primary); content:""; }
    .collection-filter .price-range__input { position:absolute; top:50%; width:100%; height:2rem; margin:0; appearance:none; background:transparent; pointer-events:none; transform:translateY(-50%); }
    .collection-filter .price-range__input::-webkit-slider-runnable-track { height:4px; background:transparent; }
    .collection-filter .price-range__input::-moz-range-track { height:4px; background:transparent; }
    .collection-filter .price-range__input::-webkit-slider-thumb { width:15px; height:15px; appearance:none; border:2px solid var(--color-card-background); border-radius:50%; background:var(--color-primary); box-shadow:0 0 0 1px var(--color-primary); pointer-events:auto; cursor:grab; }
    .collection-filter .price-range__input::-moz-range-thumb { width:11px; height:11px; border:2px solid var(--color-card-background); border-radius:50%; background:var(--color-primary); box-shadow:0 0 0 1px var(--color-primary); pointer-events:auto; cursor:grab; }
    .collection-filter .price-range__input--min { z-index:2; }
    .collection-filter .price-range__input--max { z-index:1; }
    .collection-filter button[type="submit"] { background:var(--color-primary); color:var(--color-on-primary); }
    .collection-results-heading { color:var(--color-heading); }
    @media(max-width:900px) {
      .collection-catalog-layout { grid-template-columns:minmax(0,1fr); gap:1rem; }
      .collection-filter-panel { overflow:visible; border:0; background:transparent; box-shadow:none; }
      .collection-filter-panel__summary { display:inline-flex; min-height:2.75rem; align-items:center; gap:.55rem; padding:.55rem .85rem; border:1px solid var(--color-border); background:var(--color-card-background); color:var(--color-text); cursor:pointer; font-size:.78rem; font-weight:750; }
      .collection-filter-panel__chevron { transition:transform .2s; }
      .collection-filter-panel__content { display:none; padding:.75rem; }
      .collection-filter-panel__toggle:checked~.collection-filter-panel__backdrop { position:fixed; inset:0; z-index:1000; display:block; background:color-mix(in srgb,var(--color-shadow) 58%,transparent); }
      .collection-filter-panel__toggle:checked~.collection-filter-panel__content { position:fixed; top:0; right:0; bottom:0; z-index:1001; display:flex; width:50vw; max-width:26rem; flex-direction:column; gap:.75rem; overflow-x:hidden; overflow-y:auto; overscroll-behavior:contain; padding:.8rem; border-left:1px solid var(--color-border); background:var(--color-card-background); box-shadow:-12px 0 36px color-mix(in srgb,var(--color-shadow) 28%,transparent); }
      .collection-filter-panel__drawer-heading { display:flex; align-items:center; justify-content:space-between; gap:.5rem; padding-bottom:.7rem; border-bottom:1px solid var(--color-border); color:var(--color-heading); font-size:.8rem; }
      .collection-filter-panel__close { display:inline-flex; align-items:center; gap:.25rem; border:1px solid var(--color-border); padding:.35rem .45rem; color:var(--color-text-muted); cursor:pointer; font-size:.65rem; }
      .collection-filter-panel__toggle:checked~.collection-filter-panel__summary .collection-filter-panel__chevron { transform:rotate(180deg); }
      .collection-filter { min-width:0; padding:.8rem; }
      .collection-filter__footer button { width:100%; }
    }
    @media(prefers-reduced-motion:reduce) { .collection-filter-panel__chevron { transition:none!important; } }
  `],
})
export class StoreCollectionPage implements OnDestroy {
  protected readonly api = inject(StoreApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private subscription = new Subscription();
  protected readonly isBrand = this.route.snapshot.data['collectionType'] === 'brand';
  protected readonly collection = signal<Collection | null>(null);
  protected readonly products = signal<StoreProductListItem[]>([]);
  protected readonly filterOptions = signal<StoreFilters | null>(null);
  protected readonly selectedAttributeFilters = signal<string[]>([]);
  protected readonly loadingDetails = signal(true);
  protected readonly loadingProducts = signal(false);
  protected readonly error = signal('');
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly totalCount = signal(0);
  protected readonly priceFilters = new FormGroup({ minPrice: new FormControl<number>(0, { nonNullable: true }), maxPrice: new FormControl<number>(100000000, { nonNullable: true }) });
  protected readonly inStockOnly = signal(false);
  protected readonly priceFilterError = signal('');
  protected readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8];
  private canonicalLink: HTMLLinkElement | null = null;

  constructor() {
    this.subscription.add(this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      if (slug) this.loadCollection(slug);
    }));
    this.subscription.add(this.route.queryParamMap.subscribe(params => {
      const minPrice = this.readQueryNumber(params.get('minPrice'));
      const maxPrice = this.readQueryNumber(params.get('maxPrice'));
      this.priceFilters.patchValue({ minPrice: minPrice ?? this.priceFloor(), maxPrice: maxPrice ?? this.priceLimit() }, { emitEvent: false });
      this.inStockOnly.set(params.get('inStock') === 'true');
      this.selectedAttributeFilters.set(params.getAll('attr'));
      const rawPage = Number(params.get('page') ?? 1);
      this.page.set(Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1);
      if (this.collection()) this.loadProducts();
    }));
  }

  private readQueryNumber(value: string | null): number | null {
    if (value === null || value.trim() === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }

  private syncUrl(): void {
    const minPrice = this.priceFilters.controls.minPrice.value;
    const maxPrice = this.priceFilters.controls.maxPrice.value;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        minPrice: minPrice > this.priceFloor() ? minPrice : null,
        maxPrice: maxPrice < this.priceLimit() ? maxPrice : null,
        inStock: this.inStockOnly() ? 'true' : null,
        attr: this.selectedAttributeFilters().length ? this.selectedAttributeFilters() : null,
        page: this.page() > 1 ? this.page() : null,
      },
      queryParamsHandling: 'merge',
    });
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

  protected normalizePriceRange(changed: 'min' | 'max'): void {
    const floor = this.priceFloor(), ceiling = this.priceLimit();
    const minControl = this.priceFilters.controls.minPrice, maxControl = this.priceFilters.controls.maxPrice;
    const min = Math.min(ceiling, Math.max(floor, minControl.value || floor));
    const max = Math.min(ceiling, Math.max(floor, maxControl.value || floor));
    if (changed === 'min') { minControl.setValue(Math.min(min, max), { emitEvent: false }); if (max < min) maxControl.setValue(min, { emitEvent: false }); }
    else { maxControl.setValue(Math.max(max, min), { emitEvent: false }); if (min > max) minControl.setValue(max, { emitEvent: false }); }
    this.priceFilterError.set('');
  }

  protected priceFloor(): number { return Math.max(0, this.filterOptions()?.minPrice ?? 0); }
  protected priceLimit(): number { return Math.max(this.priceFloor(), this.filterOptions()?.maxPrice ?? 100000000); }
  protected minPricePercent(): number { const range = this.priceLimit() - this.priceFloor(); return range > 0 ? (this.priceFilters.controls.minPrice.value - this.priceFloor()) / range * 100 : 0; }
  protected maxPricePercent(): number { const range = this.priceLimit() - this.priceFloor(); return range > 0 ? (this.priceFilters.controls.maxPrice.value - this.priceFloor()) / range * 100 : 100; }

  protected isAttributeSelected(code: string, value: string): boolean { return this.selectedAttributeFilters().includes(`${code}:${value}`); }
  protected toggleAttributeFilter(code: string, value: string, checked: boolean): void {
    const key = `${code}:${value}`;
    this.selectedAttributeFilters.update(items => checked ? [...new Set([...items, key])] : items.filter(item => item !== key));
    this.page.set(1);
    this.syncUrl();
  }

  protected applyPriceFilter(): void {
    const { minPrice: min, maxPrice: max } = this.priceFilters.getRawValue();
    if ((min !== null && min < 0) || (max !== null && max < 0) || (min !== null && max !== null && min > max)) {
      this.priceFilterError.set('محدوده قیمت واردشده معتبر نیست.');
      return;
    }
    this.priceFilterError.set('');
    this.page.set(1);
    this.syncUrl();
  }

  protected clearPriceFilter(): void {
    this.priceFilters.reset({ minPrice: this.priceFloor(), maxPrice: this.priceLimit() });
    this.priceFilterError.set('');
    this.page.set(1);
    this.syncUrl();
  }

  protected changePage(next: number): void {
    if (next < 1 || next > this.totalPages() || this.loadingProducts()) return;
    this.page.set(next);
    this.syncUrl();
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
    this.selectedAttributeFilters.set([]);
    this.priceFilters.patchValue({ minPrice: this.readQueryNumber(this.route.snapshot.queryParamMap.get('minPrice')) ?? 0, maxPrice: this.readQueryNumber(this.route.snapshot.queryParamMap.get('maxPrice')) ?? 100000000 }, { emitEvent: false });
    const query = this.route.snapshot.queryParamMap;
    this.inStockOnly.set(query.get('inStock') === 'true');
    this.selectedAttributeFilters.set(query.getAll('attr'));
    const rawPage = Number(query.get('page') ?? 1);
    this.page.set(Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1);
    this.priceFilters.patchValue({ minPrice: this.readQueryNumber(query.get('minPrice')) ?? 0, maxPrice: this.readQueryNumber(query.get('maxPrice')) ?? 100000000 }, { emitEvent: false });
    this.filterOptions.set(null);
    const request: Observable<Collection> = this.isBrand ? this.api.getBrand(slug) : this.api.getCategory(slug);
    this.subscription.add(request.subscribe({
      next: (item: Collection) => {
        this.collection.set(item);
        const trackView = this.isBrand ? this.api.trackBrandView(item.slug) : this.api.trackCategoryView(item.slug);
        trackView.subscribe({ error: () => undefined });
        this.loadingDetails.set(false);
        this.title.setTitle(item.metaTitle || item.name);
        this.meta.updateTag({ name: 'description', content: item.metaDescription || item.description || '' });
        this.meta.updateTag({ name: 'robots', content: item.noIndex ? 'noindex, nofollow' : 'index, follow' });
        this.setCanonical(item.canonicalUrl);
        if (!this.isBrand) {
          this.api.getFilters(item.slug).subscribe({
            next: filters => {
              this.filterOptions.set(filters);
              const floor = Math.max(0, filters.minPrice ?? 0);
              const ceiling = Math.max(floor, filters.maxPrice ?? 100000000);
              const query = this.route.snapshot.queryParamMap;
              const min = this.readQueryNumber(query.get('minPrice')) ?? floor;
              const max = this.readQueryNumber(query.get('maxPrice')) ?? ceiling;
              this.priceFilters.reset({ minPrice: Math.min(ceiling, Math.max(floor, min)), maxPrice: Math.max(Math.min(ceiling, Math.max(floor, min)), Math.min(ceiling, Math.max(floor, max))) });
              this.loadProducts();
            },
            error: () => { this.filterOptions.set(null); this.loadProducts(); },
          });
        } else {
          this.filterOptions.set(null);
          const query = this.route.snapshot.queryParamMap;
          this.priceFilters.reset({ minPrice: this.readQueryNumber(query.get('minPrice')) ?? 0, maxPrice: this.readQueryNumber(query.get('maxPrice')) ?? 100000000 });
          this.loadProducts();
        }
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
      ? { brand: item.slug, minPrice: this.priceFilters.controls.minPrice.value, maxPrice: this.priceFilters.controls.maxPrice.value, inStock: this.inStockOnly(), attributes: this.selectedAttributeFilters() }
      : { category: item.slug, minPrice: this.priceFilters.controls.minPrice.value, maxPrice: this.priceFilters.controls.maxPrice.value, inStock: this.inStockOnly(), attributes: this.selectedAttributeFilters() };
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
