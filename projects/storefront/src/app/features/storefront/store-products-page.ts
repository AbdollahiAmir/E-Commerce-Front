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
    <section class="products-page" dir="rtl">
      @if (isStaticEditMode()) {
        <div class="products-edit-bar"><span>حالت ویرایش درجا · متن‌ها را در محل خود تغییر دهید</span><button type="button" (click)="saveStaticPage()" [disabled]="savingStaticPage()">{{ savingStaticPage() ? 'در حال ذخیره…' : 'ذخیره تغییرات' }}</button></div>
      }

      <section class="products-categories" aria-label="دسته‌بندی محصولات">
        <div class="products-section-title">
          <div><span class="products-eyebrow">انتخاب سریع</span><h2>{{ categoryPath().length ? 'دسته‌بندی‌های مرتبط' : staticText('categories.title', 'خرید بر اساس دسته‌بندی') }}</h2><p><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('categories.description', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('categories.description', 'از میان دسته‌ها وارد گروه کالایی موردنظرتان شوید.') }}</span></p></div>
          @if (categoryPath().length) { <button type="button" class="products-category-back" (click)="goToParentCategory()"><app-icon name="arrow-right" size="15" /> بازگشت</button> }
        </div>
        @if (categoryPath().length) {
          <nav class="products-breadcrumb" aria-label="مسیر دسته‌بندی">
            <button type="button" (click)="goToRoot()">همه دسته‌ها</button>
            @for (item of categoryPath(); track item.id; let i = $index) {
              <app-icon name="chevron-left" size="13" />
              @if (i === categoryPath().length - 1) { <strong>{{ item.name }}</strong> } @else { <button type="button" (click)="goToPath(i)">{{ item.name }}</button> }
            }
          </nav>
        }
        @if (visibleCategories().length) {
          <div #categoryCarousel class="products-category-list">
            @for (category of visibleCategories(); track category.id) {
              <button type="button" class="products-category-tile" (click)="selectCategory(category)">
                <span class="products-category-tile__image">@if (category.imageMediaId) { <img [src]="api.imageUrl(category.imageMediaId, true)" [alt]="category.imageAlt || category.name" loading="lazy" decoding="async"> } @else { <app-icon name="image" size="27" /> }</span>
                <span class="products-category-tile__name">{{ category.name }}</span>
                <span class="products-category-tile__hint">{{ category.children.length ? category.children.length.toLocaleString('fa-IR') + ' زیر‌دسته' : 'مشاهده محصولات' }}</span>
                <app-icon name="arrow-left" size="15" />
              </button>
            }
          </div>
          @if (visibleCategories().length > 3) { <div class="products-category-controls"><button type="button" (click)="scrollCategories(categoryCarousel, -1)" aria-label="دسته‌های قبلی"><app-icon name="chevron-right" size="18" /></button><button type="button" (click)="scrollCategories(categoryCarousel, 1)" aria-label="دسته‌های بعدی"><app-icon name="chevron-left" size="18" /></button></div> }
        } @else { <p class="products-category-empty">{{ categoryPath().length ? 'برای این دسته زیر‌دسته‌ای ثبت نشده است.' : 'در حال حاضر دسته‌بندی فعالی برای نمایش وجود ندارد.' }}</p> }
      </section>

      <section class="products-catalog-layout">
        <aside class="products-sidebar">
          <div class="products-filter-panel">
            <input id="products-filter-toggle" class="products-filter-panel__toggle" type="checkbox" aria-label="باز و بسته کردن فیلترها">
            <label for="products-filter-toggle" class="products-filter-panel__backdrop" aria-label="بستن فیلترها"></label>
            <label for="products-filter-toggle" class="products-filter-panel__summary">
              <span class="products-filter-panel__summary-icon"><app-icon name="sliders-horizontal" size="19" /></span>
              <span class="products-filter-panel__summary-copy"><strong>فیلتر و مرتب‌سازی محصولات</strong><small>جست‌وجو، برند، محدوده قیمت و ویژگی‌ها</small></span>
              <span class="products-filter-panel__summary-action">نمایش فیلترها</span>
              <span class="products-filter-panel__chevron"><app-icon name="chevron-down" size="19" /></span>
            </label>
            <div class="products-filter-panel__content">
              <div class="products-filter-panel__drawer-heading"><strong>فیلتر محصولات</strong><label for="products-filter-toggle" class="products-filter-panel__close"><app-icon name="x" size="19" /> بستن</label></div>
          <form [formGroup]="filters" (ngSubmit)="applyFilters()" class="products-filter">
        <div class="products-filter__heading"><div><span class="products-eyebrow">جست‌وجوی دقیق‌تر</span><h2>فیلتر محصولات</h2></div><button type="button" class="products-filter__reset" (click)="clearFilters()" [disabled]="loading()"><app-icon name="rotate-ccw" size="15" /> پاک‌کردن فیلترها</button></div>
        <div class="products-filter__fields">
          <label class="products-field products-field--search"><span>جست‌وجو در محصولات</span><span class="products-field__search"><app-icon name="search" size="17" /><input formControlName="search" placeholder="نام محصول، برند یا SKU..." autocomplete="off"></span></label>
          <label class="products-field"><span>برند</span><select formControlName="brand"><option value="">همه برندها</option>@for (brand of brands(); track brand.id) { <option [value]="brand.slug">{{ brand.name }}</option> }</select></label>
          <label class="products-field"><span>ترتیب نمایش</span><select formControlName="sort"><option value="newest">جدیدترین</option><option value="oldest">قدیمی‌ترین</option><option value="price_asc">ارزان‌ترین</option><option value="price_desc">گران‌ترین</option><option value="name">نام محصول</option></select></label>
          <div class="products-price-filter">
            <div class="products-price-filter__heading"><span>محدوده قیمت</span><strong>{{ filters.controls.minPrice.value.toLocaleString('fa-IR') }} <small>تا</small> {{ filters.controls.maxPrice.value.toLocaleString('fa-IR') }} <small>تومان</small></strong></div>
            <div class="price-range" [class.price-range--disabled]="priceLimit() <= priceFloor()">
              <div class="price-range__base"></div><div class="price-range__selected" [style.--range-start]="minPricePercent() + '%'" [style.--range-end]="maxPricePercent() + '%'"></div>
              <input type="range" [min]="priceFloor()" [max]="priceLimit()" step="10000" formControlName="minPrice" (input)="normalizePriceRange('min')" aria-label="حداقل قیمت" class="price-range__input price-range__input--min">
              <input type="range" [min]="priceFloor()" [max]="priceLimit()" step="10000" formControlName="maxPrice" (input)="normalizePriceRange('max')" aria-label="حداکثر قیمت" class="price-range__input price-range__input--max">
            </div>
            <div class="products-price-filter__limits"><span>از {{ priceFloor().toLocaleString('fa-IR') }} تومان</span><span>تا {{ priceLimit().toLocaleString('fa-IR') }} تومان</span></div>
          </div>
        </div>
        @if (filterError()) { <p class="products-filter__error" role="alert">{{ filterError() }}</p> }
        <div class="products-filter__footer"><span>پس از انتخاب فیلترها، نتایج را به‌روزرسانی کنید.</span><button type="submit" [disabled]="loading()"><app-icon name="sliders-horizontal" size="16" /> اعمال فیلترها</button></div>
          </form>

          @if (filterOptions()?.attributes?.length) {
        <details class="attribute-filter" open>
          <summary class="attribute-filter__summary"><span class="attribute-filter__summary-icon"><app-icon name="sliders-horizontal" size="18" /></span><span class="attribute-filter__summary-copy"><strong>فیلتر بر اساس ویژگی‌ها</strong><small>رنگ، اندازه و سایر مشخصات دلخواه را انتخاب کنید.</small></span>@if (selectedAttributeFilters().length) { <span class="attribute-filter__selected-count">{{ selectedAttributeFilters().length.toLocaleString('fa-IR') }} انتخاب</span> }<span class="attribute-filter__chevron"><app-icon name="chevron-down" size="18" /></span></summary>
          <div class="attribute-filter__body"><div class="attribute-filter__toolbar"><span>{{ filterOptions()!.attributes.length.toLocaleString('fa-IR') }} گروه ویژگی</span>@if (selectedAttributeFilters().length) { <button type="button" (click)="clearAttributeFilters()" class="attribute-filter__clear">حذف همه انتخاب‌ها</button> }</div>
            <div class="attribute-filter__grid">
              @for (attribute of filterOptions()!.attributes; track attribute.code) {
                <fieldset class="attribute-filter__group"><legend><span>{{ attribute.name }}</span><span class="attribute-filter__group-count">{{ attribute.values.length.toLocaleString('fa-IR') }} گزینه</span></legend><div class="attribute-filter__options">
                  @for (option of attribute.values; track option.value) {
                    <label class="attribute-filter__option" [class.attribute-filter__option--selected]="isAttributeSelected(attribute.code,option.value)" [class.attribute-filter__option--color]="attribute.isColor"><input type="checkbox" [checked]="isAttributeSelected(attribute.code,option.value)" (change)="toggleAttributeFilter(attribute.code,option.value,$any($event.target).checked)">@if (attribute.isColor && option.colorCode) { <span class="attribute-filter__swatch" [style.background-color]="option.colorCode"></span> }<span class="attribute-filter__option-name">{{ option.value }}</span><span class="attribute-filter__option-count">{{ option.count.toLocaleString('fa-IR') }}</span></label>
                  }
                </div></fieldset>
              }
            </div>
          </div>
        </details>
      }
            </div>
          </div>
        </aside>
        <div class="products-main">
          @if (error()) { <div class="products-error" role="alert"><app-icon name="alert-circle" size="18" /> {{ error() }}</div> }
      <section class="products-results" aria-label="نتایج محصولات">
        <div class="products-results__heading"><div><span class="products-eyebrow">نتایج جست‌وجو</span><h2>محصولات <span>{{ totalCount().toLocaleString('fa-IR') }}</span></h2></div><span class="products-results__count">نمایش {{ products().length.toLocaleString('fa-IR') }} از {{ totalCount().toLocaleString('fa-IR') }} محصول</span></div>
        @if (loading()) {
          <div class="products-results-grid" aria-label="در حال بارگذاری محصولات">@for (item of skeletons; track item) { <div class="products-card-skeleton"></div> }</div>
        } @else if (products().length) {
          <div class="products-results-grid">
            @for (product of products(); track product.id) {
              <a [routerLink]="['/products', product.slug]" class="products-card">
                <div class="products-card__media">
                  @if (product.imageMediaId) { <img [src]="imageUrl(product.imageMediaId)" [alt]="product.imageAlt || product.name" loading="lazy" decoding="async"> } @else { <div class="products-card__placeholder" aria-hidden="true"><app-icon name="image" size="34" /></div> }
                  <span class="products-card__availability" [class.products-card__availability--unavailable]="!product.inStock"><i></i>{{ product.inStock ? 'موجود' : 'ناموجود' }}</span><span class="products-card__quick-view">مشاهده جزئیات <app-icon name="arrow-left" size="15" /></span>
                </div>
                <div class="products-card__content">@if (product.brandName) { <span class="products-card__brand">{{ product.brandName }}</span> }<h3>{{ product.name }}</h3><div class="products-card__bottom"><span class="products-card__price">{{ priceRange(product) }}</span><span class="products-card__detail">جزئیات محصول <app-icon name="chevron-left" size="14" /></span></div></div>
              </a>
            }
          </div>
          <nav class="products-pagination" aria-label="صفحه‌بندی محصولات"><span>صفحه {{ page().toLocaleString('fa-IR') }} از {{ totalPages().toLocaleString('fa-IR') }}</span><div><button type="button" (click)="changePage(page()-1)" [disabled]="page() <= 1 || loading()" aria-label="صفحه قبل"><app-icon name="chevron-right" size="18" /></button><button type="button" (click)="changePage(page()+1)" [disabled]="page() >= totalPages() || loading()" aria-label="صفحه بعد"><app-icon name="chevron-left" size="18" /></button></div></nav>
        } @else {
          <div class="products-empty-state"><span class="products-empty-state__icon"><app-icon name="search-x" size="30" /></span><h3>محصولی با این مشخصات پیدا نشد</h3><p>فیلترها را کمی تغییر دهید یا دوباره همه محصولات را ببینید.</p><button type="button" (click)="clearFilters()">نمایش همه محصولات</button></div>
        }
          </section>
        </div>
      </section>
    </section>
