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
    @if (loading()) { <div class="grid animate-pulse gap-6 lg:grid-cols-2"><div class="aspect-square rounded-3xl bg-slate-100"></div><div class="space-y-4"><div class="h-8 w-2/3 rounded bg-slate-100"></div><div class="h-5 w-1/2 rounded bg-slate-100"></div><div class="h-32 rounded bg-slate-100"></div></div></div> }
    @else if (error()) { <div role="alert" class="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm leading-7 text-rose-700">{{ error() }} <a routerLink="/products" class="font-bold underline">بازگشت به محصولات</a></div> }
    @else if (product(); as item) {
      <div class="mb-5 text-xs text-slate-500"><a routerLink="/products" class="font-semibold text-indigo-600">محصولات</a>@if (item.brand) { <span> / </span><a [routerLink]="['/brands', item.brand.slug]" class="font-semibold text-slate-700 hover:underline">{{ item.brand.name }}</a> }</div>
      <article class="grid gap-7 lg:grid-cols-2">
        <section>
          @if (gallery().length) {
            <img [src]="imageUrl(gallery()[selectedImage()])" [alt]="item.name" fetchpriority="high" decoding="async" class="aspect-square max-h-[620px] w-full rounded-3xl bg-slate-100 object-contain">
            @if (gallery().length > 1) { <div class="mt-3 grid grid-cols-5 gap-2">@for (image of gallery(); track image; let i = $index) { <button type="button" (click)="selectedImage.set(i)" [class.border-indigo-500]="selectedImage() === i" class="overflow-hidden rounded-xl border-2 border-transparent bg-slate-100"><img [src]="imageUrl(image, true)" [alt]="item.name" class="aspect-square w-full object-cover"></button> }</div> }
          } @else { <div class="flex aspect-square items-center justify-center rounded-none bg-slate-100 text-slate-300"><app-icon name="image" size="32" /></div> }
        </section>
        <section>
          @if (item.brand) { <p class="text-sm font-semibold text-indigo-600">{{ item.brand.name }}</p> }
          <h1 class="mt-2 text-2xl leading-relaxed font-bold text-slate-900 sm:text-3xl">{{ item.name }}</h1>
          <p class="mt-4 text-2xl font-black text-[var(--color-price)]">{{ selectedVariant()?.price?.toLocaleString('fa-IR') ?? item.minPrice.toLocaleString('fa-IR') }} تومان</p>
          <p class="mt-3 text-sm text-slate-500">{{ item.inStock ? 'موجود برای خرید' : 'در حال حاضر ناموجود' }}</p>
          @if (item.categories.length) { <div class="mt-4 flex flex-wrap gap-2">@for (category of item.categories; track category.id) { <a [routerLink]="['/categories', category.slug]" class="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 hover:bg-slate-200">{{ category.name }}</a> }</div> }
          @if (item.variants.length > 1) {
            <section class="mt-7" aria-labelledby="variant-picker-title">
              <div class="mb-3 flex items-center justify-between gap-3">
                <h2 id="variant-picker-title" class="text-sm font-bold text-slate-800">انتخاب تنوع</h2>
                <span class="text-xs text-slate-500">{{ item.variants.length.toLocaleString('fa-IR') }} گزینه</span>
              </div>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                @for (variant of item.variants; track variant.id) {
                  <button
                    type="button"
                    (click)="selectVariant(variant.id.toString())"
                    [attr.aria-pressed]="selectedVariant()?.id === variant.id"
                    [class.border-indigo-600]="selectedVariant()?.id === variant.id"
                    [class.bg-indigo-50]="selectedVariant()?.id === variant.id"
                    [class.ring-1]="selectedVariant()?.id === variant.id"
                    [class.ring-indigo-600]="selectedVariant()?.id === variant.id"
                    class="flex min-h-20 flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 text-right transition hover:border-indigo-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  >
                    <span class="flex w-full items-start justify-between gap-2">
                      <span class="min-w-0 text-sm font-semibold leading-6 text-slate-800">{{ variantLabel(variant) }}</span>
                      @if (selectedVariant()?.id === variant.id) {
                        <app-icon name="check" size="18" class="shrink-0 text-indigo-600" />
                      }
                    </span>
                    <span class="mt-2 flex w-full items-center justify-between gap-2">
                      <span class="text-sm font-black text-[var(--color-price)]">{{ variant.price.toLocaleString('fa-IR') }} تومان</span>
                      <span [class.text-emerald-700]="variant.inStock" [class.text-rose-600]="!variant.inStock" class="text-[11px] font-medium">{{ variant.inStock ? 'موجود' : 'ناموجود' }}</span>
                    </span>
                  </button>
                }
              </div>
            </section>
          }
          @if (selectedVariant()?.attributes?.length) {
            <div class="mt-4 flex flex-wrap gap-2">
              @for (attribute of selectedVariant()!.attributes; track attribute.code) {
                <span class="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{{ attribute.name }}: <strong class="font-semibold text-slate-800">{{ attribute.value }}</strong></span>
              }
            </div>
          }
          @if (selectedVariant()?.description) { <p class="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-600">{{ selectedVariant()?.description }}</p> }
          @if (cartMessage()) { <p class="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{{ cartMessage() }}</p> }
          @if (cartError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{{ cartError() }}</p> }
          <div class="mt-6">
            @if (!item.isPurchasable || !selectedVariant()?.isPurchasable) { <button type="button" disabled class="h-12 w-full cursor-not-allowed rounded-xl bg-slate-200 text-sm font-bold text-slate-500">ناموجود</button> }
            @else if (isCustomer() || !isAuthenticated()) { <button type="button" (click)="addToCart()" [disabled]="adding()" class="h-12 w-full rounded-xl bg-indigo-600 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50">{{ adding() ? 'در حال افزودن...' : 'افزودن به سبد خرید' }}</button> }
            @else { <p class="rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-800">افزودن کالا به سبد خرید با حساب مشتری امکان‌پذیر است.</p> }
            <a routerLink="/cart" class="mt-3 flex h-11 items-center justify-center rounded-xl border border-slate-200 text-sm font-semibold text-slate-700">مشاهده سبد خرید</a>
          </div>
        </section>
      </article>
      @if (item.description) { <section class="mt-10 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"><h2 class="text-lg font-bold text-slate-900">توضیحات محصول</h2><div class="mt-4 whitespace-pre-line text-sm leading-8 text-slate-600">{{ item.description }}</div></section> }
    }
  `,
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
