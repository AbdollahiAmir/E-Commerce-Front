import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { StoreApiService } from '../../../../../admin/src/app/core/store/store-api.service';
import { PagesApiService } from '../../../../../admin/src/app/core/pages/pages-api.service';
import { StaticPageContent } from '../../../../../admin/src/app/core/pages/pages.models';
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
          <p class="products-page-heading__eyebrow"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="$event.preventDefault(); $event.stopPropagation()" (blur)="updateStaticText('heading.eyebrow', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.eyebrow', 'فروشگاه') }}</span></p>
          <h1><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="$event.preventDefault(); $event.stopPropagation()" (blur)="updateStaticText('heading.title', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.title', 'محصولات') }}</span></h1>
          <p><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="$event.preventDefault(); $event.stopPropagation()" (blur)="updateStaticText('heading.description', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.description', 'محصولات را بررسی کنید، جزئیات را مقایسه کنید و انتخابی آگاهانه داشته باشید.') }}</span></p>
        </div>
        <span class="products-page-heading__count">{{ totalCount().toLocaleString('fa-IR') }} محصول</span>
      </header>

      <section class="mb-6 border border-[var(--color-border)] bg-[var(--color-card-background)] p-4 sm:p-5" aria-label="دسته‌بندی محصولات">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-bold text-[var(--color-heading)]">{{ categoryPath().length ? 'زیر‌دسته‌ها' : staticText('categories.title', 'دسته‌بندی‌های محصولات') }}</h2>
            <p class="mt-1 text-xs leading-6 text-[var(--color-text-muted)]"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="$event.preventDefault(); $event.stopPropagation()" (blur)="updateStaticText('categories.description', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('categories.description', 'برای دیدن زیر‌دسته‌ها یا محدود کردن محصولات، یک دسته را انتخاب کنید.') }}</span></p>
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
              <button type="button" (click)="scrollCategories(categoryCarousel, -1)" class="flex size-9 items-center justify-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface)]" aria-label="دسته‌های قبلی">‹</button>
              <button type="button" (click)="scrollCategories(categoryCarousel, 1)" class="flex size-9 items-center justify-center border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface)]" aria-label="دسته‌های بعدی">›</button>
            </div>
          }
        } @else {
          <p class="mt-4 border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text-muted)]">{{ categoryPath().length ? 'این دسته زیر‌دسته‌ای ندارد؛ محصولات آن در ادامه نمایش داده می‌شوند.' : 'دسته‌بندی فعالی برای نمایش وجود ندارد.' }}</p>
        }
      </section>

      <form [formGroup]="filters" (ngSubmit)="applyFilters()" class="mb-6 grid gap-3 border border-[var(--color-border)] bg-[var(--color-card-background)] p-4 sm:grid-cols-2 lg:grid-cols-6">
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
            <input type="range" [min]="priceFloor()" [max]="priceLimit()" step="10000" formControlName="minPrice" [max]="filters.controls.maxPrice.value" (input)="normalizePriceRange('min')" aria-label="حداقل قیمت" class="price-range__input">
            <input type="range" [min]="priceFloor()" [max]="priceLimit()" step="10000" formControlName="maxPrice" [min]="filters.controls.minPrice.value" (input)="normalizePriceRange('max')" aria-label="حداکثر قیمت" class="price-range__input price-range__input--max">
          </div>
          <div class="mt-2 grid grid-cols-2 gap-2">
            <label class="text-[10px] font-medium text-[var(--color-text-muted)]">حداقل قیمت
              <input type="number" formControlName="minPrice" [min]="priceFloor()" [max]="filters.controls.maxPrice.value" step="10000" (input)="normalizePriceRange('min')" class="mt-1 h-9 w-full rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-xs font-semibold text-[var(--color-text)]" inputmode="numeric">
            </label>
            <label class="text-[10px] font-medium text-[var(--color-text-muted)]">حداکثر قیمت
              <input type="number" formControlName="maxPrice" [min]="filters.controls.minPrice.value" [max]="priceLimit()" step="10000" (input)="normalizePriceRange('max')" class="mt-1 h-9 w-full rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-xs font-semibold text-[var(--color-text)]" inputmode="numeric">
            </label>
          </div>
          <div class="mt-1 flex justify-between text-[10px] font-normal text-[var(--color-text-muted)]"><span>{{ priceFloor().toLocaleString('fa-IR') }} تومان</span><span>{{ priceLimit().toLocaleString('fa-IR') }} تومان</span></div>
        </div>
        <label class="text-xs font-semibold text-[var(--color-text-muted)]">مرتب‌سازی
          <select formControlName="sort" class="mt-2 h-11 w-full rounded-[4px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-normal text-[var(--color-text)]">
            <option value="newest">جدیدترین</option><option value="oldest">قدیمی‌ترین</option><option value="price_asc">ارزان‌ترین</option><option value="price_desc">گران‌ترین</option><option value="name">نام محصول</option>
          </select>
        </label>
        <label class="flex items-center gap-2 text-xs font-semibold text-[var(--color-text-muted)]"><input type="checkbox" formControlName="inStock" class="size-4 accent-[var(--color-primary)]"> فقط کالاهای موجود</label>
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
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">@for (item of skeletons; track item) { <div class="h-72 animate-pulse border border-[var(--color-border)] bg-[var(--color-surface)]"></div> }</div>
      } @else if (products().length) {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          @for (product of products(); track product.id) {
            <a [routerLink]="['/products', product.slug]" class="group overflow-hidden border border-[var(--color-card-border)] bg-[var(--color-card-background)] transition-colors hover:border-[var(--color-primary)]">
              @if (product.imageMediaId) { <img [src]="imageUrl(product.imageMediaId)" [alt]="product.imageAlt || product.name" loading="lazy" decoding="async" class="aspect-square w-full bg-[var(--color-surface)] object-cover"> }
              @else { <div class="flex aspect-square items-center justify-center bg-[var(--color-surface)] text-4xl text-[var(--color-text-muted)]">▧</div> }
              <div class="p-4">
                @if (product.brandName) { <p class="text-[11px] font-semibold text-[var(--color-primary)]">{{ product.brandName }}</p> }
                <h2 class="mt-1 line-clamp-2 min-h-12 font-bold leading-6 text-[var(--color-heading)] group-hover:text-[var(--color-primary)]">{{ product.name }}</h2>
                <div class="mt-4 flex items-center justify-between gap-2"><p class="text-sm font-bold text-[var(--color-price)]">{{ priceRange(product) }}</p><span [class]="product.inStock ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'" class="rounded-[3px] px-2.5 py-1 text-[10px] font-semibold">{{ product.inStock ? 'موجود' : 'ناموجود' }}</span></div>
              </div>
            </a>
          }
        </div>
        <div class="mt-7 flex items-center justify-between border border-[var(--color-border)] bg-[var(--color-card-background)] px-4 py-3"><span class="text-xs text-[var(--color-text-muted)]">{{ totalCount().toLocaleString('fa-IR') }} محصول · صفحه {{ page() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(page()-1)" [disabled]="page() <= 1 || loading()" class="rounded-[4px] border border-[var(--color-border)] px-4 py-2 text-xs text-[var(--color-text)] disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(page()+1)" [disabled]="page() >= totalPages() || loading()" class="rounded-[4px] border border-[var(--color-border)] px-4 py-2 text-xs text-[var(--color-text)] disabled:opacity-40" aria-label="صفحه بعد">←</button></div></div>
      } @else { <div class="rounded-2xl border border-slate-200 bg-white p-12 text-center"><h2 class="font-bold text-[var(--color-heading)]">محصولی پیدا نشد</h2><p class="mt-2 text-sm text-slate-500">فیلترها را تغییر دهید یا بعداً دوباره سر بزنید.</p></div> }
    </section>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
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
`],
})
export class StoreProductsPage {
  private readonly route = inject(ActivatedRoute);
  private readonly editMode = signal(false);
  protected readonly savingStaticPage = signal(false);
  private readonly api = inject(StoreApiService);
  private readonly pagesApi = inject(PagesApiService);
  protected readonly staticPage = signal<StaticPageContent | null>(null);
  protected readonly filters = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    category: new FormControl('', { nonNullable: true }),
    brand: new FormControl('', { nonNullable: true }),
    sort: new FormControl('newest', { nonNullable: true }),
    inStock: new FormControl(false, { nonNullable: true }),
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
    this.editMode.set(this.route.snapshot.data['staticPageEditor'] === true);
    const staticPageRequest = this.editMode() ? this.pagesApi.getStaticPage('products') : this.pagesApi.getPublicStaticPage('products');
    staticPageRequest.subscribe({ next: page => this.staticPage.set(page), error: () => undefined });
    this.api.getCategories().subscribe({ next: (items) => this.categories.set(items), error: () => undefined });
    this.api.getBrands().subscribe({ next: (items) => this.brands.set(items), error: () => undefined });
    this.loadFilters();
    this.load();
  }

  protected isStaticEditMode(): boolean { return this.editMode(); }

  protected updateStaticText(key: string, event: Event): void {
    if (!this.editMode()) return;
    const text = (event.target as HTMLElement).innerText;
    const current = this.staticPage();
    if (!current) return;
    const slots = current.slots.map(slot => slot.key === key ? { ...slot, text } : slot);
    if (!slots.some(slot => slot.key === key)) slots.push({ key, type: 'text', text, url: null, mediaId: null, imageUrl: null, alt: null });
    this.staticPage.set({ ...current, slots });
  }

  protected saveStaticPage(): void {
    if (!this.editMode() || this.savingStaticPage()) return;
    const current = this.staticPage();
    if (!current) return;
    this.savingStaticPage.set(true);
    this.pagesApi.saveStaticPage('products', { slots: current.slots.map(slot => ({ key: slot.key, type: slot.type, text: slot.text, url: slot.url, mediaId: slot.mediaId, alt: slot.alt })) }).subscribe({
      next: saved => { this.staticPage.set(saved); this.savingStaticPage.set(false); },
      error: () => this.savingStaticPage.set(false),
    });
  }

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
    this.categoryPath.update(path => [...path, category]);
    this.filters.controls.category.setValue(category.slug);
    this.selectedAttributeFilters.set([]);
    this.loadFilters();
    this.page.set(1);
    this.load();
  }
  protected goToRoot(): void {
    this.categoryPath.set([]);
    this.filters.controls.category.setValue('');
    this.loadFilters();
    this.selectedAttributeFilters.set([]);
    this.page.set(1);
    this.load();
  }
  protected goToParentCategory(): void {
    this.categoryPath.update(path => path.slice(0, -1));
    this.filters.controls.category.setValue(this.categoryPath().at(-1)?.slug ?? '');
    this.selectedAttributeFilters.set([]);
    this.loadFilters();
    this.page.set(1);
    this.load();
  }
  protected goToPath(index: number): void {
    this.categoryPath.update(path => path.slice(0, index + 1));
    this.filters.controls.category.setValue(this.categoryPath().at(-1)?.slug ?? '');
    this.loadFilters();
    this.page.set(1);
    this.load();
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
  protected clearAttributeFilters(): void { this.selectedAttributeFilters.set([]); this.page.set(1); this.load(); }
  protected toggleAttributeFilter(code: string, value: string, checked: boolean): void {
    const key = `${code}:${value}`;
    this.selectedAttributeFilters.update(items => checked ? [...new Set([...items, key])] : items.filter(item => item !== key));
    this.page.set(1);
    this.load();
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
    this.load();
  }
  protected clearFilters(): void {
    this.filters.reset({ search: '', category: '', brand: '', sort: 'newest', inStock: false, minPrice: this.priceFloor(), maxPrice: this.priceLimit() });
    this.filterError.set('');
    this.categoryPath.set([]);
    this.selectedAttributeFilters.set([]);
    this.loadFilters();
    this.page.set(1);
    this.load();
  }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.loading()) return; this.page.set(page); this.load(); }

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
