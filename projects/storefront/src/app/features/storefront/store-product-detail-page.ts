import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Renderer2, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { CartApiService } from '../../../../../admin/src/app/core/customer/cart-api.service';
import { GuestCartService } from '../../../../../admin/src/app/core/customer/guest-cart.service';
import { CartBadgeService } from '../../../../../admin/src/app/core/customer/cart-badge.service';
import { AuthService } from '../../../../../admin/src/app/core/auth/auth.service';
import { StoreApiService } from '../../../../../admin/src/app/core/store/store-api.service';
import { StoreProduct, StoreVariant } from '../../../../../admin/src/app/core/store/store.models';
import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-store-product-detail-page',
  imports: [IconComponent, RouterLink],
  template: `
    <main class="product-detail-page" dir="rtl">
      @if (loading()) {
        <div class="product-detail-skeleton" aria-label="در حال بارگذاری محصول">
          <div class="product-detail-skeleton__media"></div>
          <div class="product-detail-skeleton__content">
            <div class="product-detail-skeleton__line product-detail-skeleton__line--short"></div>
            <div class="product-detail-skeleton__line product-detail-skeleton__line--title"></div>
            <div class="product-detail-skeleton__line product-detail-skeleton__line--price"></div>
            <div class="product-detail-skeleton__block"></div>
            <div class="product-detail-skeleton__line"></div>
          </div>
        </div>
      } @else if (error()) {
        <div role="alert" class="product-detail-error">
          <app-icon name="alert-circle" size="22" />
          <div><strong>نمایش محصول ممکن نیست</strong><p>{{ error() }}</p></div>
          <a routerLink="/products">بازگشت به محصولات</a>
        </div>
      } @else if (product(); as item) {
        <nav class="product-detail-breadcrumb" aria-label="مسیر صفحه">
          <a routerLink="/">خانه</a>
          <app-icon name="chevron-left" size="14" />
          <a routerLink="/products">محصولات</a>
          @if (item.brand) {
            <app-icon name="chevron-left" size="14" />
            <a [routerLink]="['/brands', item.brand.slug]">{{ item.brand.name }}</a>
          }
          <app-icon name="chevron-left" size="14" />
          <span aria-current="page">{{ item.name }}</span>
        </nav>

        <article class="product-detail-layout">
          <section class="product-gallery" aria-label="تصاویر محصول">
            <div class="product-gallery__main">
              @if (gallery().length) {
                <img [src]="imageUrl(gallery()[selectedImage()])" [alt]="item.name" fetchpriority="high" decoding="async">
              } @else {
                <div class="product-gallery__placeholder"><app-icon name="image" size="42" /></div>
              }
              <span class="product-gallery__availability" [class.product-gallery__availability--unavailable]="!item.inStock">
                <i></i>{{ item.inStock ? 'موجود' : 'ناموجود' }}
              </span>
            </div>
            @if (gallery().length > 1) {
              <div class="product-gallery__thumbnails" aria-label="انتخاب تصویر">
                @for (image of gallery(); track image; let i = $index) {
                  <button type="button" (click)="selectedImage.set(i)" [class.product-gallery__thumbnail--selected]="selectedImage() === i" [attr.aria-label]="'نمایش تصویر ' + (i + 1)" [attr.aria-pressed]="selectedImage() === i">
                    <img [src]="imageUrl(image, true)" [alt]="item.name + ' - تصویر ' + (i + 1)" loading="lazy" decoding="async">
                  </button>
                }
              </div>
            }
          </section>

          <section class="product-detail-info">
            <div class="product-detail-info__top">
              @if (item.brand) { <a class="product-detail-brand" [routerLink]="['/brands', item.brand.slug]">{{ item.brand.name }}</a> }
              <h1>{{ item.name }}</h1>
              @if (item.categories.length) {
                <div class="product-detail-categories">
                  @for (category of item.categories; track category.id) {
                    <a [routerLink]="['/categories', category.slug]">{{ category.name }}</a>
                  }
                </div>
              }
            </div>

            <div class="product-detail-price">
              <span>قیمت محصول</span>
              <strong>{{ selectedVariant()?.price?.toLocaleString('fa-IR') ?? item.minPrice.toLocaleString('fa-IR') }} <small>تومان</small></strong>
            </div>

            @if (item.variants.length > 1) {
              <section class="product-variant-picker" aria-labelledby="variant-picker-title">
                <div class="product-detail-section-heading">
                  <h2 id="variant-picker-title">انتخاب تنوع</h2>
                  <span>{{ item.variants.length.toLocaleString('fa-IR') }} گزینه</span>
                </div>
                <div class="product-variant-picker__options">
                  @for (variant of item.variants; track variant.id) {
                    <button type="button" (click)="selectVariant(variant.id.toString())" [attr.aria-pressed]="selectedVariant()?.id === variant.id" [class.product-variant-option--selected]="selectedVariant()?.id === variant.id" class="product-variant-option">
                      <span class="product-variant-option__top">
                        <strong>{{ variantLabel(variant) }}</strong>
                        @if (selectedVariant()?.id === variant.id) { <app-icon name="check-circle" size="18" /> }
                      </span>
                      <span class="product-variant-option__bottom">
                        <strong>{{ variant.price.toLocaleString('fa-IR') }} تومان</strong>
                        <small [class.product-variant-option__stock--unavailable]="!variant.inStock">{{ variant.inStock ? 'موجود' : 'ناموجود' }}</small>
                      </span>
                    </button>
                  }
                </div>
              </section>
            }

            @if (selectedVariant()?.attributes?.length) {
              <div class="product-detail-attributes">
                @for (attribute of selectedVariant()!.attributes; track attribute.code) {
                  <span><small>{{ attribute.name }}</small><strong>{{ attribute.value }}</strong></span>
                }
              </div>
            }
            @if (selectedVariant()?.description) {
              <p class="product-variant-description">{{ selectedVariant()?.description }}</p>
            }

            <div class="product-detail-purchase">
              <div class="product-detail-purchase__stock" [class.product-detail-purchase__stock--unavailable]="!item.inStock">
                <app-icon [name]="item.inStock ? 'check-circle' : 'alert-circle'" size="17" />
                {{ item.inStock ? 'آماده ارسال و خرید' : 'در حال حاضر ناموجود' }}
              </div>
              @if (cartMessage()) { <p class="product-detail-feedback product-detail-feedback--success">{{ cartMessage() }}</p> }
              @if (cartError()) { <p role="alert" class="product-detail-feedback product-detail-feedback--error">{{ cartError() }}</p> }
              @if (!item.isPurchasable || !selectedVariant()?.isPurchasable) {
                <button type="button" disabled class="product-detail-add-button" >ناموجود</button>
              } @else if (isCustomer() || !isAuthenticated()) {
                <button type="button" (click)="addToCart()" [disabled]="adding()" class="product-detail-add-button">
                  <app-icon name="shopping-cart" size="18" />
                  {{ adding() ? 'در حال افزودن...' : 'افزودن به سبد خرید' }}
                </button>
              } @else {
                <p class="product-detail-account-note">افزودن کالا به سبد خرید با حساب مشتری امکان‌پذیر است.</p>
              }
              <a routerLink="/cart" class="product-detail-cart-link"><app-icon name="shopping-bag" size="17" /> مشاهده سبد خرید</a>
            </div>
          </section>
        </article>

        @if (item.description) {
          <section class="product-detail-description">
            <div class="product-detail-section-heading"><h2>توضیحات محصول</h2></div>
            <div>{{ item.description }}</div>
          </section>
        }
      }
    </main>
  `,
  styles: [`
    .product-detail-page { min-width:0; color:var(--color-text); }
    .product-detail-breadcrumb { display:flex; min-width:0; flex-wrap:wrap; align-items:center; gap:.55rem; margin-bottom:1.15rem; color:var(--color-text-muted); font-size:.7rem; line-height:1.8; }
    .product-detail-breadcrumb a { color:var(--color-text-muted); transition:color .18s; }
    .product-detail-breadcrumb a:hover { color:var(--color-primary); }
    .product-detail-breadcrumb app-icon { flex:0 0 auto; color:var(--color-text-muted); }
    .product-detail-breadcrumb span { overflow-wrap:anywhere; color:var(--color-heading); font-weight:700; }
    .product-detail-layout { display:grid; grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr); align-items:start; gap:1.25rem; }
    .product-gallery,.product-detail-info,.product-detail-description { min-width:0; border:1px solid var(--color-card-border); background:var(--color-card-background); }
    .product-gallery { padding:.7rem; }
    .product-gallery__main { position:relative; display:grid; min-width:0; aspect-ratio:1/1; max-height:620px; place-items:center; overflow:hidden; background:var(--color-surface); }
    .product-gallery__main>img { width:100%; height:100%; padding:1.1rem; object-fit:contain; }
    .product-gallery__placeholder { display:grid; width:100%; height:100%; place-items:center; color:var(--color-text-muted); }
    .product-gallery__availability { position:absolute; top:.8rem; right:.8rem; display:inline-flex; align-items:center; gap:.4rem; border:1px solid var(--color-border); background:var(--color-card-background); padding:.38rem .6rem; color:var(--color-success); font-size:.66rem; font-weight:800; }
    .product-gallery__availability i { width:6px; height:6px; border-radius:50%; background:currentColor; }
    .product-gallery__availability--unavailable { color:var(--color-text-muted); }
    .product-gallery__thumbnails { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:.55rem; margin-top:.65rem; }
    .product-gallery__thumbnails button { min-width:0; overflow:hidden; border:1px solid var(--color-border); background:var(--color-surface); transition:border-color .18s,background .18s; }
    .product-gallery__thumbnails button:hover,.product-gallery__thumbnails button.product-gallery__thumbnail--selected { border-color:var(--color-primary); background:color-mix(in srgb,var(--color-primary) 6%,var(--color-card-background)); }
    .product-gallery__thumbnails button:focus-visible,.product-variant-option:focus-visible,.product-detail-add-button:focus-visible,.product-detail-cart-link:focus-visible { outline:2px solid var(--color-primary); outline-offset:3px; }
    .product-gallery__thumbnails img { display:block; width:100%; aspect-ratio:1/1; padding:.25rem; object-fit:contain; }
    .product-detail-info { display:flex; flex-direction:column; gap:1rem; padding:1.2rem; }
    .product-detail-info__top { padding-bottom:1rem; border-bottom:1px solid var(--color-border); }
    .product-detail-brand { display:inline-flex; margin-bottom:.35rem; color:var(--color-primary); font-size:.72rem; font-weight:800; }
    .product-detail-info h1 { margin:0; color:var(--color-heading); font-size:clamp(1.15rem,2vw,1.55rem); font-weight:850; line-height:1.9; overflow-wrap:anywhere; }
    .product-detail-categories { display:flex; flex-wrap:wrap; gap:.45rem; margin-top:.8rem; }
    .product-detail-categories a { border:1px solid var(--color-border); background:var(--color-surface); padding:.35rem .6rem; color:var(--color-text-muted); font-size:.65rem; transition:border-color .18s,color .18s; }
    .product-detail-categories a:hover { border-color:var(--color-primary); color:var(--color-primary); }
    .product-detail-price { display:flex; align-items:center; justify-content:space-between; gap:.75rem; padding:.9rem 1rem; background:var(--color-surface); }
    .product-detail-price>span { color:var(--color-text-muted); font-size:.72rem; font-weight:700; }
    .product-detail-price>strong { color:var(--color-price); font-size:1.25rem; font-weight:900; font-variant-numeric:tabular-nums; }
    .product-detail-price small { font-size:.65rem; font-weight:700; }
    .product-detail-section-heading { display:flex; align-items:center; justify-content:space-between; gap:.8rem; margin-bottom:.75rem; }
    .product-detail-section-heading h2 { margin:0; color:var(--color-heading); font-size:.85rem; font-weight:850; }
    .product-detail-section-heading>span { color:var(--color-text-muted); font-size:.65rem; }
    .product-variant-picker { min-width:0; }
    .product-variant-picker__options { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.55rem; }
    .product-variant-option { display:flex; min-width:0; min-height:5.2rem; flex-direction:column; justify-content:space-between; gap:.7rem; border:1px solid var(--color-border); background:var(--color-card-background); padding:.7rem; text-align:right; transition:border-color .18s,background .18s,box-shadow .18s; }
    .product-variant-option:hover { border-color:color-mix(in srgb,var(--color-primary) 60%,var(--color-border)); }
    .product-variant-option--selected { border-color:var(--color-primary); background:color-mix(in srgb,var(--color-primary) 6%,var(--color-card-background)); box-shadow:inset 0 0 0 1px var(--color-primary); }
    .product-variant-option__top,.product-variant-option__bottom { display:flex; min-width:0; align-items:center; justify-content:space-between; gap:.5rem; }
    .product-variant-option__top strong { min-width:0; color:var(--color-heading); font-size:.68rem; font-weight:750; line-height:1.8; overflow-wrap:anywhere; }
    .product-variant-option__top app-icon { flex:0 0 auto; color:var(--color-primary); }
    .product-variant-option__bottom strong { color:var(--color-price); font-size:.68rem; font-weight:850; }
    .product-variant-option__bottom small { color:var(--color-success); font-size:.61rem; white-space:nowrap; }
    .product-variant-option__bottom .product-variant-option__stock--unavailable { color:var(--color-text-muted); }
    .product-detail-attributes { display:flex; flex-wrap:wrap; gap:.5rem; }
    .product-detail-attributes span { display:flex; min-width:0; flex-direction:column; gap:.15rem; border:1px solid var(--color-border); background:var(--color-surface); padding:.5rem .65rem; }
    .product-detail-attributes small { color:var(--color-text-muted); font-size:.59rem; }
    .product-detail-attributes strong { color:var(--color-heading); font-size:.68rem; font-weight:750; overflow-wrap:anywhere; }
    .product-variant-description { margin:0; background:var(--color-surface); padding:.8rem; color:var(--color-text-muted); font-size:.7rem; line-height:2; }
    .product-detail-purchase { display:flex; flex-direction:column; gap:.65rem; padding-top:.9rem; border-top:1px solid var(--color-border); }
    .product-detail-purchase__stock { display:flex; align-items:center; gap:.4rem; color:var(--color-success); font-size:.68rem; font-weight:750; }
    .product-detail-purchase__stock--unavailable { color:var(--color-text-muted); }
    .product-detail-add-button { display:flex; min-height:3.1rem; align-items:center; justify-content:center; gap:.5rem; background:var(--color-primary); padding:.7rem 1rem; color:var(--color-on-primary); font-size:.78rem; font-weight:850; transition:opacity .18s,transform .18s; }
    .product-detail-add-button:hover:not(:disabled) { opacity:.9; transform:translateY(-1px); }
    .product-detail-add-button:disabled { cursor:not-allowed; background:var(--color-surface-alt); color:var(--color-text-muted); }
    .product-detail-cart-link { display:flex; min-height:2.8rem; align-items:center; justify-content:center; gap:.45rem; border:1px solid var(--color-border); color:var(--color-text); font-size:.72rem; font-weight:750; transition:border-color .18s,color .18s; }
    .product-detail-cart-link:hover { border-color:var(--color-primary); color:var(--color-primary); }
    .product-detail-account-note,.product-detail-feedback { margin:0; padding:.7rem .8rem; font-size:.68rem; line-height:1.9; }
    .product-detail-account-note { background:var(--color-surface); color:var(--color-text-muted); }
    .product-detail-feedback--success { border:1px solid color-mix(in srgb,var(--color-success) 25%,var(--color-border)); background:color-mix(in srgb,var(--color-success) 8%,var(--color-card-background)); color:var(--color-success); }
    .product-detail-feedback--error { border:1px solid color-mix(in srgb,var(--color-danger,var(--color-border)) 30%,var(--color-border)); background:var(--color-surface); color:var(--color-danger,var(--color-text)); }
    .product-detail-description { margin-top:1.15rem; padding:1.15rem; }
    .product-detail-description .product-detail-section-heading { padding-bottom:.75rem; border-bottom:1px solid var(--color-border); }
    .product-detail-description>div:last-child { color:var(--color-text); font-size:.76rem; line-height:2.2; white-space:pre-line; overflow-wrap:anywhere; }
    .product-detail-error { display:flex; align-items:center; gap:.8rem; border:1px solid var(--color-border); background:var(--color-card-background); padding:1rem; color:var(--color-text); }
    .product-detail-error>app-icon { flex:0 0 auto; color:var(--color-text-muted); }
    .product-detail-error>div { min-width:0; flex:1; }
    .product-detail-error strong { color:var(--color-heading); font-size:.8rem; }
    .product-detail-error p { margin:.2rem 0 0; color:var(--color-text-muted); font-size:.7rem; line-height:1.8; }
    .product-detail-error>a { flex:0 0 auto; color:var(--color-primary); font-size:.7rem; font-weight:800; }
    .product-detail-skeleton { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:1.25rem; }
    .product-detail-skeleton__media,.product-detail-skeleton__content { min-width:0; border:1px solid var(--color-card-border); background:var(--color-card-background); padding:1rem; }
    .product-detail-skeleton__media { aspect-ratio:1/1; background:linear-gradient(110deg,var(--color-surface) 8%,var(--color-surface-alt) 18%,var(--color-surface) 33%); background-size:220% 100%; animation:product-detail-shimmer 1.35s linear infinite; }
    .product-detail-skeleton__content { display:flex; flex-direction:column; gap:1rem; }
    .product-detail-skeleton__line,.product-detail-skeleton__block { background:var(--color-surface-alt); }
    .product-detail-skeleton__line { width:100%; height:1rem; }
    .product-detail-skeleton__line--short { width:28%; }
    .product-detail-skeleton__line--title { width:82%; height:2rem; }
    .product-detail-skeleton__line--price { width:45%; height:2rem; }
    .product-detail-skeleton__block { height:8rem; }
    @keyframes product-detail-shimmer { to { background-position-x:-220%; } }
    @media(max-width:900px) {
      .product-detail-layout { grid-template-columns:minmax(0,1fr); gap:.9rem; }
      .product-gallery { max-width:100%; }
      .product-gallery__main { max-height:560px; }
      .product-detail-info { padding:1rem; }
    }
    @media(max-width:640px) {
      .product-detail-breadcrumb { gap:.35rem; margin-bottom:.8rem; font-size:.63rem; }
      .product-gallery { padding:.45rem; }
      .product-gallery__main { aspect-ratio:1/1; }
      .product-gallery__main>img { padding:.6rem; }
      .product-gallery__thumbnails { grid-template-columns:repeat(4,minmax(0,1fr)); gap:.4rem; }
      .product-detail-info { gap:.85rem; padding:.85rem; }
      .product-detail-price { align-items:flex-start; flex-direction:column; gap:.25rem; padding:.75rem; }
      .product-detail-price>strong { font-size:1.15rem; }
      .product-variant-picker__options { grid-template-columns:minmax(0,1fr); }
      .product-detail-description { margin-top:.85rem; padding:.9rem; }
      .product-detail-error { align-items:flex-start; flex-wrap:wrap; }
      .product-detail-error>a { margin-right:2rem; }
      .product-detail-skeleton { grid-template-columns:minmax(0,1fr); }
    }
    @media(prefers-reduced-motion:reduce) {
      .product-detail-skeleton__media { animation:none; }
      .product-gallery__thumbnails button,.product-variant-option,.product-detail-add-button,.product-detail-cart-link { transition:none; }
      .product-detail-add-button:hover:not(:disabled) { transform:none; }
    }
  `],
})
export class StoreProductDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(StoreApiService);
  private readonly cartApi = inject(CartApiService);
  private readonly guestCart = inject(GuestCartService);
  private readonly cartBadge = inject(CartBadgeService);
  private readonly auth = inject(AuthService);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly renderer = inject(Renderer2);
  protected readonly currentUser = this.auth.currentUser;
  protected readonly isAuthenticated = computed(() => this.auth.isAuthenticated);
  protected readonly product = signal<StoreProduct | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly selectedVariant = signal<StoreVariant | null>(null);
  protected readonly selectedImage = signal(0);
  protected readonly adding = signal(false);
  protected readonly cartMessage = signal('');
  protected readonly cartError = signal('');
  protected readonly gallery = computed(() => {
    const item = this.product();
    const variant = this.selectedVariant();
    const images = variant && !variant.useProductImages && variant.images.length ? variant.images : item?.images ?? [];
    return images.map(image => image.mediaId);
  });
  protected readonly isCustomer = computed(() => {
    const roles = this.auth.currentUser()?.roles ?? [];
    return roles.length === 1 && roles[0] === 'Customer';
  });

  constructor() {
    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      if (slug) this.load(slug);
    });
  }

  private load(slug: string): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getProduct(slug).subscribe({
      next: item => {
        this.product.set(item);
        this.api.trackProductView(slug).subscribe({ error: () => undefined });
        this.selectedVariant.set(item.variants[0] ?? null);
        this.selectedImage.set(0);
        this.loading.set(false);
        this.title.setTitle(item.metaTitle || item.name);
        if (item.metaDescription) this.meta.updateTag({ name: 'description', content: item.metaDescription });
        this.meta.updateTag({ name: 'robots', content: item.noIndex ? 'noindex, nofollow' : 'index, follow' });
        this.updateCanonical(item.canonicalUrl);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(error instanceof HttpErrorResponse && error.status === 404 ? 'این محصول در دسترس نیست.' : 'دریافت اطلاعات محصول انجام نشد.');
      },
    });
  }

  private updateCanonical(url: string | null): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!url) {
      link?.remove();
      return;
    }
    if (!link) {
      link = this.renderer.createElement('link') as HTMLLinkElement;
      this.renderer.setAttribute(link, 'rel', 'canonical');
      this.renderer.appendChild(this.document.head, link);
    }
    this.renderer.setAttribute(link, 'href', url);
  }

  protected variantLabel(variant: StoreVariant): string {
    return variant.attributes.map(attribute => `${attribute.name}: ${attribute.value}`).join(' · ') || variant.sku;
  }

  protected selectVariant(value: string): void {
    const selected = this.product()?.variants.find(variant => variant.id === Number(value)) ?? null;
    this.selectedVariant.set(selected);
    this.selectedImage.set(0);
    this.cartMessage.set('');
    this.cartError.set('');
  }

  protected addToCart(): void {
    const product = this.product();
    const variant = this.selectedVariant();
    if (!product || !variant || !product.isPurchasable || !variant.isPurchasable || variant.maxQuantity < 1 || this.adding()) return;
    this.cartMessage.set('');
    this.cartError.set('');

    if (!this.isAuthenticated()) {
      try {
        this.guestCart.add({
          variantId: variant.id,
          productId: product.id,
          productSlug: product.slug,
          productName: product.name,
          sku: variant.sku,
          variantTitle: this.variantLabel(variant),
          imageMediaId: this.gallery()[0] ?? product.images[0]?.mediaId ?? null,
          unitPrice: variant.price,
          quantity: 1,
          maxQuantity: variant.maxQuantity,
          isDownloadable: product.type === 'Downloadable',
        });
        this.cartMessage.set('محصول به سبد خرید مهمان اضافه شد. برای ثبت سفارش، پس از ورود سبد شما به حساب منتقل می‌شود.');
      } catch (error) {
        this.cartError.set(error instanceof Error ? error.message : 'افزودن محصول به سبد خرید انجام نشد.');
      }
      return;
    }

    if (!this.isCustomer()) return;
    this.adding.set(true);
    this.cartApi.setItem(variant.id, { quantity: 1 }).subscribe({
      next: cart => {
        this.adding.set(false);
        this.cartBadge.update(cart);
        this.cartMessage.set('محصول به سبد خرید اضافه شد.');
      },
      error: (error: unknown) => {
        this.adding.set(false);
        this.cartError.set(error instanceof HttpErrorResponse ? error.error?.detail ?? 'افزودن محصول به سبد خرید انجام نشد.' : 'افزودن محصول به سبد خرید انجام نشد.');
      },
    });
  }
  protected imageUrl(id: string, thumbnail = false): string { return this.api.imageUrl(id, thumbnail); }
}
