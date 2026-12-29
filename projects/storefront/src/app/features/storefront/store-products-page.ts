import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { StoreApiService } from '../../../../../admin/src/app/core/store/store-api.service';
import { StorefrontCopyState } from './storefront-copy-state';
import { StoreBrand, StoreCategory, StoreFilters, StoreProductListItem } from '../../../../../admin/src/app/core/store/store.models';
import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-store-products-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  template: `
    <section>
      @if (isStaticEditMode()) { <div class="sticky top-0 z-50 mb-4 flex items-center justify-between gap-3 border border-indigo-300 bg-white p-3 text-sm shadow-lg" dir="rtl"><span class="font-semibold text-slate-800">حالت ویرایش درجا · متن‌ها را در محل خود تغییر دهید</span><button type="button" (click)="saveStaticPage()" [disabled]="savingStaticPage()" class="rounded-lg bg-indigo-600 px-4 py-2 font-bold text-white disabled:opacity-50">{{ savingStaticPage() ? 'در حال ذخیره…' : 'ذخیره تغییرات' }}</button></div> }
      <header class="products-page-heading">
        <div>
          <p class="products-page-heading__eyebrow"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('heading.eyebrow', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.eyebrow', 'فروشگاه') }}</span></p>
          <h1><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('heading.title', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.title', 'محصولات') }}</span></h1>
          <p><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('heading.description', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.description', 'محصولات را بررسی کنید، جزئیات را مقایسه کنید و انتخابی آگاهانه داشته باشید.') }}</span></p>
        </div>
        <span class="products-page-heading__count">{{ totalCount().toLocaleString('fa-IR') }} محصول</span>
      </header>

      <section class="products-categories-panel mb-6 border border-[var(--color-border)] bg-[var(--color-card-background)] p-4 sm:p-5" aria-label="دسته‌بندی محصولات">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-bold text-[var(--color-heading)]">{{ categoryPath().length ? 'زیر‌دسته‌ها' : staticText('categories.title', 'دسته‌بندی‌های محصولات') }}</h2>
            <p class="mt-1 text-xs leading-6 text-[var(--color-text-muted)]"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('categories.description', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('categories.description', 'برای دیدن زیر‌دسته‌ها یا محدود کردن محصولات، یک دسته را انتخاب کنید.') }}</span></p>
          </div>
          @if (categoryPath().length) {
            <button type="button" (click)="goToParentCategory()" class="border border-[var(--color-border)] px-3 py-2 text-xs font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface)]">بازگشت</button>
          }
        </div>
        @if (categoryPath().length) {
          <nav class="mt-4 flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]" aria-label="مسیر دسته‌بندی">
            <button type="button" (click)="goToRoot()" class="font-semibold text-[var(--color-primary)] hover:underline">همه دسته‌ها</button>
            @for (item of categoryPath(); track item.id; let i = $index) {
              <span class="text-slate-300">/</span>
              @if (i === categoryPath().length - 1) { <span class="font-semibold text-[var(--color-heading)]">{{ item.name }}</span> }
              @else { <button type="button" (click)="goToPath(i)" class="text-[var(--color-primary)] hover:underline">{{ item.name }}</button> }
            }
          </nav>
        }
        @if (visibleCategories().length) {
          <div #categoryCarousel class="mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3" aria-label="کاروسل دسته‌بندی‌ها">
            @for (category of visibleCategories(); track category.id) {
              <button type="button" (click)="selectCategory(category)" class="group w-36 shrink-0 snap-start overflow-hidden border border-[var(--color-border)] bg-[var(--color-card-background)] text-start transition hover:border-[var(--color-primary)] sm:w-44">
                <div class="aspect-[4/3] overflow-hidden bg-[var(--color-surface)]">
                  @if (category.imageMediaId) { <img [src]="api.imageUrl(category.imageMediaId, true)" [alt]="category.imageAlt || category.name" loading="lazy" decoding="async" class="h-full w-full object-cover transition duration-300 group-hover:scale-105"> }
                  @else { <div class="flex h-full w-full items-center justify-center bg-[var(--color-surface)] text-4xl text-[var(--color-text-muted)]" aria-hidden="true"><app-icon name="image" size="28" /></div> }
                </div>
                <div class="p-3">
                  <span class="block truncate text-sm font-bold text-[var(--color-heading)] group-hover:text-[var(--color-primary)]">{{ category.name }}</span>
                  <span class="mt-1 block text-xs text-[var(--color-text-muted)]">{{ category.children.length ? category.children.length.toLocaleString('fa-IR') + ' زیر‌دسته' : 'مشاهده محصولات' }}</span>
                </div>
              </button>
            }
          </div>
          @if (visibleCategories().length > 1) {
            <div class="mt-2 flex justify-end gap-2">
              <button type="button" (click)="scrollCategories(categoryCarousel, -1)" class="flex size-9 items-center justify-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface)]" aria-label="دسته‌های قبلی"><app-icon name="chevron-right" size="18" /></button>
              <button type="button" (click)="scrollCategories(categoryCarousel, 1)" class="flex size-9 items-center justify-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface)]" aria-label="دسته‌های بعدی"><app-icon name="chevron-left" size="18" /></button>
            </div>
          }
        } @else {
          <p class="mt-4 border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text-muted)]">{{ categoryPath().length ? 'این دسته زیر‌دسته‌ای ندارد؛ محصولات آن در ادامه نمایش داده می‌شوند.' : 'دسته‌بندی فعالی برای نمایش وجود ندارد.' }}</p>
        }
      </section>

      <form [formGroup]="filters" (ngSubmit)="applyFilters()" class="products-filter-panel mb-6 grid gap-3 border border-[var(--color-border)] bg-[var(--color-card-background)] p-4 sm:grid-cols-2 lg:grid-cols-6">
        <label class="text-xs font-semibold text-[var(--color-text-muted)] lg:col-span-2">جست‌وجو
          <input formControlName="search" placeholder="نام محصول، برند یا SKU..." class="mt-2 h-11 w-full rounded-[4px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-normal text-[var(--color-text)]">
        </label>
        <label class="text-xs font-semibold text-[var(--color-text-muted)]">برند
          <select formControlName="brand" class="mt-2 h-11 w-full rounded-[4px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-normal text-[var(--color-text)]">
            <option value="">همه برندها</option>
            @for (brand of brands(); track brand.id) { <option [value]="brand.slug">{{ brand.name }}</option> }
          </select>
        </label>
        <div class="text-xs font-semibold text-[var(--color-text-muted)] lg:col-span-2">
          <div class="flex items-center justify-between gap-2"><span>محدوده قیمت</span><span class="font-bold text-[var(--color-heading)]">{{ (filters.controls.minPrice.value ?? 0).toLocaleString('fa-IR') }} تا {{ (filters.controls.maxPrice.value ?? priceLimit()).toLocaleString('fa-IR') }} تومان</span></div>
          <div class="price-range mt-3">
            <div class="price-range__track" [style.--range-start]="(100 - maxPricePercent()) + '%'" [style.--range-end]="(100 - minPricePercent()) + '%'"></div>
            <input type="range" [min]="priceFloor()" [max]="priceLimit()" step="10000" formControlName="minPrice" (input)="normalizePriceRange('min')" aria-label="حداقل قیمت" class="price-range__input price-range__input--min">
            <input type="range" [min]="priceFloor()" [max]="priceLimit()" step="10000" formControlName="maxPrice" (input)="normalizePriceRange('max')" aria-label="حداکثر قیمت" class="price-range__input price-range__input--max">
          </div>
          <div class="mt-1 flex justify-between text-[10px] font-normal text-[var(--color-text-muted)]"><span>{{ priceFloor().toLocaleString('fa-IR') }} تومان</span><span>{{ priceLimit().toLocaleString('fa-IR') }} تومان</span></div>
        </div>
        <label class="text-xs font-semibold text-[var(--color-text-muted)]">مرتب‌سازی
          <select formControlName="sort" class="mt-2 h-11 w-full rounded-[4px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-normal text-[var(--color-text)]">
            <option value="newest">جدیدترین</option><option value="oldest">قدیمی‌ترین</option><option value="price_asc">ارزان‌ترین</option><option value="price_desc">گران‌ترین</option><option value="name">نام محصول</option>
          </select>
        </label>
        @if (filterError()) { <p role="alert" class="text-xs text-rose-600 sm:col-span-2 lg:col-span-6">{{ filterError() }}</p> }
        <div class="flex gap-2 sm:col-span-2 lg:col-span-6">
          <button type="submit" [disabled]="loading()" class="h-10 rounded-[4px] bg-[var(--color-primary)] px-5 text-xs font-bold text-[var(--color-on-primary)] disabled:opacity-50">اعمال فیلتر</button>
          <button type="button" (click)="clearFilters()" [disabled]="loading()" class="h-10 rounded-[4px] border border-[var(--color-border)] px-4 text-xs font-semibold text-[var(--color-text)] disabled:opacity-50">پاک‌کردن</button>
        </div>
      </form>

      @if (filterOptions()?.attributes?.length) {
        <details class="attribute-filter mb-6" open>
          <summary class="attribute-filter__summary">
            <span class="attribute-filter__summary-icon"><app-icon name="sliders-horizontal" size="18" /></span>
            <span class="min-w-0 flex-1">
              <strong>فیلتر بر اساس ویژگی‌ها</strong>
              <small>ویژگی‌های موردنظر را انتخاب کنید تا محصولات دقیق‌تر نمایش داده شوند.</small>
            </span>
            @if (selectedAttributeFilters().length) {
              <span class="attribute-filter__selected-count">{{ selectedAttributeFilters().length.toLocaleString('fa-IR') }} انتخاب</span>
            }
            <span class="attribute-filter__chevron"><app-icon name="chevron-down" size="18" /></span>
          </summary>
          <div class="attribute-filter__body">
            <div class="attribute-filter__toolbar">
              <span>{{ filterOptions()!.attributes.length.toLocaleString('fa-IR') }} گروه ویژگی</span>
              @if (selectedAttributeFilters().length) {
                <button type="button" (click)="clearAttributeFilters()" class="attribute-filter__clear">حذف همه انتخاب‌ها</button>
              }
            </div>
            <div class="attribute-filter__grid">
              @for (attribute of filterOptions()!.attributes; track attribute.code) {
                <fieldset class="attribute-filter__group">
                  <legend>
                    <span>{{ attribute.name }}</span>
                    <span class="attribute-filter__group-count">{{ attribute.values.length.toLocaleString('fa-IR') }} گزینه</span>
                  </legend>
                  <div class="attribute-filter__options">
                    @for (option of attribute.values; track option.value) {
                      <label class="attribute-filter__option" [class.attribute-filter__option--selected]="isAttributeSelected(attribute.code,option.value)" [class.attribute-filter__option--color]="attribute.isColor">
                        <input type="checkbox" [checked]="isAttributeSelected(attribute.code,option.value)" (change)="toggleAttributeFilter(attribute.code,option.value,$any($event.target).checked)">
                        @if (attribute.isColor && option.colorCode) {
                          <span class="attribute-filter__swatch" [style.background-color]="option.colorCode"></span>
                        }
                        <span class="attribute-filter__option-name">{{ option.value }}</span>
                        <span class="attribute-filter__option-count">{{ option.count.toLocaleString('fa-IR') }}</span>
                      </label>
                    }
                  </div>
                </fieldset>
              }
            </div>
          </div>
        </details>
      }

      @if (error()) { <div role="alert" class="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{{ error() }}</div> }
      @if (loading()) {
        <div class="products-results-grid" aria-label="در حال بارگذاری محصولات">@for (item of skeletons; track item) { <div class="products-card-skeleton"></div> }</div>
      } @else if (products().length) {
        <div class="products-results-toolbar">
          <p><strong>{{ totalCount().toLocaleString('fa-IR') }}</strong> محصول پیدا شد</p>
          <span>نمایش {{ products().length.toLocaleString('fa-IR') }} محصول در این صفحه</span>
        </div>
        <div class="products-results-grid">
          @for (product of products(); track product.id) {
            <a [routerLink]="['/products', product.slug]" class="products-card group">
              <div class="products-card__media">
                @if (product.imageMediaId) {
                  <img [src]="imageUrl(product.imageMediaId)" [alt]="product.imageAlt || product.name" loading="lazy" decoding="async">
                } @else {
                  <div class="products-card__placeholder" aria-hidden="true"><app-icon name="image" size="34" /></div>
                }
                <span class="products-card__availability" [class.products-card__availability--unavailable]="!product.inStock">
                  <span></span>{{ product.inStock ? 'موجود' : 'ناموجود' }}
                </span>
                <span class="products-card__view" aria-hidden="true">مشاهده محصول <app-icon name="arrow-left" size="15" /></span>
              </div>
              <div class="products-card__content">
                @if (product.brandName) { <p class="products-card__brand">{{ product.brandName }}</p> }
                <h2>{{ product.name }}</h2>
                <div class="products-card__bottom">
                  <span class="products-card__price">{{ priceRange(product) }}</span>
                  <span class="products-card__detail">جزئیات و مشخصات <app-icon name="chevron-left" size="14" /></span>
                </div>
              </div>
            </a>
          }
        </div>
        <nav class="products-pagination" aria-label="صفحه‌بندی محصولات">
          <span>{{ totalCount().toLocaleString('fa-IR') }} محصول · صفحه {{ page().toLocaleString('fa-IR') }} از {{ totalPages().toLocaleString('fa-IR') }}</span>
          <div>
            <button type="button" (click)="changePage(page()-1)" [disabled]="page() <= 1 || loading()" aria-label="صفحه قبل"><app-icon name="chevron-right" size="18" /></button>
            <button type="button" (click)="changePage(page()+1)" [disabled]="page() >= totalPages() || loading()" aria-label="صفحه بعد"><app-icon name="chevron-left" size="18" /></button>
          </div>
        </nav>
      } @else {
        <div class="products-empty-state">
          <span><app-icon name="search-x" size="30" /></span>
          <h2>محصولی با این مشخصات پیدا نشد</h2>
          <p>می‌توانید فیلترها را تغییر دهید یا همه محصولات را دوباره ببینید.</p>
          <button type="button" (click)="clearFilters()">نمایش همه محصولات</button>
        </div>
      }
    </section>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .products-categories-panel {
      position: relative;
      overflow: hidden;
      border-radius: 8px;
      box-shadow: 0 5px 20px color-mix(in srgb, var(--color-shadow) 24%, transparent);
    }
    .products-categories-panel > div:first-child h2 {
      font-size: .95rem;
      font-weight: 850;
      letter-spacing: -.015em;
    }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] {
      scrollbar-width: thin;
      scrollbar-color: var(--color-border) transparent;
    }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button {
      width: clamp(9rem, 16vw, 11rem);
      border-radius: 6px;
      transition: border-color .2s ease, box-shadow .2s ease, transform .2s ease;
    }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button:hover {
      box-shadow: 0 8px 20px color-mix(in srgb, var(--color-shadow) 28%, transparent);
      transform: translateY(-2px);
    }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button > div:first-child {
      aspect-ratio: 5 / 3;
    }
    .products-filter-panel {
      align-items: end;
      border-radius: 8px;
      box-shadow: 0 5px 20px color-mix(in srgb, var(--color-shadow) 22%, transparent);
    }
    .products-filter-panel label,
    .products-filter-panel > div.text-xs {
      min-width: 0;
      line-height: 1.8;
    }
    .products-filter-panel input:not([type="range"]):not([type="checkbox"]),
    .products-filter-panel select {
      outline: none;
      transition: border-color .18s ease, box-shadow .18s ease, background-color .18s ease;
    }
    .products-filter-panel input:not([type="range"]):not([type="checkbox"]):focus,
    .products-filter-panel select:focus {
      border-color: var(--color-primary);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 13%, transparent);
    }
    .products-filter-panel button {
      transition: background-color .18s ease, border-color .18s ease, color .18s ease, transform .18s ease;
    }
    .products-filter-panel button:hover:not(:disabled) {
      transform: translateY(-1px);
    }
    .products-results-toolbar {
      padding: .8rem 0;
      border-bottom: 1px solid var(--color-border);
    }
    .products-page-heading {
      padding-inline: .25rem;
      border-bottom-color: color-mix(in srgb, var(--color-border) 80%, transparent);
    }
    .products-page-heading__count {
      border-radius: 6px;
      color: var(--color-heading);
      font-weight: 750;
    }
    @media (max-width: 640px) {
      .products-categories-panel { padding: .9rem; }
      .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] { gap: .65rem; }
      .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button { width: 8.75rem; }
      .products-filter-panel { padding: .9rem; }
      .products-results-toolbar { align-items: flex-start; flex-direction: column; gap: .25rem; }
    }
    .attribute-filter {
      overflow: hidden;
      border: 1px solid var(--color-border);
      border-radius: 1rem;
      background: var(--color-card-background);
      box-shadow: 0 8px 24px var(--color-shadow);
    }
    .attribute-filter__summary {
      display: flex;
      align-items: center;
      gap: .85rem;
      min-height: 4.5rem;
      padding: 1rem 1.15rem;
      cursor: pointer;
      list-style: none;
      color: var(--color-heading);
      transition: background-color .2s ease;
    }
    .attribute-filter__summary::-webkit-details-marker { display: none; }
    .attribute-filter__summary:hover { background: var(--color-surface); }
    .attribute-filter__summary-icon {
      display: grid;
      width: 2.5rem;
      height: 2.5rem;
      flex: 0 0 auto;
      place-items: center;
      border: 1px solid color-mix(in srgb, var(--color-primary) 24%, transparent);
      border-radius: .8rem;
      background: color-mix(in srgb, var(--color-primary) 9%, var(--color-card-background));
      color: var(--color-primary);
    }
    .attribute-filter__summary strong { display: block; font-size: .9rem; font-weight: 800; }
    .attribute-filter__summary small { display: block; margin-top: .2rem; color: var(--color-text-muted); font-size: .7rem; font-weight: 400; line-height: 1.7; }
    .attribute-filter__selected-count {
      flex: 0 0 auto;
      border-radius: 999px;
      background: color-mix(in srgb, var(--color-primary) 11%, var(--color-card-background));
      padding: .35rem .7rem;
      color: var(--color-primary);
      font-size: .68rem;
      font-weight: 800;
    }
    .attribute-filter__chevron { display: grid; flex: 0 0 auto; color: var(--color-text-muted); transition: transform .2s ease; }
    .attribute-filter[open] .attribute-filter__chevron { transform: rotate(180deg); }
    .attribute-filter__body { border-top: 1px solid var(--color-border); padding: 1rem; }
    .attribute-filter__toolbar { display: flex; align-items: center; justify-content: space-between; gap: .75rem; margin-bottom: .9rem; color: var(--color-text-muted); font-size: .7rem; }
    .attribute-filter__clear { color: var(--color-primary); font-size: .7rem; font-weight: 700; }
    .attribute-filter__clear:hover { text-decoration: underline; }
    .attribute-filter__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .85rem; }
    .attribute-filter__group { min-width: 0; border: 1px solid var(--color-border); border-radius: .85rem; padding: .9rem; background: var(--color-card-background); }
    .attribute-filter__group legend { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: .5rem; color: var(--color-heading); font-size: .76rem; font-weight: 800; }
    .attribute-filter__group-count { flex: 0 0 auto; border-radius: 999px; background: var(--color-surface); padding: .2rem .5rem; color: var(--color-text-muted); font-size: .62rem; font-weight: 500; }
    .attribute-filter__options { display: flex; flex-wrap: wrap; gap: .45rem; margin-top: .8rem; }
    .attribute-filter__option { display: inline-flex; min-height: 2.2rem; max-width: 100%; align-items: center; gap: .45rem; border: 1px solid var(--color-border); border-radius: .65rem; background: var(--color-surface); padding: .4rem .6rem; color: var(--color-text); cursor: pointer; transition: border-color .15s ease, background-color .15s ease, color .15s ease, box-shadow .15s ease; }
    .attribute-filter__option:hover { border-color: color-mix(in srgb, var(--color-primary) 55%, var(--color-border)); }
    .attribute-filter__option--selected { border-color: var(--color-primary); background: color-mix(in srgb, var(--color-primary) 9%, var(--color-card-background)); color: var(--color-heading); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-primary) 18%, transparent); }
    .attribute-filter__option input { width: .9rem; height: .9rem; flex: 0 0 auto; accent-color: var(--color-primary); cursor: pointer; }
    .attribute-filter__option-name { overflow: hidden; font-size: .68rem; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
    .attribute-filter__option-count { flex: 0 0 auto; color: var(--color-text-muted); font-size: .6rem; }
    .attribute-filter__swatch { width: 1rem; height: 1rem; flex: 0 0 auto; border: 1px solid var(--color-border); border-radius: 999px; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-card-background) 20%, transparent); }
    @media (max-width: 900px) { .attribute-filter__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 560px) {
      .attribute-filter__summary { gap: .6rem; padding: .85rem; }
      .attribute-filter__summary-icon { width: 2.2rem; height: 2.2rem; }
      .attribute-filter__summary small { max-width: 15rem; }
      .attribute-filter__selected-count { font-size: .6rem; padding: .3rem .5rem; }
      .attribute-filter__body { padding: .75rem; }
      .attribute-filter__grid { grid-template-columns: minmax(0, 1fr); gap: .65rem; }
      .attribute-filter__group { padding: .8rem; }
    }

    .products-page-heading, .blog-page-heading {
      box-sizing: border-box;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 1.25rem;
      min-width: 0;
      margin: 0 0 1.5rem;
      padding: 1.25rem 1rem 1.4rem;
      border-bottom: 1px solid var(--color-border);
    }
    .products-page-heading > div, .blog-page-heading > div { min-width: 0; }
    .products-page-heading__eyebrow, .blog-page-heading__eyebrow {
      margin: 0 0 .4rem;
      color: var(--color-primary);
      font-size: .7rem;
      font-weight: 700;
      line-height: 1.7;
    }
    .products-page-heading h1, .blog-page-heading h1 {
      margin: 0;
      color: var(--color-heading);
      font-size: clamp(1.4rem, 2.5vw, 1.8rem);
      font-weight: 800;
      line-height: 1.5;
    }
    .products-page-heading > div > p:last-child, .blog-page-heading > div > p:last-child {
      max-width: 46rem;
      margin: .55rem 0 0;
      color: var(--color-text-muted);
      font-size: .82rem;
      line-height: 1.9;
    }
    .products-page-heading__count, .blog-page-heading__count {
      align-self: center;
      flex: 0 0 auto;
      color: var(--color-text-muted);
      font-size: .72rem;
      line-height: 1.8;
      white-space: nowrap;
      padding: .45rem .75rem;
      border: 1px solid var(--color-border);
      background: var(--color-card-background);
    }
    @media (max-width: 520px) {
      .products-page-heading, .blog-page-heading {
        grid-template-columns: minmax(0, 1fr);
        gap: .65rem;
        padding: 1rem .75rem 1.1rem;
      }
      .products-page-heading__count, .blog-page-heading__count {
        justify-self: start;
        align-self: start;
      }
      .products-page-heading > div > p:last-child, .blog-page-heading > div > p:last-child {
        max-width: none;
      }
    }

    .products-results-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin: 0 0 .9rem;
      color: var(--color-text-muted);
      font-size: .72rem;
    }
    .products-results-toolbar strong { color: var(--color-heading); font-weight: 850; }
    .products-results-toolbar > span { font-size: .66rem; }
    .products-results-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: .9rem;
    }
    .products-card {
      display: flex;
      min-width: 0;
      flex-direction: column;
      overflow: hidden;
      border: 1px solid var(--color-card-border);
      background: var(--color-card-background);
      color: var(--color-text);
      transition: border-color .22s ease, box-shadow .22s ease, transform .22s ease;
    }
    .products-card:hover {
      border-color: var(--color-primary);
      box-shadow: 0 13px 30px color-mix(in srgb, var(--color-shadow) 55%, transparent);
      transform: translateY(-3px);
    }
    .products-card:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: 3px;
    }
    .products-card__media {
      position: relative;
      display: grid;
      aspect-ratio: 1 / .92;
      place-items: center;
      overflow: hidden;
      margin: .55rem .55rem 0;
      background: var(--color-surface-alt);
    }
    .products-card__media > img {
      width: 100%;
      height: 100%;
      padding: .8rem;
      object-fit: contain;
      transition: transform .32s cubic-bezier(.2,.7,.2,1);
    }
    .products-card:hover .products-card__media > img { transform: scale(1.045); }
    .products-card__placeholder {
      display: grid;
      width: 100%;
      height: 100%;
      place-items: center;
      color: var(--color-text-muted);
    }
    .products-card__availability {
      position: absolute;
      inset-block-start: .65rem;
      inset-inline-start: .65rem;
      display: inline-flex;
      align-items: center;
      gap: .35rem;
      border: 1px solid color-mix(in srgb, var(--color-success) 25%, transparent);
      background: var(--color-card-background);
      padding: .3rem .5rem;
      color: var(--color-success);
      font-size: .62rem;
      font-weight: 750;
    }
    .products-card__availability > span {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }
    .products-card__availability--unavailable {
      border-color: var(--color-border);
      color: var(--color-text-muted);
    }
    .products-card__view {
      position: absolute;
      inset-inline: .65rem;
      inset-block-end: .65rem;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: .35rem;
      min-height: 2.2rem;
      background: color-mix(in srgb, var(--color-card-background) 94%, transparent);
      color: var(--color-primary);
      font-size: .68rem;
      font-weight: 800;
      opacity: 0;
      transform: translateY(5px);
      transition: opacity .2s ease, transform .2s ease;
    }
    .products-card:hover .products-card__view,
    .products-card:focus-visible .products-card__view { opacity: 1; transform: translateY(0); }
    .products-card__content {
      display: flex;
      min-height: 9.2rem;
      flex: 1;
      flex-direction: column;
      padding: .9rem .9rem .8rem;
    }
    .products-card__brand {
      overflow: hidden;
      margin: 0 0 .3rem;
      color: var(--color-primary);
      font-size: .66rem;
      font-weight: 800;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .products-card__content h2 {
      display: -webkit-box;
      min-height: 3.2rem;
      overflow: hidden;
      margin: 0;
      color: var(--color-heading);
      font-size: .82rem;
      font-weight: 800;
      line-height: 1.95;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }
    .products-card__bottom {
      display: flex;
      align-items: end;
      justify-content: space-between;
      gap: .5rem;
      margin-top: auto;
      padding-top: .75rem;
      border-top: 1px solid var(--color-border);
    }
    .products-card__price {
      color: var(--color-price);
      font-size: .76rem;
      font-weight: 850;
      line-height: 1.8;
      font-variant-numeric: tabular-nums;
    }
    .products-card__detail {
      display: inline-flex;
      flex: 0 0 auto;
      align-items: center;
      gap: .15rem;
      color: var(--color-text-muted);
      font-size: .6rem;
      white-space: nowrap;
      transition: color .2s ease;
    }
    .products-card:hover .products-card__detail { color: var(--color-primary); }
    .products-card-skeleton {
      min-height: 19rem;
      border: 1px solid var(--color-card-border);
      background: linear-gradient(110deg, var(--color-surface) 8%, var(--color-surface-alt) 18%, var(--color-surface) 33%);
      background-size: 220% 100%;
      animation: products-card-shimmer 1.35s linear infinite;
    }
    @keyframes products-card-shimmer { to { background-position-x: -220%; } }
    .products-pagination {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-top: 1.5rem;
      border: 1px solid var(--color-border);
      background: var(--color-card-background);
      padding: .7rem .85rem;
      color: var(--color-text-muted);
      font-size: .7rem;
    }
    .products-pagination > div { display: flex; gap: .45rem; }
    .products-pagination button {
      display: grid;
      width: 2.35rem;
      height: 2.35rem;
      place-items: center;
      border: 1px solid var(--color-border);
      color: var(--color-text);
      transition: border-color .2s ease, background-color .2s ease, color .2s ease;
    }
    .products-pagination button:hover:not(:disabled) {
      border-color: var(--color-primary);
      background: var(--color-primary);
      color: var(--color-on-primary);
    }
    .products-pagination button:disabled { cursor: not-allowed; opacity: .35; }
    .products-empty-state {
      display: flex;
      min-height: 16rem;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      border: 1px dashed var(--color-border);
      background: var(--color-surface-alt);
      padding: 2rem 1rem;
      text-align: center;
    }
    .products-empty-state > span {
      display: grid;
      width: 3.5rem;
      height: 3.5rem;
      place-items: center;
      border: 1px solid var(--color-border);
      background: var(--color-card-background);
      color: var(--color-primary);
    }
    .products-empty-state h2 { margin-top: 1rem; color: var(--color-heading); font-size: .95rem; font-weight: 850; }
    .products-empty-state p { margin-top: .35rem; color: var(--color-text-muted); font-size: .75rem; }
    .products-empty-state button {
      min-height: 2.5rem;
      margin-top: 1.1rem;
      border: 1px solid var(--color-primary);
      background: var(--color-primary);
      padding: 0 1rem;
      color: var(--color-on-primary);
      font-size: .72rem;
      font-weight: 800;
      transition: opacity .2s ease;
    }
    .products-empty-state button:hover { opacity: .88; }
    @media (max-width: 1000px) {
      .products-results-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 760px) {
      .products-results-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .65rem; }
      .products-card__content { min-height: 8.8rem; padding: .75rem; }
      .products-card__bottom { align-items: flex-start; flex-direction: column; gap: .3rem; }
      .products-card__price { font-size: .7rem; }
      .products-card__view { display: none; }
    }
    @media (max-width: 380px) {
      .products-results-grid { gap: .5rem; }
      .products-card__media { margin: .4rem .4rem 0; }
      .products-card__content { padding: .65rem; }
      .products-card__content h2 { font-size: .75rem; }
      .products-card__availability { inset-block-start: .45rem; inset-inline-start: .45rem; font-size: .56rem; }
    }
    @media (prefers-reduced-motion: reduce) {
      .products-card, .products-card__media > img, .products-card__view,
      .products-pagination button, .products-empty-state button { transition: none !important; }
      .products-card:hover { transform: none; }
      .products-card-skeleton { animation: none; }
    }



    .products-page-heading { display:flex; align-items:end; justify-content:space-between; gap:1.5rem; margin:0 0 2.4rem; padding:0 0 1.45rem; border-bottom:1px solid var(--color-border); }
    .products-page-heading__eyebrow { display:flex; align-items:center; gap:.5rem; margin:0 0 .45rem; color:var(--color-primary); font-size:.7rem; font-weight:800; }
    .products-page-heading__eyebrow::before { width:7px; height:7px; border-radius:50%; background:var(--color-primary); content:""; }
    .products-page-heading h1 { margin:0; color:var(--color-heading); font-size:clamp(1.7rem,3vw,2.25rem); font-weight:850; line-height:1.5; letter-spacing:-.04em; }
    .products-page-heading > div > p:last-child { max-width:42rem; margin:.5rem 0 0; color:var(--color-text-muted); font-size:.82rem; line-height:2; }
    .products-page-heading__count { display:inline-flex; flex:0 0 auto; align-items:center; min-height:2.4rem; border:1px solid var(--color-border); border-radius:4px; background:var(--color-surface-alt); padding:.4rem .8rem; color:var(--color-text-muted); font-size:.7rem; font-weight:750; }
    .products-categories-panel { position:relative; overflow:hidden; margin-bottom:2.8rem; border:0; border-radius:0; background:transparent; padding:0; box-shadow:none; }
    .products-categories-panel > div:first-child { align-items:end; margin-bottom:1rem; }
    .products-categories-panel > div:first-child h2 { color:var(--color-heading); font-size:clamp(1.35rem,2.4vw,1.8rem); font-weight:850; letter-spacing:-.035em; }
    .products-categories-panel > div:first-child p { color:var(--color-text-muted); font-size:.75rem; }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] { gap:.8rem; padding:.1rem .1rem .8rem; scrollbar-width:thin; scrollbar-color:var(--color-border) transparent; }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button { width:clamp(9.5rem,16vw,12rem); border:1px solid var(--color-card-border); border-radius:6px; background:var(--color-card-background); box-shadow:0 5px 18px color-mix(in srgb,var(--color-shadow) 30%,transparent); transition:transform .22s ease,border-color .22s ease,box-shadow .22s ease; }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button:hover { border-color:var(--color-primary); box-shadow:0 13px 28px color-mix(in srgb,var(--color-shadow) 58%,transparent); transform:translateY(-4px); }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button > div:first-child { aspect-ratio:1.35/1; background:var(--color-surface-alt); }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button > div:first-child img { object-fit:contain; padding:.35rem; transition:transform .3s ease; }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button:hover > div:first-child img { transform:scale(1.045); }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button > div:last-child { padding:.7rem .75rem .8rem; }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button > div:last-child > span:first-child { color:var(--color-heading); font-size:.76rem; font-weight:800; }
    .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button > div:last-child > span:last-child { margin-top:.25rem; color:var(--color-text-muted); font-size:.62rem; }
    .products-filter-panel { display:grid; grid-template-columns:minmax(180px,1.35fr) minmax(130px,.75fr) minmax(190px,1.15fr) minmax(130px,.75fr); align-items:end; gap:.9rem; margin-bottom:1.15rem; border:1px solid var(--color-border); border-radius:7px; background:var(--color-surface); padding:1.15rem; box-shadow:0 6px 22px color-mix(in srgb,var(--color-shadow) 22%,transparent); }
    .products-filter-panel label,.products-filter-panel > div.text-xs { min-width:0; color:var(--color-heading); font-size:.68rem; font-weight:750; }
    .products-filter-panel input:not([type=range]),.products-filter-panel select { border-radius:4px; background:var(--color-card-background); transition:border-color .18s ease,box-shadow .18s ease; }
    .products-filter-panel input:focus,.products-filter-panel select:focus { border-color:var(--color-primary); outline:0; box-shadow:0 0 0 3px color-mix(in srgb,var(--color-primary) 12%,transparent); }
    .products-filter-panel > div.flex { grid-column:1/-1; justify-content:flex-start; margin-top:.1rem; }
    .products-filter-panel > div.flex button { min-width:7rem; border-radius:4px; transition:transform .18s ease,background-color .18s ease,border-color .18s ease; }
    .products-filter-panel > div.flex button:hover:not(:disabled) { transform:translateY(-1px); }
    .products-filter-panel > div.flex button[type=button] { background:var(--color-card-background); }
    .price-range__track { border-radius:3px; }
    .attribute-filter { overflow:hidden; margin-bottom:2rem; border:1px solid var(--color-border); border-radius:7px; background:var(--color-card-background); box-shadow:0 5px 18px color-mix(in srgb,var(--color-shadow) 18%,transparent); }
    .attribute-filter__summary { min-height:4rem; padding:.8rem 1rem; }
    .attribute-filter__summary-icon { width:2.2rem; height:2.2rem; border-radius:5px; background:var(--color-surface-alt); color:var(--color-primary); }
    .attribute-filter__summary strong { color:var(--color-heading); font-size:.78rem; }
    .attribute-filter__summary small { color:var(--color-text-muted); font-size:.65rem; }
    .attribute-filter__body { border-top:1px solid var(--color-border); padding:1rem; }
    .attribute-filter__grid { grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:.8rem; }
    .attribute-filter__group { border:1px solid var(--color-card-border); border-radius:5px; background:var(--color-surface); padding:.8rem; }
    .attribute-filter__option { min-height:2rem; border-radius:3px; }
    .attribute-filter__option--selected { background:var(--color-surface-alt); }
    .products-results-toolbar { display:flex; align-items:end; justify-content:space-between; gap:1rem; margin:0 0 1rem; padding:0 0 .85rem; border-bottom:1px solid var(--color-border); color:var(--color-text-muted); }
    .products-results-toolbar p { color:var(--color-text-muted); font-size:.75rem; }
    .products-results-toolbar p strong { color:var(--color-heading); font-size:1.05rem; font-weight:850; }
    .products-results-toolbar > span { font-size:.68rem; }
    .products-results-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:.85rem; }
    .products-card { display:flex; min-width:0; flex-direction:column; overflow:hidden; border:1px solid var(--color-card-border); border-radius:5px; background:var(--color-card-background); color:inherit; text-decoration:none; box-shadow:0 5px 18px color-mix(in srgb,var(--color-shadow) 30%,transparent); transition:transform .24s ease,border-color .24s ease,box-shadow .24s ease; }
    .products-card:hover { border-color:var(--color-primary); box-shadow:0 15px 32px color-mix(in srgb,var(--color-shadow) 65%,transparent); transform:translateY(-4px); }
    .products-card__media { position:relative; display:grid; aspect-ratio:1/.88; place-items:center; overflow:hidden; margin:.55rem .55rem 0; background:var(--color-surface-alt); }
    .products-card__media > img { width:100%; height:100%; padding:.65rem; object-fit:contain; mix-blend-mode:multiply; transition:transform .35s cubic-bezier(.2,.7,.2,1); }
    .products-card:hover .products-card__media > img { transform:scale(1.055); }
    .products-card__availability { inset-block-start:.65rem; inset-inline-start:.65rem; border:1px solid color-mix(in srgb,var(--color-success) 25%,transparent); border-radius:3px; background:var(--color-card-background); padding:.28rem .5rem; font-size:.61rem; }
    .products-card__availability--unavailable { border-color:var(--color-border); }
    .products-card__view { inset-inline:.65rem; inset-block-end:.65rem; border-radius:3px; background:color-mix(in srgb,var(--color-card-background) 94%,transparent); }
    .products-card__content { display:flex; min-height:9.2rem; flex:1; flex-direction:column; padding:.85rem .9rem .8rem; }
    .products-card__brand { margin:0 0 .35rem; color:var(--color-primary); font-size:.65rem; font-weight:750; }
    .products-card__content h2 { min-height:3.1rem; margin:0; color:var(--color-heading); font-size:.82rem; font-weight:800; line-height:1.85; }
    .products-card__bottom { align-items:center; margin-top:auto; padding-top:.8rem; border-top:1px solid var(--color-border); }
    .products-card__price { color:var(--color-price); font-size:.76rem; font-weight:850; }
    .products-card__detail { color:var(--color-text-muted); font-size:.61rem; }
    .products-card-skeleton { min-height:18rem; border:1px solid var(--color-card-border); border-radius:5px; background:linear-gradient(110deg,var(--color-surface) 8%,var(--color-surface-alt) 18%,var(--color-surface) 33%); background-size:220% 100%; animation:products-card-shimmer 1.35s linear infinite; }
    .products-pagination { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-top:1.6rem; border:0; border-top:1px solid var(--color-border); background:transparent; padding:1rem 0; color:var(--color-text-muted); font-size:.7rem; }
    .products-pagination button { border-radius:4px; }
    .products-empty-state { min-height:15rem; border:1px dashed var(--color-border); border-radius:7px; background:var(--color-surface-alt); }
    .products-empty-state > span { border-radius:5px; }
    .products-empty-state button { border-radius:4px; }
    @media (max-width:1000px) { .products-results-grid { grid-template-columns:repeat(3,minmax(0,1fr)); } .products-filter-panel { grid-template-columns:repeat(2,minmax(0,1fr)); } }
    @media (max-width:640px) {
      .products-page-heading { align-items:flex-start; flex-direction:column; gap:.75rem; margin-bottom:2rem; }
      .products-categories-panel { margin-bottom:2.1rem; }
      .products-categories-panel > div:first-child { align-items:flex-start; }
      .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] { gap:.6rem; }
      .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button { width:9.4rem; }
      .products-filter-panel { grid-template-columns:minmax(0,1fr); gap:.75rem; padding:.9rem; }
      .products-filter-panel > div.flex { grid-column:1; }
      .products-filter-panel > div.flex button { flex:1; }
      .attribute-filter__grid { grid-template-columns:minmax(0,1fr); }
      .products-results-toolbar { align-items:flex-start; flex-direction:column; gap:.35rem; }
      .products-results-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.6rem; }
      .products-card__content { min-height:8.7rem; padding:.7rem; }
      .products-card__bottom { align-items:flex-start; flex-direction:column; gap:.35rem; }
      .products-card__price { font-size:.7rem; }
      .products-card__detail { display:none; }
    }
    @media (prefers-reduced-motion:reduce) {
      .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button,.products-card,.products-card__media > img,.products-filter-panel button { transition:none !important; }
      .products-categories-panel [aria-label="کاروسل دسته‌بندی‌ها"] > button:hover,.products-card:hover,.products-filter-panel button:hover { transform:none; }
      .products-card-skeleton { animation:none; }
    }
`],
})
export class StoreProductsPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly editMode = signal(false);
  protected readonly savingStaticPage = signal(false);
  private readonly api = inject(StoreApiService);
  protected readonly staticPage = signal<StorefrontCopyState | null>(null);
  protected readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    category: new FormControl('', { nonNullable: true }),
    brand: new FormControl('', { nonNullable: true }),
    sort: new FormControl('newest', { nonNullable: true }),
    minPrice: new FormControl<number>(0, { nonNullable: true }),
    maxPrice: new FormControl<number>(100000000, { nonNullable: true }),
  });
  protected readonly products = signal<StoreProductListItem[]>([]);
  protected readonly categories = signal<StoreCategory[]>([]);
  protected readonly brands = signal<StoreBrand[]>([]);
  protected readonly filterOptions = signal<StoreFilters | null>(null);
  protected readonly selectedAttributeFilters = signal<string[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly filterError = signal('');
  protected readonly page = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly totalCount = signal(0);
  protected readonly skeletons = [1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly categoryPath = signal<StoreCategory[]>([]);

  constructor() {
    this.editMode.set(false);
    this.api.getCategories().subscribe({
      next: items => {
        this.categories.set(items);
        this.categoryPath.set(this.findCategoryPath(items, this.filters.controls.category.value));
      },
      error: () => undefined,
    });
    this.api.getBrands().subscribe({ next: items => this.brands.set(items), error: () => undefined });
    this.route.queryParamMap.subscribe(params => {
      const minPrice = params.get('minPrice');
      const maxPrice = params.get('maxPrice');
      const page = Number(params.get('page') ?? 1);
      this.filters.patchValue({
        search: params.get('search') ?? '',
        category: params.get('category') ?? '',
        brand: params.get('brand') ?? '',
        sort: params.get('sort') ?? 'newest',
        minPrice: minPrice === null ? this.priceFloor() : Math.max(0, Number(minPrice) || 0),
        maxPrice: maxPrice === null ? this.priceLimit() : Math.max(0, Number(maxPrice) || 0),
      }, { emitEvent: false });
      if (minPrice !== null || maxPrice !== null) {
        this.filters.controls.minPrice.markAsDirty();
        this.filters.controls.maxPrice.markAsDirty();
      } else {
        this.filters.controls.minPrice.markAsPristine();
        this.filters.controls.maxPrice.markAsPristine();
      }
      this.selectedAttributeFilters.set(params.getAll('attr'));
      this.page.set(Number.isInteger(page) && page > 0 ? page : 1);
      this.categoryPath.set(this.findCategoryPath(this.categories(), this.filters.controls.category.value));
      this.filterError.set('');
      this.loadFilters();
      this.load();
    });
  }

  protected isStaticEditMode(): boolean { return this.editMode(); }

  protected stopStaticEditClick(event: Event): void {
    if (!this.isStaticEditMode()) return;
    event.preventDefault();
    event.stopPropagation();
  }

  protected updateStaticText(key: string, event: Event): void {
    if (!this.editMode()) return;
    const text = (event.target as HTMLElement).innerText;
    const current = this.staticPage();
    if (!current) return;
    const slots = current.slots.map(slot => slot.key === key ? { ...slot, text } : slot);
    if (!slots.some(slot => slot.key === key)) slots.push({ key, type: 'text', text, url: null, mediaId: null, imageUrl: null, alt: null });
    this.staticPage.set({ ...current, slots });
  }

  protected saveStaticPage(): void {}

  protected staticText(key: string, fallback: string): string {
    const value = this.staticPage()?.slots.find(slot => slot.key === key)?.text;
    return value?.trim() ? value : fallback;
  }

  protected scrollCategories(element: HTMLElement, direction: number): void {
    element.scrollBy({ left: direction * Math.max(element.clientWidth * 0.75, 220), behavior: 'smooth' });
  }
  protected visibleCategories(): StoreCategory[] {
    const path = this.categoryPath();
    return path.length ? (path[path.length - 1].children ?? []) : this.categories();
  }
  protected selectCategory(category: StoreCategory): void {
    this.filters.controls.category.setValue(category.slug);
    this.selectedAttributeFilters.set([]);
    this.page.set(1);
    this.updateUrl();
  }
  protected goToRoot(): void {
    this.categoryPath.set([]);
    this.filters.controls.category.setValue('');
    this.selectedAttributeFilters.set([]);
    this.page.set(1);
    this.updateUrl();
  }
  protected goToParentCategory(): void {
    this.categoryPath.update(path => path.slice(0, -1));
    this.filters.controls.category.setValue(this.categoryPath().at(-1)?.slug ?? '');
    this.selectedAttributeFilters.set([]);
    this.page.set(1);
    this.updateUrl();
  }
  protected goToPath(index: number): void {
    this.categoryPath.update(path => path.slice(0, index + 1));
    this.filters.controls.category.setValue(this.categoryPath().at(-1)?.slug ?? '');
    this.page.set(1);
    this.updateUrl();
  }
  private loadFilters(): void {
    this.api.getFilters(this.filters.controls.category.value || undefined).subscribe({
      next: result => {
        this.filterOptions.set(result);
        const floor = Math.max(0, result.minPrice ?? 0);
        const ceiling = Math.max(floor, result.maxPrice ?? 100000000);
        const currentMin = this.filters.controls.minPrice.pristine ? floor : this.filters.controls.minPrice.value;
        const min = Math.min(ceiling, Math.max(floor, currentMin));
        const currentMax = this.filters.controls.maxPrice.pristine ? ceiling : this.filters.controls.maxPrice.value;
        const max = Math.min(ceiling, Math.max(min, currentMax));
        this.filters.controls.minPrice.setValue(min, { emitEvent: false });
        this.filters.controls.maxPrice.setValue(max, { emitEvent: false });
      },
      error: () => this.filterOptions.set(null),
    });
  }
  protected normalizePriceRange(changed: 'min' | 'max'): void {
    const floor = this.priceFloor();
    const ceiling = this.priceLimit();
    const minControl = this.filters.controls.minPrice;
    const maxControl = this.filters.controls.maxPrice;
    const min = Math.min(ceiling, Math.max(floor, minControl.value || floor));
    const max = Math.min(ceiling, Math.max(floor, maxControl.value || floor));
    if (changed === 'min') {
      minControl.setValue(Math.min(min, max), { emitEvent: false });
      if (max < min) maxControl.setValue(min, { emitEvent: false });
    } else {
      maxControl.setValue(Math.max(max, min), { emitEvent: false });
      if (min > max) minControl.setValue(max, { emitEvent: false });
    }
  }

  protected priceFloor(): number { return Math.max(0, this.filterOptions()?.minPrice ?? 0); }
  protected priceLimit(): number { return Math.max(this.priceFloor(), this.filterOptions()?.maxPrice ?? 100000000); }
  protected isAttributeSelected(code: string, value: string): boolean { return this.selectedAttributeFilters().includes(`${code}:${value}`); }
  protected clearAttributeFilters(): void { this.selectedAttributeFilters.set([]); this.page.set(1); this.updateUrl(); }
  protected toggleAttributeFilter(code: string, value: string, checked: boolean): void {
    const key = `${code}:${value}`;
    this.selectedAttributeFilters.update(items => checked ? [...new Set([...items, key])] : items.filter(item => item !== key));
    this.page.set(1);
    this.updateUrl();
  }
  protected minPricePercent(): number { const range = this.priceLimit() - this.priceFloor(); return range > 0 ? (this.filters.controls.minPrice.value - this.priceFloor()) / range * 100 : 0; }
  protected maxPricePercent(): number { const range = this.priceLimit() - this.priceFloor(); return range > 0 ? (this.filters.controls.maxPrice.value - this.priceFloor()) / range * 100 : 100; }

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
    this.updateUrl();
  }
  protected clearFilters(): void {
    this.filters.reset({ search: '', category: '', brand: '', sort: 'newest', minPrice: this.priceFloor(), maxPrice: this.priceLimit() });
    this.filterError.set('');
    this.categoryPath.set([]);
    this.selectedAttributeFilters.set([]);
    this.page.set(1);
    this.updateUrl();
  }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.loading()) return; this.page.set(page); this.updateUrl(); }

  private findCategoryPath(categories: StoreCategory[], slug: string, parents: StoreCategory[] = []): StoreCategory[] {
    for (const category of categories) {
      const path = [...parents, category];
      if (category.slug === slug) return path;
      const nested = this.findCategoryPath(category.children ?? [], slug, path);
      if (nested.length) return nested;
    }
    return [];
  }

  private updateUrl(): void {
    const values = this.filters.getRawValue();
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: values.search.trim() || null,
        category: values.category || null,
        brand: values.brand || null,
        sort: values.sort === 'newest' ? null : values.sort,
        minPrice: values.minPrice === this.priceFloor() ? null : values.minPrice,
        maxPrice: values.maxPrice === this.priceLimit() ? null : values.maxPrice,
        attr: this.selectedAttributeFilters().length ? this.selectedAttributeFilters() : null,
        page: this.page() > 1 ? this.page() : null,
      },
    });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getProducts(this.page(), 24, { ...this.filters.getRawValue(), attributes: this.selectedAttributeFilters() }).subscribe({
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