`,
  styles: [`
    :host { display:block; min-width:0; color:var(--color-text); }
    .products-page { width:100%; min-width:0; }
    .products-edit-bar { position:sticky; top:0; z-index:40; display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-bottom:1rem; border:1px solid var(--color-primary); background:var(--color-card-background); padding:.8rem 1rem; box-shadow:0 8px 24px color-mix(in srgb,var(--color-shadow) 22%,transparent); font-size:.78rem; }
    .products-edit-bar button { background:var(--color-primary); padding:.6rem 1rem; color:var(--color-on-primary); font-weight:750; }
    .products-edit-bar button:disabled { opacity:.5; }
    .products-eyebrow { display:block; margin-bottom:.4rem; color:var(--color-primary); font-size:.67rem; font-weight:800; letter-spacing:.025em; }
    .products-categories { margin-bottom:1.4rem; border:1px solid var(--color-border); background:var(--color-card-background); padding:1.2rem; }
    .products-section-title { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
    .products-section-title h2,.products-filter__heading h2,.products-results__heading h2 { margin:0; color:var(--color-heading); font-size:1rem; font-weight:850; }
    .products-section-title p { margin:.3rem 0 0; color:var(--color-text-muted); font-size:.72rem; line-height:1.8; }
    .products-category-back { display:inline-flex; align-items:center; gap:.4rem; border:1px solid var(--color-border); padding:.55rem .75rem; color:var(--color-text); font-size:.7rem; }
    .products-category-back:hover { border-color:var(--color-primary); color:var(--color-primary); }
    .products-breadcrumb { display:flex; align-items:center; flex-wrap:wrap; gap:.45rem; margin-top:1rem; color:var(--color-text-muted); font-size:.7rem; }
    .products-breadcrumb button { color:var(--color-primary); }
    .products-breadcrumb strong { color:var(--color-heading); }
    .products-category-list { display:grid; grid-auto-columns:minmax(10rem,1fr); grid-auto-flow:column; gap:.7rem; overflow-x:auto; margin-top:1.1rem; padding:.15rem .1rem .7rem; scroll-snap-type:x mandatory; scrollbar-width:thin; scrollbar-color:var(--color-border) transparent; }
    .products-category-tile { display:grid; grid-template-columns:3.4rem minmax(0,1fr) auto; grid-template-rows:auto auto; align-items:center; column-gap:.7rem; min-width:0; border:1px solid var(--color-border); background:var(--color-card-background); padding:.65rem; text-align:right; scroll-snap-align:start; transition:border-color .2s,background-color .2s,transform .2s; }
    .products-category-tile:hover { border-color:var(--color-primary); background:var(--color-surface); transform:translateY(-2px); }
    .products-category-tile__image { grid-row:1/3; display:grid; width:3.4rem; height:3.4rem; place-items:center; overflow:hidden; background:var(--color-surface); color:var(--color-text-muted); }
    .products-category-tile__image img { width:100%; height:100%; object-fit:cover; transition:transform .3s; }
    .products-category-tile:hover .products-category-tile__image img { transform:scale(1.06); }
    .products-category-tile__name { overflow:hidden; color:var(--color-heading); font-size:.74rem; font-weight:800; text-overflow:ellipsis; white-space:nowrap; }
    .products-category-tile__hint { color:var(--color-text-muted); font-size:.61rem; }
    .products-category-tile>app-icon { grid-column:3; grid-row:1/3; color:var(--color-text-muted); }
    .products-category-controls { display:flex; justify-content:flex-end; gap:.4rem; }
    .products-category-controls button,.products-pagination button { display:grid; width:2.2rem; height:2.2rem; place-items:center; border:1px solid var(--color-border); color:var(--color-text); transition:border-color .2s,background .2s,color .2s; }
    .products-category-controls button:hover,.products-pagination button:hover:not(:disabled) { border-color:var(--color-primary); color:var(--color-primary); }
    .products-category-empty { margin-top:1rem; background:var(--color-surface); padding:.8rem; color:var(--color-text-muted); font-size:.75rem; }
    .products-filter { margin-bottom:1rem; border:1px solid var(--color-border); background:var(--color-card-background); padding:1.2rem; }
    .products-filter__heading { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-bottom:1.1rem; }
    .products-filter__reset { display:inline-flex; align-items:center; gap:.4rem; color:var(--color-text-muted); font-size:.68rem; }
    .products-filter__reset:hover { color:var(--color-primary); }
    .products-filter__reset:disabled { opacity:.45; }
    .products-filter__fields { display:grid; grid-template-columns:minmax(13rem,1.5fr) repeat(2,minmax(9rem,.8fr)) minmax(15rem,1.35fr); align-items:end; gap:.9rem; }
    .products-field { display:flex; min-width:0; flex-direction:column; gap:.45rem; color:var(--color-text-muted); font-size:.69rem; font-weight:750; }
    .products-field input,.products-field select { width:100%; height:2.75rem; min-width:0; border:1px solid var(--color-border); border-radius:2px; outline:none; background:var(--color-surface); padding:0 .8rem; color:var(--color-text); font-size:.75rem; font-weight:450; transition:border-color .18s,box-shadow .18s; }
    .products-field input:focus,.products-field select:focus { border-color:var(--color-primary); box-shadow:0 0 0 3px color-mix(in srgb,var(--color-primary) 12%,transparent); }
    .products-field__search { position:relative; display:block; }
    .products-field__search app-icon { position:absolute; top:50%; right:.8rem; color:var(--color-text-muted); transform:translateY(-50%); pointer-events:none; }
    .products-field__search input { padding-right:2.4rem; }
    .products-price-filter { min-width:0; }
    .products-price-filter__heading { display:flex; align-items:center; justify-content:space-between; gap:.5rem; color:var(--color-text-muted); font-size:.69rem; font-weight:750; }
    .products-price-filter__heading strong { color:var(--color-heading); font-size:.7rem; font-weight:850; font-variant-numeric:tabular-nums; white-space:nowrap; }
    .products-price-filter__heading small { color:var(--color-text-muted); font-size:.62rem; font-weight:500; }
    .price-range { position:relative; height:2.35rem; margin:.35rem .55rem .15rem; direction:ltr; isolation:isolate; touch-action:pan-y; }
    .price-range__base,.price-range__selected { position:absolute; top:50%; right:0; left:0; height:5px; border-radius:999px; transform:translateY(-50%); pointer-events:none; }
    .price-range__base { background:var(--color-border); }
    .price-range__selected { right:auto; left:var(--range-start,0%); width:calc(var(--range-end,100%) - var(--range-start,0%)); background:var(--color-primary); }
    .price-range__input { position:absolute; top:50%; right:0; left:0; width:100%; height:5px; margin:0; transform:translateY(-50%); appearance:none; -webkit-appearance:none; background:transparent; pointer-events:none; outline:none; }
    .price-range__input::-webkit-slider-runnable-track { height:5px; background:transparent; }
    .price-range__input::-moz-range-track { height:5px; border:0; background:transparent; }
    .price-range__input::-webkit-slider-thumb { width:20px; height:20px; margin-top:-7.5px; appearance:none; -webkit-appearance:none; border:3px solid var(--color-card-background); border-radius:50%; background:var(--color-primary); box-shadow:0 0 0 1px var(--color-primary),0 2px 6px color-mix(in srgb,var(--color-shadow) 28%,transparent); pointer-events:auto; cursor:grab; transition:box-shadow .16s,transform .16s; }
    .price-range__input::-moz-range-thumb { width:14px; height:14px; border:3px solid var(--color-card-background); border-radius:50%; background:var(--color-primary); box-shadow:0 0 0 1px var(--color-primary),0 2px 6px color-mix(in srgb,var(--color-shadow) 28%,transparent); pointer-events:auto; cursor:grab; transition:box-shadow .16s,transform .16s; }
    .price-range__input:active { z-index:5; }
    .price-range__input:active::-webkit-slider-thumb { cursor:grabbing; transform:scale(1.12); box-shadow:0 0 0 4px color-mix(in srgb,var(--color-primary) 18%,transparent); }
    .price-range__input:active::-moz-range-thumb { cursor:grabbing; transform:scale(1.12); box-shadow:0 0 0 4px color-mix(in srgb,var(--color-primary) 18%,transparent); }
    .price-range__input:focus-visible::-webkit-slider-thumb { box-shadow:0 0 0 4px color-mix(in srgb,var(--color-primary) 22%,transparent); }
    .price-range__input:focus-visible::-moz-range-thumb { box-shadow:0 0 0 4px color-mix(in srgb,var(--color-primary) 22%,transparent); }
    .price-range__input--min { z-index:3; }
    .price-range__input--max { z-index:2; }
    .price-range--disabled { opacity:.45; pointer-events:none; }
    .products-price-filter__limits { display:flex; justify-content:space-between; gap:.5rem; color:var(--color-text-muted); font-size:.58rem; }
    .products-filter__error { margin-top:.8rem; color:var(--color-danger,var(--color-text-muted)); font-size:.7rem; }
    .products-filter__footer { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-top:1.1rem; padding-top:.9rem; border-top:1px solid var(--color-border); }
    .products-filter__footer>span { color:var(--color-text-muted); font-size:.66rem; }
    .products-filter__footer button { display:inline-flex; align-items:center; justify-content:center; gap:.45rem; min-height:2.55rem; background:var(--color-primary); padding:0 1.1rem; color:var(--color-on-primary); font-size:.72rem; font-weight:800; transition:opacity .2s,transform .2s; }
    .products-filter__footer button:hover:not(:disabled) { opacity:.9; transform:translateY(-1px); }
    .products-filter__footer button:disabled { opacity:.5; }
    .attribute-filter { margin-bottom:1.4rem; border:1px solid var(--color-border); background:var(--color-card-background); }
    .attribute-filter__summary { display:flex; align-items:center; gap:.8rem; cursor:pointer; list-style:none; padding:1rem 1.15rem; }
    .attribute-filter__summary::-webkit-details-marker { display:none; }
    .attribute-filter__summary-icon { display:grid; width:2.5rem; height:2.5rem; flex:0 0 auto; place-items:center; background:var(--color-surface); color:var(--color-primary); }
    .attribute-filter__summary-copy { display:flex; min-width:0; flex:1; flex-direction:column; gap:.2rem; }
    .attribute-filter__summary-copy strong { color:var(--color-heading); font-size:.78rem; font-weight:850; }
    .attribute-filter__summary-copy small { color:var(--color-text-muted); font-size:.65rem; }
    .attribute-filter__selected-count { flex:0 0 auto; background:var(--color-surface); padding:.35rem .55rem; color:var(--color-primary); font-size:.62rem; font-weight:800; }
    .attribute-filter__chevron { color:var(--color-text-muted); transition:transform .2s; }
    .attribute-filter[open] .attribute-filter__chevron { transform:rotate(180deg); }
    .attribute-filter__body { border-top:1px solid var(--color-border); padding:1rem 1.15rem 1.15rem; }
    .attribute-filter__toolbar { display:flex; justify-content:space-between; gap:1rem; color:var(--color-text-muted); font-size:.66rem; }
    .attribute-filter__clear { color:var(--color-primary); font-weight:750; }
    .attribute-filter__grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:.8rem; margin-top:.9rem; }
    .attribute-filter__group { min-width:0; border:1px solid var(--color-border); padding:.85rem; }
    .attribute-filter__group legend { display:flex; align-items:center; justify-content:space-between; gap:.5rem; width:100%; color:var(--color-heading); font-size:.72rem; font-weight:800; }
    .attribute-filter__group-count { color:var(--color-text-muted); font-size:.6rem; font-weight:500; }
    .attribute-filter__options { display:flex; flex-wrap:wrap; gap:.4rem; margin-top:.7rem; }
    .attribute-filter__option { display:inline-flex; align-items:center; gap:.35rem; border:1px solid var(--color-border); padding:.35rem .5rem; color:var(--color-text); cursor:pointer; font-size:.65rem; transition:border-color .15s,background .15s; }
    .attribute-filter__option:hover,.attribute-filter__option--selected { border-color:var(--color-primary); background:color-mix(in srgb,var(--color-primary) 7%,var(--color-card-background)); }
    .attribute-filter__option input { width:.8rem; height:.8rem; accent-color:var(--color-primary); }
    .attribute-filter__option-name { line-height:1.5; }
    .attribute-filter__option-count { color:var(--color-text-muted); font-size:.58rem; }
    .attribute-filter__swatch { width:.7rem; height:.7rem; border:1px solid color-mix(in srgb,var(--color-text) 18%,transparent); border-radius:50%; }
    .products-error { display:flex; align-items:center; gap:.55rem; margin-bottom:1rem; border:1px solid var(--color-border); background:var(--color-card-background); padding:.8rem 1rem; color:var(--color-text); font-size:.75rem; }
    .products-results { min-width:0; }
    .products-results__heading { display:flex; align-items:end; justify-content:space-between; gap:1rem; margin-bottom:.9rem; padding-bottom:.8rem; border-bottom:1px solid var(--color-border); }
    .products-results__heading h2 span { margin-right:.25rem; color:var(--color-primary); font-variant-numeric:tabular-nums; }
    .products-results__count { color:var(--color-text-muted); font-size:.66rem; }
    .products-results-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:.85rem; }
    .products-card { display:flex; min-width:0; flex-direction:column; overflow:hidden; border:1px solid var(--color-card-border); background:var(--color-card-background); color:var(--color-text); text-decoration:none; transition:border-color .2s,box-shadow .2s,transform .2s; }
    .products-card:hover { border-color:var(--color-primary); box-shadow:0 10px 26px color-mix(in srgb,var(--color-shadow) 30%,transparent); transform:translateY(-3px); }
    .products-card:focus-visible { outline:2px solid var(--color-primary); outline-offset:3px; }
    .products-card__media { position:relative; display:grid; aspect-ratio:1/.94; place-items:center; overflow:hidden; margin:.55rem .55rem 0; background:var(--color-surface-alt); }
    .products-card__media>img { width:100%; height:100%; padding:.8rem; object-fit:contain; transition:transform .3s; }
    .products-card:hover .products-card__media>img { transform:scale(1.045); }
    .products-card__placeholder { display:grid; width:100%; height:100%; place-items:center; color:var(--color-text-muted); }
    .products-card__availability { position:absolute; top:.65rem; right:.65rem; display:inline-flex; align-items:center; gap:.35rem; border:1px solid var(--color-border); background:var(--color-card-background); padding:.3rem .5rem; color:var(--color-success); font-size:.6rem; font-weight:800; }
    .products-card__availability i { width:6px; height:6px; border-radius:50%; background:currentColor; }
    .products-card__availability--unavailable { color:var(--color-text-muted); }
    .products-card__quick-view { position:absolute; right:.65rem; bottom:.65rem; left:.65rem; display:flex; align-items:center; justify-content:center; gap:.35rem; min-height:2.2rem; background:color-mix(in srgb,var(--color-card-background) 94%,transparent); color:var(--color-primary); font-size:.68rem; font-weight:800; opacity:0; transform:translateY(5px); transition:opacity .2s,transform .2s; }
    .products-card:hover .products-card__quick-view,.products-card:focus-visible .products-card__quick-view { opacity:1; transform:translateY(0); }
    .products-card__content { display:flex; min-height:9.3rem; flex:1; flex-direction:column; padding:.85rem .9rem .8rem; }
    .products-card__brand { overflow:hidden; margin-bottom:.25rem; color:var(--color-primary); font-size:.63rem; font-weight:800; text-overflow:ellipsis; white-space:nowrap; }
    .products-card__content h3 { display:-webkit-box; min-height:3.1rem; overflow:hidden; margin:0; color:var(--color-heading); font-size:.79rem; font-weight:800; line-height:1.95; -webkit-box-orient:vertical; -webkit-line-clamp:2; }
    .products-card__bottom { display:flex; align-items:end; justify-content:space-between; gap:.45rem; margin-top:auto; padding-top:.7rem; border-top:1px solid var(--color-border); }
    .products-card__price { color:var(--color-price); font-size:.72rem; font-weight:850; line-height:1.8; font-variant-numeric:tabular-nums; }
    .products-card__detail { display:inline-flex; align-items:center; gap:.1rem; color:var(--color-text-muted); font-size:.58rem; white-space:nowrap; }
    .products-card:hover .products-card__detail { color:var(--color-primary); }
    .products-card-skeleton { min-height:19rem; border:1px solid var(--color-card-border); background:linear-gradient(110deg,var(--color-surface) 8%,var(--color-surface-alt) 18%,var(--color-surface) 33%); background-size:220% 100%; animation:products-shimmer 1.35s linear infinite; }
    @keyframes products-shimmer { to { background-position-x:-220%; } }
    .products-pagination { display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-top:1.4rem; border:1px solid var(--color-border); background:var(--color-card-background); padding:.7rem .85rem; color:var(--color-text-muted); font-size:.7rem; }
    .products-pagination>div { display:flex; gap:.4rem; }
    .products-pagination button:hover:not(:disabled) { border-color:var(--color-primary); background:var(--color-primary); color:var(--color-on-primary); }
    .products-pagination button:disabled { cursor:not-allowed; opacity:.35; }
    .products-empty-state { display:flex; min-height:17rem; flex-direction:column; align-items:center; justify-content:center; border:1px dashed var(--color-border); background:var(--color-surface-alt); padding:2rem 1rem; text-align:center; }
    .products-empty-state__icon { display:grid; width:3.5rem; height:3.5rem; place-items:center; border:1px solid var(--color-border); background:var(--color-card-background); color:var(--color-primary); }
    .products-empty-state h3 { margin-top:1rem; color:var(--color-heading); font-size:.95rem; font-weight:850; }
    .products-empty-state p { margin-top:.35rem; color:var(--color-text-muted); font-size:.75rem; }
    .products-empty-state button { min-height:2.5rem; margin-top:1.1rem; background:var(--color-primary); padding:0 1rem; color:var(--color-on-primary); font-size:.72rem; font-weight:800; }
    @media(max-width:1100px) { .products-filter__fields { grid-template-columns:repeat(2,minmax(0,1fr)); } .products-results-grid { grid-template-columns:repeat(3,minmax(0,1fr)); } .attribute-filter__grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
    @media(max-width:700px) {
      .products-results-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.6rem; }
      .products-card__content { min-height:8.7rem; padding:.7rem; }
      .products-card__bottom { align-items:flex-start; flex-direction:column; gap:.25rem; }
      .products-card__quick-view { display:none; }
    }
    @media(max-width:520px) {
      .products-categories,.products-filter { padding:.85rem; }
      .products-filter__fields { grid-template-columns:minmax(0,1fr); gap:.8rem; }
      .products-filter__footer { align-items:stretch; flex-direction:column; }
      .products-filter__footer button { width:100%; }
      .products-section-title { align-items:flex-start; }
      .products-category-list { grid-auto-columns:minmax(13rem,78%); }
      .products-results__heading { align-items:flex-start; flex-direction:column; gap:.35rem; }
      .products-card__content h3 { font-size:.72rem; }
      .products-card__price { font-size:.67rem; }
      .products-card__detail { display:none; }
      .attribute-filter__summary { gap:.55rem; padding:.8rem; }
      .attribute-filter__summary-icon { width:2.15rem; height:2.15rem; }
      .attribute-filter__summary-copy small { max-width:14rem; line-height:1.6; }
      .attribute-filter__body { padding:.8rem; }
      .attribute-filter__grid { grid-template-columns:minmax(0,1fr); }
      .attribute-filter__group { padding:.75rem; }
    }
    @media(max-width:360px) { .products-results-grid { gap:.45rem; } .products-card__media { margin:.35rem .35rem 0; } .products-card__content { padding:.6rem; } .products-card__availability { top:.4rem; right:.4rem; font-size:.54rem; } }
    @media(prefers-reduced-motion:reduce) { .products-category-tile,.products-card,.products-card__media img,.products-card__quick-view,.products-pagination button { transition:none!important; } .products-category-tile:hover,.products-card:hover { transform:none; } .products-card-skeleton { animation:none; } }
    .products-page { min-width:0; }
    .products-catalog-layout { display:grid; grid-template-columns:minmax(15rem,18rem) minmax(0,1fr); align-items:start; gap:1.25rem; }
    .products-sidebar,.products-main,.products-results { min-width:0; }
    .products-sidebar { display:flex; flex-direction:column; gap:1rem; }
    .products-filter { margin:0; padding:1rem; }
    .products-filter__heading { align-items:flex-start; margin-bottom:1rem; }
    .products-filter__heading h2 { font-size:.95rem; }
    .products-filter__fields { grid-template-columns:minmax(0,1fr); gap:.85rem; }
    .products-field input,.products-field select { min-height:2.75rem; }
    .products-price-filter { min-width:0; padding:.85rem; border:1px solid var(--color-border); background:var(--color-surface); }
    .products-price-filter__heading { align-items:flex-start; flex-direction:column; gap:.35rem; }
    .products-price-filter__heading strong { font-size:.76rem; white-space:normal; }
    .products-filter__footer { align-items:stretch; flex-direction:column; gap:.65rem; }
    .products-filter__footer button { width:100%; min-height:2.85rem; }
    .attribute-filter { margin:0; }
    .attribute-filter__summary { min-height:3.5rem; padding:.9rem; }
    .attribute-filter__summary-icon { width:2.2rem; height:2.2rem; }
    .attribute-filter__body { padding:.9rem; }
    .attribute-filter__grid { grid-template-columns:minmax(0,1fr); }
    .attribute-filter__group { min-width:0; padding:.75rem; }
    .attribute-filter__option { min-height:2.35rem; }
    .products-results__heading { align-items:center; margin-bottom:1rem; padding:.15rem 0 .9rem; }
    .products-results__heading h2 { font-size:1.08rem; }
    .products-results__count { text-align:left; }
    .products-results-grid { grid-template-columns:repeat(3,minmax(0,1fr)); gap:1rem; }
    .products-card { min-width:0; border-color:var(--color-card-border); }
    .products-card__media { aspect-ratio:1/1; margin:.45rem .45rem 0; background:var(--color-surface); }
    .products-card__content { min-height:9.5rem; padding:.9rem; }
    .products-card__content h3 { font-size:.8rem; line-height:1.85; overflow-wrap:anywhere; }
    .products-card__price { font-size:.78rem; overflow-wrap:anywhere; }
    .products-card__availability { top:.55rem; right:.55rem; }
    .products-card-skeleton { min-height:18rem; }
    .products-pagination { margin-top:1.2rem; }
    .products-category-tile { min-height:5rem; }
    .products-category-tile__image { width:3.6rem; height:3.6rem; }
    .products-category-list { grid-auto-columns:minmax(11rem,1fr); }
    .products-category-controls button,.products-pagination button { min-width:2.75rem; min-height:2.75rem; }
    .products-filter__reset,.attribute-filter__clear,.products-breadcrumb button,.products-category-back { min-height:2.5rem; }
    .products-filter__reset:focus-visible,.attribute-filter__clear:focus-visible,.products-breadcrumb button:focus-visible,.products-category-back:focus-visible,.products-category-controls button:focus-visible,.products-pagination button:focus-visible { outline:2px solid var(--color-primary); outline-offset:2px; }

    @media(max-width:1100px) {
      .products-catalog-layout { grid-template-columns:minmax(14rem,16rem) minmax(0,1fr); gap:1rem; }
      .products-results-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.8rem; }
      .products-card__content { min-height:9rem; }
    }

    @media(max-width:900px) {
      .products-catalog-layout { grid-template-columns:minmax(0,1fr); gap:1.1rem; }
      .products-sidebar { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); align-items:start; gap:.8rem; }
      .products-filter { grid-column:1/-1; }
      .products-filter__fields { grid-template-columns:repeat(2,minmax(0,1fr)); align-items:end; }
      .products-field--search,.products-price-filter { grid-column:1/-1; }
      .products-filter__footer { align-items:center; flex-direction:row; }
      .products-filter__footer button { width:auto; min-width:10rem; }
      .attribute-filter { grid-column:1/-1; }
      .attribute-filter__grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .products-results-grid { grid-template-columns:repeat(3,minmax(0,1fr)); gap:.8rem; }
    }

    @media(max-width:640px) {
      .products-categories { margin-bottom:1rem; padding:1rem; }
      .products-section-title { align-items:flex-start; }
      .products-section-title h2 { font-size:.95rem; }
      .products-section-title p { max-width:34rem; line-height:1.8; }
      .products-category-list { grid-auto-columns:minmax(12rem,78%); gap:.6rem; }
      .products-sidebar { grid-template-columns:minmax(0,1fr); gap:.7rem; }
      .products-filter { grid-column:auto; padding:.9rem; }
      .products-filter__heading { gap:.5rem; }
      .products-filter__reset { flex:0 0 auto; font-size:.65rem; }
      .products-filter__fields { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.75rem; }
      .products-field--search,.products-price-filter { grid-column:1/-1; }
      .products-field { font-size:.68rem; }
      .products-field input,.products-field select { height:2.85rem; }
      .products-price-filter { padding:.85rem; }
      .products-price-filter__heading { align-items:flex-start; flex-direction:row; flex-wrap:wrap; }
      .products-filter__footer { align-items:stretch; flex-direction:column; gap:.6rem; }
      .products-filter__footer>span { line-height:1.8; }
      .products-filter__footer button { width:100%; min-height:2.9rem; }
      .attribute-filter__summary { gap:.55rem; padding:.8rem; }
      .attribute-filter__summary-icon { width:2.15rem; height:2.15rem; }
      .attribute-filter__summary-copy small { max-width:14rem; line-height:1.6; }
      .attribute-filter__body { padding:.8rem; }
      .attribute-filter__grid { grid-template-columns:minmax(0,1fr); }
      .attribute-filter__group { padding:.75rem; }
      .products-results__heading { align-items:flex-start; flex-direction:column; gap:.35rem; }
      .products-results__heading h2 { font-size:1rem; }
      .products-results__count { text-align:right; }
      .products-results-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.65rem; }
      .products-card__media { margin:.35rem .35rem 0; }
      .products-card__content { min-height:8.6rem; padding:.65rem; }
      .products-card__content h3 { min-height:2.8rem; font-size:.73rem; line-height:1.8; }
      .products-card__bottom { align-items:flex-start; flex-direction:column; gap:.2rem; padding-top:.55rem; }
      .products-card__price { font-size:.7rem; line-height:1.7; }
      .products-card__detail,.products-card__quick-view { display:none; }
      .products-card__availability { top:.45rem; right:.45rem; padding:.25rem .4rem; font-size:.55rem; }
      .products-card-skeleton { min-height:15rem; }
      .products-pagination { gap:.5rem; padding:.6rem; }
      .products-pagination>span { font-size:.65rem; }
    }

    @media(max-width:360px) {
      .products-categories { padding:.75rem; }
      .products-filter { padding:.75rem; }
      .products-filter__heading { align-items:flex-start; flex-direction:column; }
      .products-filter__fields { grid-template-columns:minmax(0,1fr); }
      .products-field--search,.products-price-filter { grid-column:auto; }
      .products-results-grid { grid-template-columns:minmax(0,1fr); gap:.7rem; }
      .products-card { display:grid; grid-template-columns: minmax(6.5rem,.85fr) minmax(0,1.15fr); align-items:stretch; }
      .products-card__media { aspect-ratio:1/1; margin:.4rem 0 .4rem .4rem; }
      .products-card__content { min-height:0; justify-content:center; padding:.65rem; }
      .products-card__content h3 { min-height:0; margin-bottom:.55rem; }
      .products-card__bottom { margin-top:0; }
      .products-card__availability { top:.35rem; right:.35rem; }
      .products-card-skeleton { min-height:10rem; }
      .products-pagination { align-items:center; }
    }

    @media(prefers-reduced-motion:reduce) {
      .products-category-tile,.products-card,.products-card__media img,.products-card__quick-view,.products-pagination button { transition:none!important; }
      .products-category-tile:hover,.products-card:hover { transform:none; }
    }

    .products-categories,.products-filter,.attribute-filter,.products-results__heading {
      animation:products-soft-enter .48s cubic-bezier(.2,.7,.2,1) both;
    }
    .products-categories { animation-delay:.1s; }
    .products-filter { animation-delay:.08s; }
    .attribute-filter { animation-delay:.14s; }
    .products-results__heading { animation-delay:.12s; }
    .products-category-tile {
      box-shadow:0 5px 18px color-mix(in srgb,var(--color-shadow) 24%,transparent);
      transition:transform .24s ease,border-color .24s ease,box-shadow .24s ease,background-color .24s ease;
      animation:products-soft-enter .48s cubic-bezier(.2,.7,.2,1) both;
    }
    .products-category-tile:hover {
      box-shadow:0 15px 32px color-mix(in srgb,var(--color-shadow) 60%,transparent);
      transform:translateY(-4px);
    }
    .products-category-tile__image { transition:background-color .22s ease; }
    .products-category-tile__image img { transition:transform .35s cubic-bezier(.2,.7,.2,1); }
    .products-category-tile:hover .products-category-tile__image img { transform:scale(1.045); }
    .products-card {
      box-shadow:0 5px 18px color-mix(in srgb,var(--color-shadow) 24%,transparent);
      transition:transform .24s ease,border-color .24s ease,box-shadow .24s ease,background-color .24s ease;
      animation:products-soft-enter .48s cubic-bezier(.2,.7,.2,1) both;
    }
    .products-card:nth-child(4n+2) { animation-delay:.045s; }
    .products-card:nth-child(4n+3) { animation-delay:.09s; }
    .products-card:nth-child(4n+4) { animation-delay:.135s; }
    .products-card:hover {
      border-color:var(--color-primary);
      box-shadow:0 15px 32px color-mix(in srgb,var(--color-shadow) 60%,transparent);
      transform:translateY(-4px);
    }
    .products-card__media { background:var(--color-surface-alt); }
    .products-card__media>img { transition:transform .35s cubic-bezier(.2,.7,.2,1); }
    .products-card:hover .products-card__media>img { transform:scale(1.055); }
    .products-card__quick-view { transition:opacity .2s ease,transform .2s ease,background-color .2s ease; }
    .products-filter,.attribute-filter {
      box-shadow:0 4px 16px color-mix(in srgb,var(--color-shadow) 18%,transparent);
      transition:border-color .22s ease,box-shadow .22s ease;
    }
    .products-filter:focus-within,.attribute-filter:focus-within {
      border-color:color-mix(in srgb,var(--color-primary) 55%,var(--color-border));
    }
    .products-field input,.products-field select,.products-filter__footer button,.products-pagination button,.attribute-filter__option {
      transition:border-color .2s ease,background-color .2s ease,color .2s ease,box-shadow .2s ease,transform .2s ease;
    }
    .products-pagination button:hover:not(:disabled) { transform:translateY(-1px); }
    @keyframes products-soft-enter {
      from { opacity:0; filter:blur(3px); }
      to { opacity:1; filter:blur(0); }
    }

    .products-filter-panel { display:block; min-width:0; }
    .products-filter-panel__toggle { position:absolute; width:1px; height:1px; opacity:0; pointer-events:none; }
    .products-filter-panel__backdrop,.products-filter-panel__drawer-heading { display:none; }
    .products-filter-panel__summary { display:none; }
    .products-filter-panel__content { display:grid; grid-template-columns:minmax(0,1fr); gap:1rem; }

    @media(min-width:901px) {
      .products-filter-panel { overflow:visible; border:0; background:transparent; box-shadow:none; }
      .products-filter-panel__summary { display:none; }
      .products-filter-panel__content { display:grid; grid-template-columns:minmax(0,1fr); gap:1rem; padding:0; }
    }

    @media(max-width:900px) {
      .products-sidebar { display:block; }
      .products-filter-panel {
        overflow:hidden;
        border:1px solid var(--color-border);
        background:var(--color-card-background);
        box-shadow:0 4px 16px color-mix(in srgb,var(--color-shadow) 18%,transparent);
      }
      .products-filter-panel__summary {
        display:flex;
        min-height:4.25rem;
        align-items:center;
        gap:.75rem;
        padding:.75rem .9rem;
        cursor:pointer;
        list-style:none;
      }
      .products-filter-panel__summary-icon {
        display:grid;
        width:2.6rem;
        height:2.6rem;
        flex:0 0 auto;
        place-items:center;
        background:var(--color-surface);
        color:var(--color-primary);
      }
      .products-filter-panel__summary-copy {
        display:flex;
        min-width:0;
        flex:1;
        flex-direction:column;
        gap:.2rem;
      }
      .products-filter-panel__summary-copy strong { color:var(--color-heading); font-size:.78rem; font-weight:850; }
      .products-filter-panel__summary-copy small { color:var(--color-text-muted); font-size:.64rem; line-height:1.6; }
      .products-filter-panel__summary-action {
        flex:0 0 auto;
        border:1px solid var(--color-border);
        padding:.4rem .55rem;
        color:var(--color-primary);
        font-size:.65rem;
        font-weight:800;
      }
      .products-filter-panel__chevron { display:grid; flex:0 0 auto; color:var(--color-text-muted); transition:transform .2s ease; }
      .products-filter-panel__content { display:none; padding:.75rem; }
      .products-filter-panel__backdrop { display:none; }
      .products-filter-panel__toggle:checked ~ .products-filter-panel__backdrop { display:block; position:fixed; inset:0; z-index:1000; background:color-mix(in srgb,var(--color-shadow) 58%,transparent); }
      .products-filter-panel__toggle:checked ~ .products-filter-panel__content { position:fixed; top:0; right:0; bottom:0; z-index:1001; display:flex; width:min(88vw,26rem); max-width:100%; flex-direction:column; gap:.75rem; overflow-x:hidden; overflow-y:auto; overscroll-behavior:contain; padding:1rem; border-left:1px solid var(--color-border); background:var(--color-card-background); box-shadow:-12px 0 36px color-mix(in srgb,var(--color-shadow) 28%,transparent); }
      .products-filter-panel__drawer-heading { display:flex; flex:0 0 auto; align-items:center; justify-content:space-between; gap:1rem; padding-bottom:.8rem; border-bottom:1px solid var(--color-border); color:var(--color-heading); }
      .products-filter-panel__close { display:inline-flex; align-items:center; gap:.3rem; padding:.4rem .55rem; border:1px solid var(--color-border); color:var(--color-text-muted); cursor:pointer; font-size:.72rem; }
      .products-filter-panel__toggle:checked ~ .products-filter-panel__summary { border-bottom:1px solid var(--color-border); }
      .products-filter-panel__toggle:checked ~ .products-filter-panel__summary .products-filter-panel__chevron { transform:rotate(180deg); }
      .products-filter { min-width:0; padding:.9rem; }
      .attribute-filter { min-width:0; margin:0; }
      .products-filter__fields { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .products-field--search,.products-price-filter { grid-column:1/-1; }
      .products-results-grid { grid-template-columns:repeat(3,minmax(0,1fr)); }
    }

    @media(max-width:640px) {
      .products-categories { padding:.85rem; }
      .products-section-title { align-items:flex-start; }
      .products-section-title p { max-width:100%; }
      .products-category-list { grid-auto-columns:minmax(11.5rem,82%); }
      .products-filter-panel__summary { gap:.55rem; padding:.7rem; }
      .products-filter-panel__summary-copy strong { font-size:.74rem; }
      .products-filter-panel__summary-copy small { font-size:.6rem; }
      .products-filter-panel__summary-action { padding:.35rem .45rem; }
      .products-filter-panel__content { padding:.6rem; }
      .products-filter__heading { align-items:flex-start; flex-wrap:wrap; }
      .products-filter__fields { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.7rem; }
      .products-filter__footer { align-items:stretch; flex-direction:column; }
      .products-filter__footer button { width:100%; }
      .attribute-filter__grid { grid-template-columns:minmax(0,1fr); }
      .products-results__heading { align-items:flex-start; flex-direction:column; gap:.3rem; }
      .products-results-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.6rem; }
      .products-card__content { min-height:8.4rem; padding:.65rem; }
      .products-card__content h3 { min-height:2.7rem; font-size:.72rem; }
      .products-card__bottom { align-items:flex-start; flex-direction:column; gap:.2rem; }
      .products-card__price { font-size:.69rem; }
      .products-card__detail,.products-card__quick-view { display:none; }
      .products-pagination { gap:.5rem; }
    }

    @media(max-width:420px) {
      .products-categories { padding:.7rem; }
      .products-category-list { grid-auto-columns:minmax(10.5rem,88%); }
      .products-filter-panel__summary-copy small { max-width:13rem; }
      .products-filter-panel__summary-action { font-size:.6rem; }
      .products-filter__fields { grid-template-columns:minmax(0,1fr); }
      .products-field--search,.products-price-filter { grid-column:auto; }
      .products-filter__heading { flex-direction:column; }
      .products-results-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.55rem; }
      .products-card { display:flex; flex-direction:column; align-items:stretch; }
      .products-card__media { aspect-ratio:1/.94; margin:.35rem .35rem 0; }
      .products-card__content { min-height:8rem; justify-content:space-between; padding:.55rem; }
      .products-card__content h3 { min-height:2.6rem; margin-bottom:.35rem; font-size:.68rem; line-height:1.75; }
      .products-card__bottom { margin-top:auto; padding-top:.4rem; }
      .products-card__price { font-size:.66rem; }
      .products-card__availability { top:.35rem; right:.35rem; }
      .products-card-skeleton { min-height:9rem; }
      .products-pagination { align-items:center; }
    }

    @media(prefers-reduced-motion:reduce) {
      .products-filter-panel__chevron { transition:none!important; }
    }
    @media(prefers-reduced-motion:reduce) {
      .products-categories,.products-filter,.attribute-filter,.products-results__heading,.products-category-tile,.products-card {
        animation:none!important;
      }
      .products-category-tile,.products-card,.products-category-tile__image img,.products-card__media>img,.products-card__quick-view,.products-filter__footer button,.products-pagination button {
        transition:none!important;
      }
      .products-category-tile:hover,.products-card:hover,.products-pagination button:hover:not(:disabled) { transform:none; }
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
        this.restoreCategoryPath(this.filters.controls.category.value);
      },
      error: () => undefined,
    });
    this.api.getBrands().subscribe({ next: items => this.brands.set(items), error: () => undefined });
    this.route.queryParamMap.subscribe(params => {
      const minPrice = this.readQueryNumber(params.get('minPrice'));
      const maxPrice = this.readQueryNumber(params.get('maxPrice'));
      this.filters.patchValue({
        search: params.get('search') ?? '',
        category: params.get('category') ?? '',
        brand: params.get('brand') ?? '',
        sort: params.get('sort') ?? 'newest',
        minPrice: minPrice ?? this.priceFloor(),
        maxPrice: maxPrice ?? this.priceLimit(),
      }, { emitEvent: false });
      if (minPrice !== null) this.filters.controls.minPrice.markAsDirty();
      if (maxPrice !== null) this.filters.controls.maxPrice.markAsDirty();
      this.selectedAttributeFilters.set(params.getAll('attr'));
      this.page.set(Math.max(1, this.readQueryNumber(params.get('page')) ?? 1));
      this.filterError.set('');
      this.restoreCategoryPath(this.filters.controls.category.value);
      this.loadFilters();
      this.load();
    });
  }

  private readQueryNumber(value: string | null): number | null {
    if (value === null || value.trim() === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }

  private restoreCategoryPath(slug: string): void {
    if (!slug) {
      this.categoryPath.set([]);
      return;
    }
    const findPath = (items: StoreCategory[], path: StoreCategory[] = []): StoreCategory[] | null => {
      for (const item of items) {
        const nextPath = [...path, item];
        if (item.slug === slug) return nextPath;
        const nested = findPath(item.children ?? [], nextPath);
        if (nested) return nested;
      }
      return null;
    };
    this.categoryPath.set(findPath(this.categories()) ?? []);
  }

  private syncUrl(): void {
    const values = this.filters.getRawValue();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: values.search || null,
        category: values.category || null,
        brand: values.brand || null,
        sort: values.sort === 'newest' ? null : values.sort,
        minPrice: values.minPrice > this.priceFloor() ? values.minPrice : null,
        maxPrice: values.maxPrice < this.priceLimit() ? values.maxPrice : null,
        attr: this.selectedAttributeFilters().length ? this.selectedAttributeFilters() : null,
        page: this.page() > 1 ? this.page() : null,
      },
      queryParamsHandling: 'merge',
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
    this.categoryPath.update(path => [...path, category]);
    this.filters.controls.category.setValue(category.slug);
    this.selectedAttributeFilters.set([]);
    this.page.set(1);
    this.syncUrl();
  }
  protected goToRoot(): void {
    this.categoryPath.set([]);
    this.filters.controls.category.setValue('');
    this.selectedAttributeFilters.set([]);
    this.page.set(1);
    this.syncUrl();
  }
  protected goToParentCategory(): void {
    this.categoryPath.update(path => path.slice(0, -1));
    this.filters.controls.category.setValue(this.categoryPath().at(-1)?.slug ?? '');
    this.selectedAttributeFilters.set([]);
    this.page.set(1);
    this.syncUrl();
  }
  protected goToPath(index: number): void {
    this.categoryPath.update(path => path.slice(0, index + 1));
    this.filters.controls.category.setValue(this.categoryPath().at(-1)?.slug ?? '');
    this.page.set(1);
    this.syncUrl();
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
  protected clearAttributeFilters(): void { this.selectedAttributeFilters.set([]); this.page.set(1); this.syncUrl(); }
  protected toggleAttributeFilter(code: string, value: string, checked: boolean): void {
    const key = `${code}:${value}`;
    this.selectedAttributeFilters.update(items => checked ? [...new Set([...items, key])] : items.filter(item => item !== key));
    this.page.set(1);
    this.syncUrl();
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
    this.syncUrl();
  }
  protected clearFilters(): void {
    this.filters.reset({ search: '', category: '', brand: '', sort: 'newest', minPrice: this.priceFloor(), maxPrice: this.priceLimit() });
    this.filterError.set('');
    this.categoryPath.set([]);
    this.selectedAttributeFilters.set([]);
    this.page.set(1);
    this.syncUrl();
  }
  protected changePage(page: number): void {
    if (page < 1 || page > this.totalPages() || this.loading()) return;
    this.page.set(page);
    this.syncUrl();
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
