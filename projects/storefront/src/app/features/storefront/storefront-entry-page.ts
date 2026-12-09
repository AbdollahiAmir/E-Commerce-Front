import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, Renderer2, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BlogApiService } from '../../../../../admin/src/app/core/blog/blog-api.service';
import { PublicBlogPostList } from '../../../../../admin/src/app/core/blog/blog.models';
import { MediaApiService } from '../../../../../admin/src/app/core/media/media-api.service';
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
      @if (siteError()) {
        <div role="alert" class="home-alert">
          {{ siteError() }}
          <button type="button" (click)="loadPublicSite()" class="font-bold underline">تلاش دوباره</button>
        </div>
      }

      <section class="home-hero">
        <div class="home-hero__copy">
          <p class="home-eyebrow"><span class="home-eyebrow__dot"></span> فروشگاه آنلاین</p>
          <h1>انتخابی دقیق،<br><span>خریدی آسان.</span></h1>
          <p class="home-hero__description">محصولات فروشگاه را بررسی کنید، جزئیات را مقایسه کنید و انتخابی متناسب با نیازتان داشته باشید.</p>
          <div class="home-hero__actions">
            <a routerLink="/products" class="home-button home-button--primary">مشاهده محصولات <app-icon name="arrow-left" size="16" /></a>
            <a routerLink="/blog" class="home-button home-button--quiet">راهنمای خرید</a>
          </div>
          <div class="home-hero__meta">
            <span>تنوع محصولات</span><span class="home-meta-separator"></span><span>خرید آسان و مطمئن</span>
          </div>
        </div>

        <div class="home-hero__visual">
          @if (heroProduct(); as product) {
            <a [routerLink]="['/products', product.slug]" class="home-featured-product">
              <div class="home-featured-product__image">
                @if (product.imageMediaId) {
                  <img [src]="productImageUrl(product.imageMediaId)" [alt]="product.imageAlt || product.name" fetchpriority="high">
                } @else {
                  <div class="home-image-placeholder" aria-hidden="true"><app-icon name="image" size="28" /></div>
                }
              </div>
              <div class="home-featured-product__details">
                <span>نگاهی به محصولات فروشگاه</span>
                <strong>{{ product.name }}</strong>
                <span class="home-featured-product__price">{{ priceRange(product) }}</span>
              </div>
              <app-icon class="home-featured-product__arrow" name="arrow-up-right" size="18" />
            </a>
          } @else {
            <div class="home-hero__placeholder" aria-hidden="true">
              <span class="home-placeholder-shape home-placeholder-shape--one"></span>
              <span class="home-placeholder-shape home-placeholder-shape--two"></span>
              <span class="home-placeholder-mark"></span>
            </div>
          }
          <span class="home-visual-caption">محصولات متنوع، انتخاب آگاهانه</span>
        </div>
      </section>

      <section class="home-section" aria-labelledby="home-products-title">
        <div class="home-section-heading">
          <div>
            <p class="home-section-kicker">برای انتخاب بهتر</p>
            <h2 id="home-products-title">تازه‌های فروشگاه</h2>
          </div>
          <a routerLink="/products" class="home-text-link">همه محصولات <app-icon name="arrow-left" size="16" /></a>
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


      @if (categories().length) {
        <section class="home-section home-categories" aria-labelledby="home-categories-title">
          <div class="home-section-heading">
            <div>
              <p class="home-section-kicker">دسته‌بندی‌ها</p>
              <h2 id="home-categories-title">از کجا شروع کنیم؟</h2>
            </div>
            <a routerLink="/products" class="home-text-link">مشاهده همه محصولات <app-icon name="arrow-left" size="16" /></a>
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

      <section class="home-editorial">
        <div class="home-editorial__copy">
          <p class="home-section-kicker">مقالات فروشگاه</p>
          <h2>قبل از خرید،<br>بیشتر بدانید.</h2>
          <p>راهنماها و مطالب کاربردی را بخوانید تا با اطلاعات کامل‌تری انتخاب کنید.</p>
          <a routerLink="/blog" class="home-button home-button--outline">رفتن به مقالات <app-icon name="arrow-left" size="16" /></a>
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
    </section>
  `,
  styles: [`
    :host { display: block; }
    .home-shell { display: block; color: var(--color-text); }
    .home-alert { margin-bottom: 1.25rem; padding: .85rem 1rem; border: 1px solid var(--color-error); background: var(--color-error-background); color: var(--color-error); font-size: .85rem; }
    .home-hero { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(300px, .95fr); min-height: 390px; overflow: hidden; border: 1px solid var(--color-border); background: var(--color-surface); }
    .home-hero__copy { align-self: center; padding: clamp(2rem, 5vw, 4.5rem); }
    .home-eyebrow, .home-section-kicker { display: flex; align-items: center; gap: .55rem; margin: 0 0 .9rem; color: var(--color-primary); font-size: .78rem; font-weight: 700; letter-spacing: .01em; }
    .home-eyebrow__dot { width: 7px; height: 7px; border-radius: 50%; background: var(--color-primary); }
    .home-hero h1 { margin: 0; color: var(--color-heading); font-size: clamp(2.2rem, 4.5vw, 3.7rem); font-weight: 800; line-height: 1.45; letter-spacing: -.045em; }
    .home-hero h1 span { color: var(--color-primary); }
    .home-hero__description { max-width: 490px; margin: 1rem 0 0; color: var(--color-text-muted); font-size: .95rem; line-height: 2.1; }
    .home-hero__actions { display: flex; flex-wrap: wrap; align-items: center; gap: .7rem; margin-top: 1.7rem; }
    .home-button { display: inline-flex; min-height: 45px; align-items: center; justify-content: center; gap: .65rem; padding: .7rem 1.15rem; border: 1px solid transparent; border-radius: 5px; font-size: .82rem; font-weight: 700; text-decoration: none; transition: background-color .16s ease, border-color .16s ease, color .16s ease; }
    .home-button--primary { background: var(--color-primary); color: var(--color-on-primary); }
    .home-button--primary:hover { background: var(--color-primary-hover); }
    .home-button--quiet { border-color: var(--color-border); color: var(--color-text); }
    .home-button--quiet:hover, .home-button--outline:hover { border-color: var(--color-primary); color: var(--color-primary); }
    .home-hero__meta { display: flex; align-items: center; gap: .8rem; margin-top: 2.1rem; color: var(--color-text-muted); font-size: .72rem; }
    .home-meta-separator { width: 4px; height: 4px; border-radius: 50%; background: var(--color-primary); }
    .home-hero__visual { position: relative; display: flex; min-height: 320px; align-items: center; justify-content: center; padding: 2rem; background: var(--color-surface-alt); }
    .home-featured-product { position: relative; display: flex; width: min(100%, 390px); flex-direction: column; overflow: hidden; border: 1px solid var(--color-card-border); background: var(--color-card-background); color: inherit; text-decoration: none; }
    .home-featured-product__image { display: grid; min-height: 245px; place-items: center; overflow: hidden; background: var(--color-card-background); }
    .home-featured-product__image img { width: 100%; height: 245px; object-fit: contain; }
    .home-featured-product__details { display: grid; gap: .35rem; padding: 1rem 1.1rem; }
    .home-featured-product__details > span:first-child { color: var(--color-text-muted); font-size: .68rem; }
    .home-featured-product__details strong { overflow: hidden; color: var(--color-heading); font-size: .9rem; text-overflow: ellipsis; white-space: nowrap; }
    .home-featured-product__price { color: var(--color-primary); font-size: .78rem; font-weight: 700; }
    .home-featured-product__arrow { position: absolute; top: 1rem; inset-inline-end: 1rem; display: grid; width: 32px; height: 32px; place-items: center; border: 1px solid var(--color-border); background: var(--color-card-background); color: var(--color-text); }
    .home-visual-caption { position: absolute; inset-inline-end: 1.2rem; bottom: .8rem; color: var(--color-text-muted); font-size: .65rem; }
    .home-hero__placeholder { position: relative; display: grid; width: min(100%, 350px); aspect-ratio: 1; place-items: center; overflow: hidden; border: 1px solid var(--color-border); background: var(--color-card-background); }
    .home-placeholder-shape { position: absolute; width: 65%; aspect-ratio: 1; border: 1px solid var(--color-border); transform: rotate(35deg); }
    .home-placeholder-shape--two { width: 45%; transform: rotate(55deg); }
    .home-placeholder-mark { width: 78px; height: 96px; border: 1px solid var(--color-primary); border-top-width: 5px; opacity: .45; }
    .home-section { margin-top: clamp(3.25rem, 6vw, 5rem); }
    .home-section-heading { display: flex; align-items: end; justify-content: space-between; gap: 1rem; margin-bottom: 1.35rem; }
    .home-section-kicker { margin-bottom: .25rem; font-size: .7rem; }
    .home-section-heading h2, .home-editorial h2 { margin: 0; color: var(--color-heading); font-size: clamp(1.25rem, 2.4vw, 1.65rem); font-weight: 800; line-height: 1.6; }
    .home-text-link { display: inline-flex; flex-shrink: 0; align-items: center; gap: .5rem; color: var(--color-link); font-size: .75rem; font-weight: 700; text-decoration: none; }
    .home-text-link:hover { color: var(--color-link-hover); }
    .home-category-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: .85rem; }
    .home-category { display: grid; justify-items: center; gap: .45rem; min-width: 0; padding: .9rem .5rem; border: 1px solid var(--color-card-border); background: var(--color-card-background); color: inherit; text-align: center; text-decoration: none; transition: border-color .16s ease, background-color .16s ease; }
    .home-category:hover { border-color: var(--color-primary); background: var(--color-surface); }
    .home-category__image { display: grid; width: 76px; height: 76px; place-items: center; overflow: hidden; background: var(--color-surface); color: var(--color-text-muted); font-size: 1.7rem; }
    .home-category__image img { width: 100%; height: 100%; object-fit: cover; }
    .home-category__name { max-width: 100%; overflow: hidden; color: var(--color-heading); font-size: .78rem; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
    .home-category__count { color: var(--color-text-muted); font-size: .65rem; }
    .home-product-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
    .home-product-card { display: flex; min-width: 0; flex-direction: column; padding: .8rem; border: 1px solid var(--color-card-border); background: var(--color-card-background); color: inherit; text-decoration: none; transition: border-color .16s ease, transform .16s ease; }
    .home-product-card:hover { transform: translateY(-3px); border-color: var(--color-primary); }
    .home-product-card__image { display: grid; aspect-ratio: 1 / .88; place-items: center; overflow: hidden; background: var(--color-surface); }
    .home-product-card__image img { width: 100%; height: 100%; object-fit: contain; transition: transform .2s ease; }
    .home-product-card:hover .home-product-card__image img { transform: scale(1.035); }
    .home-image-placeholder { color: var(--color-text-muted); font-size: 2rem; }
    .home-product-card__brand { margin-top: .8rem; color: var(--color-text-muted); font-size: .67rem; }
    .home-product-card__name { display: -webkit-box; min-height: 3rem; overflow: hidden; margin-top: .4rem; color: var(--color-heading); font-size: .83rem; font-weight: 700; line-height: 1.8; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
    .home-product-card__bottom { display: flex; align-items: center; justify-content: space-between; gap: .5rem; margin-top: auto; padding-top: .9rem; }
    .home-product-card__price { color: var(--color-heading); font-size: .75rem; font-weight: 800; }
    .home-stock { color: var(--color-error); font-size: .65rem; }
    .home-stock--available { color: var(--color-success); }
    .home-product-skeleton { min-height: 275px; border: 1px solid var(--color-border); background: var(--color-skeleton); animation: home-pulse 1.3s ease-in-out infinite alternate; }
    .home-empty-state { display: flex; min-height: 140px; align-items: center; justify-content: center; padding: 2rem; border: 1px solid var(--color-card-border); background-color: var(--color-card-background); color: var(--color-text-muted); text-align: center; font-size: .82rem; }
    .home-post-empty { display: flex; min-height: 100%; align-items: center; justify-content: center; padding: 2rem; border: 1px solid var(--color-card-border); background-color: var(--color-background) !important; color: var(--color-text-muted); text-align: center; font-size: .82rem; }
    .home-editorial { display: grid; grid-template-columns: minmax(220px, .72fr) minmax(0, 1.28fr); gap: 2rem; margin-top: clamp(3.25rem, 6vw, 5rem); padding: clamp(1.3rem, 3vw, 2.4rem); border: 1px solid var(--color-border); background: var(--color-surface); }
    .home-editorial__copy { align-self: center; }
    .home-editorial h2 { font-size: clamp(1.55rem, 3vw, 2.2rem); }
    .home-editorial__copy > p:not(.home-section-kicker) { max-width: 300px; margin: .7rem 0 1.2rem; color: var(--color-text-muted); font-size: .8rem; line-height: 2; }
    .home-button--outline { min-height: 40px; border-color: var(--color-border); color: var(--color-text); }
    .home-editorial__posts { display: grid; gap: .65rem; }
    .home-post { display: grid; grid-template-columns: 76px minmax(0, 1fr) 28px; align-items: center; gap: .85rem; min-width: 0; padding: .65rem; border: 1px solid var(--color-card-border); background: var(--color-card-background); color: inherit; text-decoration: none; }
    .home-post > img, .home-post__placeholder { display: grid; width: 76px; height: 68px; place-items: center; object-fit: cover; background: var(--color-surface); color: var(--color-text-muted); }
    .home-post__content { display: grid; min-width: 0; gap: .2rem; }
    .home-post__category { color: var(--color-primary); font-size: .63rem; font-weight: 700; }
    .home-post__content strong { overflow: hidden; color: var(--color-heading); font-size: .78rem; text-overflow: ellipsis; white-space: nowrap; }
    .home-post__summary { overflow: hidden; color: var(--color-text-muted); font-size: .68rem; text-overflow: ellipsis; white-space: nowrap; }
    .home-post__arrow { color: var(--color-text-muted); text-align: center; }
    .home-post:hover { border-color: var(--color-primary); }
    .home-post-skeleton { height: 86px; background: var(--color-skeleton); animation: home-pulse 1.3s ease-in-out infinite alternate; }
    .home-trust-mark { display: flex; justify-content: center; margin-top: 2.5rem; padding-top: 1.5rem; border-top: 1px solid var(--color-border); }
    .home-trust-mark img { max-width: 120px; max-height: 90px; object-fit: contain; }
    @keyframes home-pulse { from { opacity: .55; } to { opacity: 1; } }
    @media (max-width: 900px) {
      .home-hero { grid-template-columns: minmax(0, 1fr) minmax(260px, .8fr); }
      .home-hero__copy { padding: 2rem; }
      .home-category-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 640px) {
      .home-hero { grid-template-columns: minmax(0, 1fr); }
      .home-hero__copy { padding: 1.6rem 1.25rem; }
      .home-hero h1 { font-size: 2.15rem; }
      .home-hero__visual { min-height: 250px; padding: 1.2rem; }
      .home-featured-product { width: min(100%, 330px); }
      .home-featured-product__image, .home-featured-product__image img { min-height: 185px; height: 185px; }
      .home-visual-caption { inset-inline-end: 1rem; bottom: .35rem; }
      .home-section-heading { align-items: center; }
      .home-category-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .5rem; }
      .home-category { padding: .65rem .25rem; }
      .home-category__image { width: 60px; height: 60px; }
      .home-product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .65rem; }
      .home-product-card { padding: .55rem; }
      .home-product-card__price { font-size: .68rem; }
      .home-editorial { grid-template-columns: minmax(0, 1fr); gap: 1.2rem; padding: 1.2rem; }
      .home-editorial__copy > p:not(.home-section-kicker) { max-width: none; }
    }
    @media (prefers-reduced-motion: reduce) {
      .home-shell *, .home-shell *::before, .home-shell *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; transition-duration: .01ms !important; }
    }
  `],
})
export class StorefrontEntryPage implements OnInit, OnDestroy {
  private readonly api = inject(SiteSettingsApiService);
  private readonly blogApi = inject(BlogApiService);
  private readonly mediaApi = inject(MediaApiService);
  private readonly storeApi = inject(StoreApiService);
  private readonly renderer = inject(Renderer2);
  private readonly document = inject(DOCUMENT);

  protected readonly site = signal<PublicSite | null>(null);
  protected readonly latestPosts = signal<PublicBlogPostList[]>([]);
  protected readonly products = signal<StoreProductListItem[]>([]);
  protected readonly categories = signal<StoreCategory[]>([]);
  protected readonly siteError = signal('');
  protected readonly productsLoading = signal(true);
  protected readonly blogLoading = signal(true);
  protected readonly skeletons = [1, 2, 3, 4];
  protected readonly blogSkeletons = [1, 2, 3];
  protected readonly heroProduct = () => this.products()[4] ?? null;
  private faviconLink: HTMLLinkElement | null = null;

  ngOnInit(): void {
    this.loadPublicSite();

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
