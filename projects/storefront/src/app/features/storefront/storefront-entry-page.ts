import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, Renderer2, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RouterLink } from '@angular/router';
import { BlogApiService } from '../../../../../admin/src/app/core/blog/blog-api.service';
import { PublicBlogPostList } from '../../../../../admin/src/app/core/blog/blog.models';
import { MediaApiService } from '../../../../../admin/src/app/core/media/media-api.service';
import { StorefrontCopyState } from './storefront-copy-state';
import { SiteSettingsApiService } from '../../../../../admin/src/app/core/settings/site-settings-api.service';
import { PublicSite } from '../../../../../admin/src/app/core/settings/site-settings.models';
import { StoreApiService } from '../../../../../admin/src/app/core/store/store-api.service';
import { StoreCategory, StoreProductListItem } from '../../../../../admin/src/app/core/store/store.models';
import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-storefront-entry',
  imports: [RouterLink, IconComponent],
  template: `
    <section class="home-shell" aria-label="صفحه اصلی فروشگاه">
      @if (isStaticEditMode()) { <div class="sticky top-0 z-50 flex items-center justify-between gap-3 border border-indigo-300 bg-white p-3 text-sm shadow-lg" dir="rtl"><span class="font-semibold text-slate-800">حالت ویرایش درجا · متن‌ها را در محل خود تغییر دهید</span><button type="button" (click)="saveStaticPage()" [disabled]="savingStaticPage()" class="rounded-lg bg-indigo-600 px-4 py-2 font-bold text-white disabled:opacity-50">{{ savingStaticPage() ? 'در حال ذخیره…' : 'ذخیره تغییرات' }}</button></div> }
      @if (siteError()) {
        <div role="alert" class="home-alert">
          {{ siteError() }}
          <button type="button" (click)="loadPublicSite()" class="font-bold underline">تلاش دوباره</button>
        </div>
      }

      @if (homePageLoading()) {
        <div class="flex min-h-[50vh] items-center justify-center text-sm text-slate-500">در حال بارگذاری صفحه اصلی...</div>
      } @else {
      <section class="home-hero">
        <div class="home-hero__copy">
          <p class="home-eyebrow"><span class="home-eyebrow__dot"></span> <span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('hero.eyebrow', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('hero.eyebrow', 'به فروشگاه خوش اومدی') }}</span></p>
          <h1><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('hero.title', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('hero.title', 'برای خرید بعدی‌ات، از اینجا شروع کن.') }}</span></h1>
          <p class="home-hero__description"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('hero.subtitle', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('hero.subtitle', 'محصولات رو ببین، قیمت و مشخصاتشون رو بررسی کن و بعد با خیال راحت‌تر تصمیم بگیر.') }}</span></p>
          <div class="home-hero__actions">
            @if (isStaticEditMode()) { <label class="w-full text-xs font-semibold text-slate-600">نشانی دکمه محصولات<input dir="ltr" [value]="staticUrl('hero.primaryLink', '/products')" (change)="updateStaticUrl('hero.primaryLink', $event)" class="mt-1 h-9 w-full rounded border border-indigo-200 bg-white px-2 text-slate-900"></label> }
            <a [href]="staticUrl('hero.primaryLink', '/products')" class="home-button home-button--primary"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('hero.primaryLabel', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('hero.primaryLabel', 'دیدن محصولات') }}</span> <app-icon name="arrow-left" size="16" /></a>
            @if (isStaticEditMode()) { <label class="w-full text-xs font-semibold text-slate-600">نشانی دکمه راهنمای خرید<input dir="ltr" [value]="staticUrl('hero.secondaryLink', '/blog')" (change)="updateStaticUrl('hero.secondaryLink', $event)" class="mt-1 h-9 w-full rounded border border-indigo-200 bg-white px-2 text-slate-900"></label> }
            <a [href]="staticUrl('hero.secondaryLink', '/blog')" class="home-button home-button--quiet"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('hero.secondaryLabel', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('hero.secondaryLabel', 'مطالب و راهنماها') }}</span></a>
          </div>
          <div class="home-hero__meta">
            <span><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('hero.metaPrimary', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('hero.metaPrimary', 'محصولات تازه فروشگاه') }}</span></span><span class="home-meta-separator"></span><span><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('hero.metaSecondary', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('hero.metaSecondary', 'نکته‌ها و راهنماهای خرید') }}</span></span>
          </div>
        </div>

        <div class="home-hero__visual" aria-label="نمونه‌ای از محصولات فروشگاه">
          <div class="home-hero__visual-heading">
            <span>یه نگاهی به محصولات بنداز</span>
            <span class="home-hero__visual-count">۰۱ — ۰۳</span>
          </div>
          <div class="home-hero__product-stage">
            @if (products()[0]; as product) {
              <a [routerLink]="['/products', product.slug]" class="home-hero__product-card home-hero__product-card--main" [attr.aria-label]="'مشاهده محصول ' + product.name">
                <div class="home-hero__product-image">
                  @if (product.imageMediaId) {
                    <img [src]="productImageUrl(product.imageMediaId)" [alt]="product.imageAlt || ''" loading="eager" decoding="async">
                  } @else {
                    <app-icon name="package" size="42" />
                  }
                </div>
                <div class="home-hero__product-info">
                  <span>از محصولات فروشگاه</span>
                  <strong>{{ product.name }}</strong>
                  <small>{{ priceRange(product) }}</small>
                </div>
              </a>
            } @else {
              <div class="home-hero__product-empty">
                <app-icon name="package" size="38" />
                <strong>محصولات فروشگاه</strong>
                <span>برای دیدن مجموعه، وارد فروشگاه شوید.</span>
              </div>
            }
            @if (products()[1]; as product) {
              <a [routerLink]="['/products', product.slug]" class="home-hero__product-card home-hero__product-card--top" [attr.aria-label]="'مشاهده محصول ' + product.name">
                <div class="home-hero__product-image">
                  @if (product.imageMediaId) {
                    <img [src]="productImageUrl(product.imageMediaId)" [alt]="product.imageAlt || ''" loading="eager" decoding="async">
                  } @else {
                    <app-icon name="package" size="30" />
                  }
                </div>
                <div class="home-hero__product-info">
                  <span>{{ product.brandName || 'از محصولات فروشگاه' }}</span>
                  <strong>{{ product.name }}</strong>
                </div>
              </a>
            }
            @if (products()[2]; as product) {
              <a [routerLink]="['/products', product.slug]" class="home-hero__product-card home-hero__product-card--bottom" [attr.aria-label]="'مشاهده محصول ' + product.name">
                <div class="home-hero__product-image">
                  @if (product.imageMediaId) {
                    <img [src]="productImageUrl(product.imageMediaId)" [alt]="product.imageAlt || ''" loading="eager" decoding="async">
                  } @else {
                    <app-icon name="package" size="30" />
                  }
                </div>
                <div class="home-hero__product-info">
                  <span>{{ product.brandName || 'پیشنهاد فروشگاه' }}</span>
                  <strong>{{ product.name }}</strong>
                </div>
              </a>
            }
          </div>
          <span class="home-hero__visual-note"><app-icon name="sparkles" size="14" /> چند محصول برای شروع</span>
        </div>
      </section>

      @if (categories().length) {
        <section class="home-section home-categories" aria-labelledby="home-categories-title">
          <div class="home-section-heading">
            <div>
              <p class="home-section-kicker"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('categories.eyebrow', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('categories.eyebrow', 'دسته‌بندی‌ها') }}</span></p>
              <h2 id="home-categories-title"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('categories.title', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('categories.title', 'از کجا شروع کنیم؟') }}</span></h2>
            </div>
            <a routerLink="/products" class="home-text-link"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('categories.allLabel', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('categories.allLabel', 'مشاهده همه محصولات') }}</span> <app-icon name="arrow-left" size="16" /></a>
          </div>
          <div class="home-category-grid">
            @for (category of categories().slice(0, 6); track category.id) {
              <a [routerLink]="['/categories', category.slug]" class="home-category">
                <span class="home-category__image">
                  @if (category.imageMediaId) {
                    <img [src]="categoryImageUrl(category.imageMediaId)" [alt]="category.imageAlt || category.name" loading="lazy" decoding="async">
                  } @else {
                    <app-icon name="image" size="28" />
                  }
                </span>
                <span class="home-category__name">{{ category.name }}</span>
                <span class="home-category__count">{{ category.productCount.toLocaleString('fa-IR') }} محصول</span>
              </a>
            }
          </div>
        </section>
      }


      <section class="home-section" aria-labelledby="home-products-title">
        <div class="home-section-heading">
          <div>
            <p class="home-section-kicker"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('products.eyebrow', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('products.eyebrow', 'برای انتخاب بهتر') }}</span></p>
            <h2 id="home-products-title"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('products.title', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('products.title', 'تازه‌های فروشگاه') }}</span></h2>
          </div>
          <a routerLink="/products" class="home-text-link"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('products.allLabel', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('products.allLabel', 'همه محصولات') }}</span> <app-icon name="arrow-left" size="16" /></a>
        </div>
        @if (productsLoading()) {
          <div class="home-product-grid" aria-label="در حال بارگذاری محصولات">
            @for (item of skeletons; track item) { <div class="home-product-skeleton"></div> }
          </div>
        } @else if (products().length) {
          <div class="home-product-grid">
            @for (product of products().slice(0, 4); track product.id) {
              <a [routerLink]="['/products', product.slug]" class="home-product-card">
                <span class="home-product-card__image">
                  @if (product.imageMediaId) {
                    <img [src]="productImageUrl(product.imageMediaId)" [alt]="product.imageAlt || product.name" loading="lazy" decoding="async">
                  } @else {
                    <span class="home-image-placeholder" aria-hidden="true"><app-icon name="image" size="28" /></span>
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
        } @else {
          <div class="home-empty-state">در حال حاضر محصولی برای نمایش وجود ندارد.</div>
        }
      </section>


      <section class="home-editorial">
        <div class="home-editorial__copy">
          <p class="home-section-kicker"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('editorial.eyebrow', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('editorial.eyebrow', 'مقالات فروشگاه') }}</span></p>
          <h2><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('editorial.title', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('editorial.title', 'قبل از خرید، بیشتر بدانید.') }}</span></h2>
          <p><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('editorial.description', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('editorial.description', 'راهنماها و مطالب کاربردی را بخوانید تا با اطلاعات کامل‌تری انتخاب کنید.') }}</span></p>
          <a [href]="staticUrl('editorial.buttonLink', '/blog')" class="home-button home-button--outline"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="stopStaticEditClick($event)" (blur)="updateStaticText('editorial.buttonLabel', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('editorial.buttonLabel', 'رفتن به مقالات') }}</span> <app-icon name="arrow-left" size="16" /></a>
        </div>
        <div class="home-editorial__posts">
          @if (blogLoading()) {
            @for (item of blogSkeletons; track item) { <div class="home-post-skeleton"></div> }
          } @else if (latestPosts().length) {
            @for (post of latestPosts().slice(0, 3); track post.slug) {
              <a [routerLink]="['/blog', post.slug]" class="home-post">
                @if (post.coverMediaId) {
                  <img [src]="coverUrl(post.coverMediaId)" [alt]="post.coverAlt || post.title" loading="lazy" decoding="async">
                } @else {
                  <span class="home-post__placeholder" aria-hidden="true"><app-icon name="newspaper" size="28" /></span>
                }
                <span class="home-post__content">
                  @if (post.categoryName) { <span class="home-post__category">{{ post.categoryName }}</span> }
                  <strong>{{ post.title }}</strong>
                  <span class="home-post__summary">{{ post.summary }}</span>
                </span>
                <app-icon class="home-post__arrow" name="arrow-up-right" size="18" />
              </a>
            }
          } @else {
            <div class="home-post-empty">هنوز مطلبی منتشر نشده است.</div>
          }
        </div>
      </section>

      @if (site()?.enamad; as enamad) {
        <div class="home-trust-mark">
          <a [href]="enamad.linkUrl" target="_blank" rel="noopener noreferrer" aria-label="اعتبارسنجی نشان اینماد">
            <img [src]="enamad.imageUrl" alt="نشان اعتماد الکترونیکی" loading="lazy" decoding="async">
          </a>
        </div>
      }
      }
    </section>
  `,
  
})
export class StorefrontEntryPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly editMode = signal(false);
  private readonly savingStaticPage = signal(false);
  private readonly api = inject(SiteSettingsApiService);
  private readonly blogApi = inject(BlogApiService);
  private readonly mediaApi = inject(MediaApiService);
  private readonly storeApi = inject(StoreApiService);
  private readonly renderer = inject(Renderer2);
  private readonly document = inject(DOCUMENT);

  protected readonly homePage = signal<StorefrontCopyState | null>(null);
  protected readonly homePageLoading = signal(true);
  protected readonly site = signal<PublicSite | null>(null);
  protected readonly latestPosts = signal<PublicBlogPostList[]>([]);
  protected readonly products = signal<StoreProductListItem[]>([]);
  protected readonly categories = signal<StoreCategory[]>([]);
  protected readonly siteError = signal('');
  protected readonly productsLoading = signal(true);
  protected readonly blogLoading = signal(true);
  protected readonly skeletons = [1, 2, 3, 4];
  protected readonly blogSkeletons = [1, 2, 3];
  private faviconLink: HTMLLinkElement | null = null;

  ngOnInit(): void {
    this.editMode.set(false);
    this.loadPublicSite();
    this.homePageLoading.set(false);
    this.loadLegacyHomeData();
  }

  private loadLegacyHomeData(): void {
    this.storeApi.getProducts(1, 8, { sort: 'newest' }).subscribe({
      next: result => { this.products.set(result.items); this.productsLoading.set(false); },
      error: () => this.productsLoading.set(false),
    });
    this.storeApi.getCategories().subscribe({
      next: items => this.categories.set(items.slice(0, 6)),
      error: () => undefined,
    });
    this.blogApi.getPublished(1, 3, { sort: 'newest' }).subscribe({
      next: result => { this.latestPosts.set(result.items); this.blogLoading.set(false); },
      error: () => this.blogLoading.set(false),
    });
  }

  protected isStaticEditMode(): boolean { return this.editMode(); }

  protected stopStaticEditClick(event: Event): void {
    if (!this.isStaticEditMode()) return;
    event.preventDefault();
    event.stopPropagation();
  }

  protected staticSlotMediaId(key: string): string | null { return this.homePage()?.slots.find(slot => slot.key === key)?.mediaId ?? null; }

  protected updateStaticUrl(key: string, event: Event): void {
    if (!this.editMode()) return;
    const url = (event.target as HTMLInputElement).value.trim();
    const current = this.homePage(); if (!current) return;
    const slots = current.slots.map(slot => slot.key === key ? { ...slot, type: 'link' as const, url } : slot);
    if (!slots.some(slot => slot.key === key)) slots.push({ key, type: 'link', text: null, url, mediaId: null, imageUrl: null, alt: null });
    this.homePage.set({ ...current, slots });
  }

  protected updateStaticImage(key: string, ids: string[]): void {
    if (!this.editMode()) return;
    const current = this.homePage(); if (!current) return;
    const mediaId = ids[0] ?? null;
    const slots = current.slots.map(slot => slot.key === key ? { ...slot, type: 'image' as const, mediaId } : slot);
    if (!slots.some(slot => slot.key === key)) slots.push({ key, type: 'image', text: null, url: null, mediaId, imageUrl: null, alt: null });
    this.homePage.set({ ...current, slots });
  }

  protected updateStaticAlt(key: string, event: Event): void {
    if (!this.editMode()) return;
    const alt = (event.target as HTMLInputElement).value;
    const current = this.homePage(); if (!current) return;
    const slots = current.slots.map(slot => slot.key === key ? { ...slot, type: 'image' as const, alt } : slot);
    if (!slots.some(slot => slot.key === key)) slots.push({ key, type: 'image', text: null, url: null, mediaId: null, imageUrl: null, alt });
    this.homePage.set({ ...current, slots });
    this.siteError.set('');
  }

  protected updateStaticText(key: string, event: Event): void {
    if (!this.editMode()) return;
    const text = (event.target as HTMLElement).innerText;
    const current = this.homePage();
    if (!current) return;
    const slots = current.slots.map(slot => slot.key === key ? { ...slot, text } : slot);
    if (!slots.some(slot => slot.key === key)) slots.push({ key, type: 'text', text, url: null, mediaId: null, imageUrl: null, alt: null });
    this.homePage.set({ ...current, slots });
  }

  protected saveStaticPage(): void {}

  protected staticText(key: string, fallback: string): string {
    const value = this.homePage()?.slots.find(slot => slot.key === key)?.text;
    return typeof value === 'string' && value.trim() ? value : fallback;
  }

  protected staticUrl(key: string, fallback: string): string {
    const value = this.homePage()?.slots.find(slot => slot.key === key)?.url;
    return value?.trim() ? value : fallback;
  }

  protected staticSlotImageUrl(key: string): string | null {
    return this.homePage()?.slots.find(slot => slot.key === key)?.imageUrl ?? null;
  }

  protected staticSlotAlt(key: string, fallback: string): string {
    return this.homePage()?.slots.find(slot => slot.key === key)?.alt || fallback;
  }

  protected loadPublicSite(): void {
    this.siteError.set('');
    this.api.getPublicSite().subscribe({
      next: site => {
        this.site.set(site);
        if (site.faviconMediaId) {
          if (!this.faviconLink) {
            this.faviconLink = this.renderer.createElement('link') as HTMLLinkElement;
            this.renderer.setAttribute(this.faviconLink, 'rel', 'icon');
            this.renderer.setAttribute(this.faviconLink, 'type', 'image/png');
            this.renderer.appendChild(this.document.head, this.faviconLink);
          }
          this.renderer.setAttribute(this.faviconLink, 'href', '/api/site/favicon.png?size=32');
        }
      },
      error: (error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : 0;
        this.siteError.set(status ? `دریافت تنظیمات فروشگاه ناموفق بود (HTTP ${status}).` : 'ارتباط با API فروشگاه برقرار نشد؛ مطمئن شوید بک‌اند در حال اجراست.');
      },
    });
  }

  ngOnDestroy(): void {
    if (this.faviconLink) this.renderer.removeChild(this.document.head, this.faviconLink);
  }

  protected productImageUrl(mediaId: string): string { return this.storeApi.imageUrl(mediaId, true); }
  protected categoryImageUrl(mediaId: string): string { return this.storeApi.imageUrl(mediaId, true); }
  protected coverUrl(mediaId: string): string { return this.mediaApi.fileUrl(mediaId, true); }
  protected priceRange(product: StoreProductListItem): string {
    const min = product.minPrice.toLocaleString('fa-IR');
    const max = product.maxPrice.toLocaleString('fa-IR');
    return min === max ? `${min} تومان` : `از ${min} تا ${max} تومان`;
  }
}
