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
          <p class="home-section-kicker"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('heading.eyebrow', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.eyebrow', 'فروشگاه') }}</span></p>
          <h1><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('heading.title', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.title', 'محصولات') }}</span></h1>
          <p class="products-page-heading__description"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('heading.description', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.description', 'محصولات را بررسی کنید، جزئیات را مقایسه کنید و انتخابی آگاهانه داشته باشید.') }}</span></p>
        </div>
        <span class="products-page-heading__count">{{ totalCount().toLocaleString('fa-IR') }} محصول</span>
      </header>

      <section class="products-categories-panel home-section home-categories" aria-label="دسته‌بندی محصولات">
        <div class="home-section-heading">
          <div>
            <p class="home-section-kicker">دسته‌بندی‌ها</p>
            <h2>{{ categoryPath().length ? 'زیر‌دسته‌ها' : staticText('categories.title', 'دسته‌بندی‌های محصولات') }}</h2>
            <p class="products-categories-description"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('categories.description', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('categories.description', 'برای دیدن زیر‌دسته‌ها یا محدود کردن محصولات، یک دسته را انتخاب کنید.') }}</span></p>
          </div>
          @if (categoryPath().length) {
            <button type="button" (click)="goToParentCategory()" class="products-category-back">بازگشت</button>
          }
        </div>
        @if (categoryPath().length) {
          <nav class="products-category-breadcrumb" aria-label="مسیر دسته‌بندی">
            <button type="button" (click)="goToRoot()">همه دسته‌ها</button>
            @for (item of categoryPath(); track item.id; let i = $index) {
              <span aria-hidden="true">/</span>
              @if (i === categoryPath().length - 1) { <strong>{{ item.name }}</strong> }
              @else { <button type="button" (click)="goToPath(i)">{{ item.name }}</button> }
            }
          </nav>
        }
        @if (visibleCategories().length) {
          <div class="home-category-grid products-category-grid">
            @for (category of visibleCategories(); track category.id) {
              <button type="button" (click)="selectCategory(category)" class="home-category products-category-card">
                <span class="home-category__image">
                  @if (category.imageMediaId) { <img [src]="api.imageUrl(category.imageMediaId, true)" [alt]="category.imageAlt || category.name" loading="lazy" decoding="async"> }
                  @else { <app-icon name="image" size="28" /> }
                </span>
                <span class="home-category__name">{{ category.name }}</span>
                <span class="home-category__count">{{ category.children.length ? category.children.length.toLocaleString('fa-IR') + ' زیر‌دسته' : 'مشاهده محصولات' }}</span>
              </button>
            }
          </div>
        } @else {
          <p class="products-category-empty">{{ categoryPath().length ? 'این دسته زیر‌دسته‌ای ندارد؛ محصولات آن در ادامه نمایش داده می‌شوند.' : 'دسته‌بندی فعالی برای نمایش وجود ندارد.' }}</p>
        }
      </section>

      <form [formGroup]="filters" (ngSubmit)="applyFilters()" class="products-filter-panel">
        <div class="products-filter-panel__heading">
          <div><p class="home-section-kicker">پیدا کردن محصول</p><h2>فیلتر و مرتب‌سازی</h2></div>
          <span>نتایج را بر اساس نیازت محدود کن</span>
        </div>
        <div class="products-filter-panel__fields">
          <label class="products-filter-field products-filter-field--search">جست‌وجو
            <input formControlName="search" placeholder="نام محصول، برند یا SKU...">
          </label>
          <label class="products-filter-field">برند
            <select formControlName="brand"><option value="">همه برندها</option>@for (brand of brands(); track brand.id) { <option [value]="brand.slug">{{ brand.name }}</option> }</select>
          </label>
          <div class="products-filter-field products-filter-field--price">
            <div class="products-filter-field__label"><span>محدوده قیمت</span><strong>{{ (filters.controls.minPrice.value ?? 0).toLocaleString('fa-IR') }} تا {{ (filters.controls.maxPrice.value ?? priceLimit()).toLocaleString('fa-IR') }} تومان</strong></div>
            <div class="price-range">
              <div class="price-range__track" [style.--range-start]="(100 - maxPricePercent()) + '%'" [style.--range-end]="(100 - minPricePercent()) + '%'"></div>
              <input type="range" [min]="priceFloor()" [max]="priceLimit()" step="10000" formControlName="minPrice" (input)="normalizePriceRange('min')" aria-label="حداقل قیمت" class="price-range__input price-range__input--min">
              <input type="range" [min]="priceFloor()" [max]="priceLimit()" step="10000" formControlName="maxPrice" (input)="normalizePriceRange('max')" aria-label="حداکثر قیمت" class="price-range__input price-range__input--max">
            </div>
            <div class="products-price-limits"><span>{{ priceFloor().toLocaleString('fa-IR') }} تومان</span><span>{{ priceLimit().toLocaleString('fa-IR') }} تومان</span></div>
          </div>
          <label class="products-filter-field">مرتب‌سازی
            <select formControlName="sort"><option value="newest">جدیدترین</option><option value="oldest">قدیمی‌ترین</option><option value="price_asc">ارزان‌ترین</option><option value="price_desc">گران‌ترین</option><option value="name">نام محصول</option></select>
          </label>
        </div>
        @if (filterError()) { <p role="alert" class="products-filter-error">{{ filterError() }}</p> }
        <div class="products-filter-panel__actions">
          <button type="submit" [disabled]="loading()">اعمال فیلترها</button>
          <button type="button" (click)="clearFilters()" [disabled]="loading()">پاک‌کردن فیلترها</button>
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

      @if (hasActiveFilters()) {
        <section class="products-active-filters" aria-label="فیلترهای فعال">
          <div class="products-active-filters__heading"><strong>فیلترهای انتخاب‌شده</strong><span>برای حذف هر مورد، روی آن بزنید.</span></div>
          <div class="products-active-filters__chips">
            @if (filters.controls.search.value) {
              <button type="button" (click)="clearSearchFilter()">جست‌وجو: {{ filters.controls.search.value }} <span aria-hidden="true">×</span></button>
            }
            @if (filters.controls.brand.value) {
              <button type="button" (click)="clearBrandFilter()">برند: {{ brandFilterLabel() }} <span aria-hidden="true">×</span></button>
            }
            @if (filters.controls.minPrice.value > priceFloor() || filters.controls.maxPrice.value < priceLimit()) {
              <button type="button" (click)="clearPriceFilter()">محدوده قیمت <span aria-hidden="true">×</span></button>
            }
            @for (filter of selectedAttributeFilters(); track filter) {
              <button type="button" (click)="removeAttributeFilter(filter)">{{ selectedAttributeLabel(filter) }} <span aria-hidden="true">×</span></button>
            }
          </div>
        </section>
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
            <a [routerLink]="['/products', product.slug]" class="home-product-card products-card">
              <span class="home-product-card__image products-card__media">
                @if (product.imageMediaId) {
                  <img [src]="imageUrl(product.imageMediaId)" [alt]="product.imageAlt || product.name" loading="lazy" decoding="async">
                } @else {
                  <span class="home-image-placeholder products-card__placeholder" aria-hidden="true"><app-icon name="image" size="30" /></span>
                }
              </span>
              @if (product.brandName) { <span class="home-product-card__brand">{{ product.brandName }}</span> }
              <strong class="home-product-card__name">{{ product.name }}</strong>
              <span class="home-product-card__bottom">
                <span class="home-product-card__price">{{ priceRange(product) }}</span>
                <span [class.home-stock--available]="product.inStock" class="home-stock">{{ product.inStock ? 'موجود' : 'ناموجود' }}</span>
              </span>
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
    :host { display:block; min-width:0; color:var(--color-text); }
    :host > section { display:block; }
    .products-page-heading {
      display:flex; align-items:flex-end; justify-content:space-between; gap:1rem;
      margin:0 0 1.25rem; padding:.45rem 0 1rem; border-bottom:1px solid var(--color-border);
    }
    .products-page-heading h1 { margin:0; color:var(--color-heading); font-size:clamp(1.65rem,3vw,2.25rem); font-weight:800; line-height:1.45; letter-spacing:-.035em; }
    .products-page-heading .home-section-kicker { margin:0 0 .25rem; font-size:.68rem; }
    .products-page-heading__description { margin:.3rem 0 0; color:var(--color-text-muted); font-size:.78rem; line-height:1.9; }
    .products-page-heading__count { flex:0 0 auto; color:var(--color-text-muted); font-size:.72rem; white-space:nowrap; }
    .products-categories-panel { margin:1.15rem 0 1.35rem; padding:0; }
    .products-categories-panel .home-section-heading { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin:0 0 .7rem; padding:0; border:0; }
    .products-categories-panel .home-section-heading > div { display:flex; align-items:baseline; gap:.65rem; min-width:0; }
    .products-categories-panel .home-section-kicker { margin:0; color:var(--color-primary); font-size:.68rem; font-weight:800; }
    .products-categories-panel .home-section-heading h2 { margin:0; color:var(--color-heading); font-size:.9rem; font-weight:800; }
    .products-categories-description { display:none; }
    .products-category-grid { display:flex; gap:.55rem; overflow-x:auto; padding:.15rem .05rem .65rem; scrollbar-width:thin; scrollbar-color:var(--color-border) transparent; }
    .products-category-card { display:flex; width:116px; min-width:116px; min-height:0; align-items:center; gap:.45rem; padding:.55rem; border:1px solid var(--color-border); background:var(--color-card-background); text-align:center; cursor:pointer; transition:border-color .18s ease,background-color .18s ease,transform .18s ease; }
    .products-category-card:hover { border-color:var(--color-primary); background:var(--color-surface-alt); transform:translateY(-2px); }
    .products-category-card .home-category__image { width:100%; aspect-ratio:1.35/1; padding:.3rem; background:var(--color-surface-alt); }
    .products-category-card .home-category__image img { width:100%; height:100%; object-fit:contain; }
    .products-category-card .home-category__name { overflow:hidden; color:var(--color-heading); font-size:.7rem; font-weight:750; text-align:center; text-overflow:ellipsis; white-space:nowrap; }
    .products-category-card .home-category__count { margin:0; color:var(--color-text-muted); font-size:.59rem; text-align:center; }
    .products-category-back,.products-category-breadcrumb button { border:0; background:transparent; color:var(--color-primary); font-size:.68rem; font-weight:750; }
    .products-category-back { padding:.35rem .5rem; }
    .products-category-breadcrumb { display:flex; flex-wrap:wrap; align-items:center; gap:.45rem; margin:.1rem 0 .65rem; color:var(--color-text-muted); font-size:.67rem; }
    .products-category-breadcrumb strong { color:var(--color-heading); }
    .products-category-empty { margin:.5rem 0; color:var(--color-text-muted); font-size:.72rem; }
    .products-filter-panel { display:grid; grid-template-columns:minmax(210px,1.3fr) minmax(130px,.7fr) minmax(200px,1fr) minmax(140px,.75fr) auto; align-items:end; gap:.6rem; margin:0; padding:.85rem; border:1px solid var(--color-border); background:var(--color-surface); }
    .products-filter-panel__heading { display:none; }
    .products-filter-panel__fields { display:contents; }
    .products-filter-field { display:flex; min-width:0; flex-direction:column; gap:.3rem; color:var(--color-text-muted); font-size:.65rem; font-weight:750; }
    .products-filter-field input:not([type=range]),.products-filter-field select { width:100%; min-width:0; height:40px; padding:0 .65rem; border:1px solid var(--color-border); border-radius:0; outline:none; background:var(--color-card-background); color:var(--color-text); font:inherit; font-size:.72rem; font-weight:450; }
    .products-filter-field input:focus,.products-filter-field select:focus { border-color:var(--color-primary); box-shadow:0 0 0 2px color-mix(in srgb,var(--color-primary) 13%,transparent); }
    .products-filter-field__label { display:flex; align-items:center; justify-content:space-between; gap:.4rem; }
    .products-filter-field__label strong { color:var(--color-heading); font-size:.62rem; }
    .price-range { position:relative; height:23px; direction:ltr; }
    .price-range__track { position:absolute; top:10px; right:var(--range-start); left:var(--range-end); height:3px; background:var(--color-primary); }
    .price-range__input { position:absolute; top:0; left:0; width:100%; height:23px; margin:0; appearance:none; background:transparent; pointer-events:none; }
    .price-range__input::-webkit-slider-runnable-track { height:3px; background:var(--color-border); }
    .price-range__input::-moz-range-track { height:3px; background:var(--color-border); }
    .price-range__input::-webkit-slider-thumb { width:13px; height:13px; margin-top:-5px; appearance:none; border:2px solid var(--color-card-background); border-radius:50%; background:var(--color-primary); box-shadow:0 0 0 1px var(--color-primary); pointer-events:auto; cursor:pointer; }
    .price-range__input::-moz-range-thumb { width:11px; height:11px; border:2px solid var(--color-card-background); border-radius:50%; background:var(--color-primary); box-shadow:0 0 0 1px var(--color-primary); pointer-events:auto; cursor:pointer; }
    .products-price-limits { display:flex; justify-content:space-between; color:var(--color-text-muted); font-size:.56rem; }
    .products-filter-panel__actions { display:flex; align-items:center; gap:.35rem; margin:0; padding:0; border:0; }
    .products-filter-panel__actions button { min-height:40px; padding:.45rem .7rem; border:1px solid var(--color-border); background:var(--color-card-background); color:var(--color-text); font-size:.66rem; font-weight:750; white-space:nowrap; transition:background-color .18s ease,border-color .18s ease; }
    .products-filter-panel__actions button:first-child { border-color:var(--color-primary); background:var(--color-primary); color:var(--color-on-primary); }
    .products-filter-panel__actions button:first-child:hover:not(:disabled) { background:var(--color-primary-hover); }
    .products-filter-panel__actions button:hover:not(:disabled) { border-color:var(--color-primary); }
    .products-filter-panel__actions button:disabled { opacity:.5; cursor:not-allowed; }
    .products-filter-error { grid-column:1/-1; margin:0; color:var(--color-error); font-size:.68rem; }
    .attribute-filter { overflow:hidden; margin-top:.65rem; border:1px solid var(--color-border); background:var(--color-card-background); }
    .attribute-filter__summary { display:flex; min-height:3.1rem; align-items:center; gap:.65rem; padding:.55rem .8rem; cursor:pointer; list-style:none; color:var(--color-heading); }
    .attribute-filter__summary::-webkit-details-marker { display:none; }
    .attribute-filter__summary-icon { display:grid; width:1.9rem; height:1.9rem; flex:0 0 auto; place-items:center; background:var(--color-surface-alt); color:var(--color-primary); }
    .attribute-filter__summary strong { display:block; font-size:.75rem; font-weight:800; }
    .attribute-filter__summary small { display:block; margin-top:.1rem; color:var(--color-text-muted); font-size:.62rem; }
    .attribute-filter__selected-count { margin-inline-start:auto; padding:.2rem .45rem; background:var(--color-surface-alt); color:var(--color-primary); font-size:.62rem; font-weight:750; }
    .attribute-filter__chevron { display:grid; color:var(--color-text-muted); transition:transform .18s ease; }
    .attribute-filter[open] .attribute-filter__chevron { transform:rotate(180deg); }
    .attribute-filter__body { padding:.75rem; border-top:1px solid var(--color-border); }
    .attribute-filter__toolbar { display:flex; justify-content:space-between; gap:.5rem; margin-bottom:.65rem; color:var(--color-text-muted); font-size:.65rem; }
    .attribute-filter__clear { color:var(--color-primary); font-size:.65rem; font-weight:750; }
    .attribute-filter__grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.6rem; }
    .attribute-filter__group { min-width:0; padding:.65rem; border:1px solid var(--color-border); background:var(--color-surface); }
    .attribute-filter__group legend { display:flex; width:100%; justify-content:space-between; gap:.4rem; color:var(--color-heading); font-size:.69rem; font-weight:800; }
    .attribute-filter__group-count { color:var(--color-text-muted); font-size:.58rem; font-weight:450; }
    .attribute-filter__options { display:flex; flex-wrap:wrap; gap:.35rem; margin-top:.55rem; }
    .attribute-filter__option { display:inline-flex; min-height:1.9rem; align-items:center; gap:.3rem; padding:.25rem .45rem; border:1px solid var(--color-border); background:var(--color-card-background); color:var(--color-text); cursor:pointer; }
    .attribute-filter__option:hover,.attribute-filter__option--selected { border-color:var(--color-primary); background:var(--color-surface-alt); }
    .attribute-filter__option input { width:.8rem; height:.8rem; accent-color:var(--color-primary); }
    .attribute-filter__option-name { font-size:.63rem; }
    .attribute-filter__option-count { color:var(--color-text-muted); font-size:.56rem; }
    .attribute-filter__swatch { width:.85rem; height:.85rem; border:1px solid var(--color-border); border-radius:50%; }
    .products-active-filters { display:flex; align-items:center; flex-wrap:wrap; gap:.5rem; margin-top:.65rem; }
    .products-active-filters__heading { display:flex; align-items:center; gap:.45rem; }
    .products-active-filters__heading strong { color:var(--color-heading); font-size:.66rem; }
    .products-active-filters__heading span { display:none; }
    .products-active-filters__chips { display:flex; flex-wrap:wrap; gap:.35rem; }
    .products-active-filters__chips button { display:inline-flex; min-height:27px; align-items:center; gap:.3rem; padding:.2rem .45rem; border:1px solid color-mix(in srgb,var(--color-primary) 25%,var(--color-border)); background:var(--color-surface-alt); color:var(--color-text); font-size:.61rem; }
    .products-active-filters__chips button:hover { border-color:var(--color-primary); color:var(--color-primary); }
    .products-results-toolbar { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-top:1.35rem; padding:.75rem 0; border-bottom:1px solid var(--color-border); color:var(--color-text-muted); font-size:.68rem; }
    .products-results-toolbar p { margin:0; }
    .products-results-toolbar strong { color:var(--color-heading); font-size:.85rem; font-weight:850; }
    .products-results-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:0; margin-top:0; border-top:1px solid var(--color-border); border-inline-start:1px solid var(--color-border); }
    .products-card { position:relative; display:flex; min-width:0; flex-direction:column; min-height:100%; overflow:hidden; padding:.75rem; border:0; border-inline-end:1px solid var(--color-border); border-bottom:1px solid var(--color-border); background:var(--color-card-background); color:inherit; text-decoration:none; transition:background-color .18s ease,box-shadow .18s ease; }
    .products-card:hover { z-index:1; background:var(--color-surface); box-shadow:inset 0 0 0 1px var(--color-primary); }
    .products-card__media { display:grid; width:100%; aspect-ratio:1/1; margin:0 0 .7rem; place-items:center; overflow:hidden; background:var(--color-card-background); }
    .products-card__media img { width:100%; height:100%; padding:.45rem; object-fit:contain; mix-blend-mode:normal; transition:transform .25s ease; }
    .products-card:hover .products-card__media img { transform:scale(1.035); }
    .products-card__placeholder { display:grid; width:100%; height:100%; place-items:center; background:var(--color-surface-alt); color:var(--color-text-muted); }
    .products-card .home-product-card__brand { margin:0 0 .3rem; color:var(--color-text-muted); font-size:.61rem; font-weight:650; }
    .products-card .home-product-card__name { display:-webkit-box; min-height:3.25rem; overflow:hidden; margin:0; color:var(--color-heading); font-size:.76rem; font-weight:700; line-height:1.85; -webkit-box-orient:vertical; -webkit-line-clamp:2; }
    .products-card .home-product-card__bottom { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:.4rem; margin:auto 0 0; padding-top:.7rem; border-top:1px solid var(--color-border); }
    .products-card .home-product-card__price { color:var(--color-price); font-size:.75rem; font-weight:850; }
    .products-card .home-stock { padding:.18rem .35rem; font-size:.58rem; }
    .products-card-skeleton { min-height:290px; border-inline-end:1px solid var(--color-border); border-bottom:1px solid var(--color-border); background:linear-gradient(110deg,var(--color-surface) 8%,var(--color-surface-alt) 18%,var(--color-surface) 33%); background-size:220% 100%; animation:products-shimmer 1.35s linear infinite; }
    @keyframes products-shimmer { to { background-position-x:-220%; } }
    .products-empty-state { display:flex; min-height:230px; flex-direction:column; align-items:center; justify-content:center; gap:.65rem; margin-top:1.25rem; padding:2rem; border:1px dashed var(--color-border); background:var(--color-surface-alt); color:var(--color-text-muted); text-align:center; }
    .products-empty-state > span { color:var(--color-primary); }
    .products-empty-state h2 { margin:0; color:var(--color-heading); font-size:1rem; font-weight:850; }
    .products-empty-state p { margin:0; font-size:.75rem; }
    .products-empty-state button { min-height:38px; margin-top:.35rem; padding:.45rem .85rem; border:1px solid var(--color-primary); background:var(--color-primary); color:var(--color-on-primary); font-size:.7rem; font-weight:800; }
    .products-pagination { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-top:1rem; padding-top:.8rem; border-top:1px solid var(--color-border); color:var(--color-text-muted); font-size:.67rem; }
    .products-pagination > div { display:flex; gap:.35rem; }
    .products-pagination button { display:grid; width:38px; height:38px; place-items:center; border:1px solid var(--color-border); background:var(--color-card-background); color:var(--color-text); }
    .products-pagination button:hover:not(:disabled) { border-color:var(--color-primary); color:var(--color-primary); }
    .products-pagination button:disabled { opacity:.4; cursor:not-allowed; }
    @media (max-width:1100px) {
      .products-filter-panel { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .products-filter-field--search,.products-filter-field--price { grid-column:span 1; }
      .products-filter-panel__actions { grid-column:1/-1; }
      .products-results-grid { grid-template-columns:repeat(3,minmax(0,1fr)); }
      .attribute-filter__grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
    }
    @media (max-width:680px) {
      .products-page-heading { align-items:flex-start; flex-direction:column; gap:.45rem; padding-bottom:.8rem; }
      .products-page-heading h1 { font-size:1.8rem; }
      .products-page-heading__count { font-size:.65rem; }
      .products-categories-panel { margin:.85rem 0 1rem; }
      .products-categories-panel .home-section-heading > div { align-items:baseline; flex-wrap:wrap; gap:.35rem .55rem; }
      .products-category-card { width:98px; min-width:98px; padding:.45rem; }
      .products-filter-panel { grid-template-columns:minmax(0,1fr); gap:.55rem; padding:.7rem; }
      .products-filter-panel__actions { grid-column:auto; }
      .products-filter-panel__actions button { flex:1; }
      .attribute-filter__summary { gap:.5rem; padding:.6rem; }
      .attribute-filter__summary small { max-width:15rem; }
      .attribute-filter__body { padding:.6rem; }
      .attribute-filter__grid { grid-template-columns:minmax(0,1fr); }
      .products-active-filters { align-items:flex-start; flex-direction:column; }
      .products-results-toolbar { align-items:flex-start; flex-direction:column; gap:.25rem; }
      .products-results-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .products-card { padding:.55rem; }
      .products-card .home-product-card__name { min-height:3rem; font-size:.7rem; }
      .products-card .home-product-card__bottom { align-items:flex-start; flex-direction:column; }
      .products-card .home-product-card__price { font-size:.69rem; }
      .products-pagination { align-items:flex-start; flex-direction:column; }
    }
    @media (prefers-reduced-motion:reduce) {
      .products-category-card,.products-card,.products-card__media img,.products-filter-field input,.products-filter-field select,.attribute-filter__chevron { transition:none !important; }
      .products-category-card:hover,.products-card:hover { transform:none; }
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
  protected hasActiveFilters(): boolean {
    return !!this.filters.controls.search.value.trim()
      || !!this.filters.controls.brand.value
      || this.filters.controls.minPrice.value > this.priceFloor()
      || this.filters.controls.maxPrice.value < this.priceLimit()
      || this.selectedAttributeFilters().length > 0;
  }
  protected brandFilterLabel(): string {
    const slug = this.filters.controls.brand.value;
    return this.brands().find(brand => brand.slug === slug)?.name ?? slug;
  }
  protected selectedAttributeLabel(key: string): string {
    const separator = key.indexOf(':');
    const code = separator >= 0 ? key.slice(0, separator) : key;
    const value = separator >= 0 ? key.slice(separator + 1) : '';
    const name = this.filterOptions()?.attributes.find(attribute => attribute.code === code)?.name ?? code;
    return name + ': ' + value;
  }
  protected clearSearchFilter(): void {
    this.filters.controls.search.setValue('');
    this.page.set(1);
    this.updateUrl();
  }
  protected clearBrandFilter(): void {
    this.filters.controls.brand.setValue('');
    this.page.set(1);
    this.updateUrl();
  }
  protected clearPriceFilter(): void {
    this.filters.controls.minPrice.setValue(this.priceFloor());
    this.filters.controls.maxPrice.setValue(this.priceLimit());
    this.filters.controls.minPrice.markAsPristine();
    this.filters.controls.maxPrice.markAsPristine();
    this.page.set(1);
    this.updateUrl();
  }
  protected removeAttributeFilter(key: string): void {
    this.selectedAttributeFilters.update(items => items.filter(item => item !== key));
    this.page.set(1);
    this.updateUrl();
  }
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
