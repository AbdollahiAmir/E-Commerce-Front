import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../../../admin/src/app/core/auth/auth.service';
import { CartApiService } from '../../../../../admin/src/app/core/customer/cart-api.service';
import { CartBadgeService } from '../../../../../admin/src/app/core/customer/cart-badge.service';
import { CustomerCart, CustomerCartItem } from '../../../../../admin/src/app/core/customer/cart.models';
import { GuestCartItem, GuestCartService } from '../../../../../admin/src/app/core/customer/guest-cart.service';
import { MediaApiService } from '../../../../../admin/src/app/core/media/media-api.service';
import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-customer-cart-page',
  imports: [RouterLink, IconComponent],
  template: `
    <section class="cart-page">
      <header class="cart-page__heading">
        <div>
          <p class="cart-page__eyebrow">خرید</p>
          <h1>سبد خرید</h1>
          <p>اقلام انتخابی خود را بررسی و برای ادامه خرید آماده کنید.</p>
        </div>
      </header>

      @if (isGuest()) {
        @if (guestItems().length) {
          <div class="mb-5 rounded-[4px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-sm leading-7 text-[var(--color-primary)]">سبد خرید مهمان در همین مرورگر ذخیره شده است. هنگام ورود برای ثبت سفارش، اقلام به سبد حساب شما منتقل می‌شوند. قیمت و موجودی نهایی در سرور بررسی خواهد شد.</div>
          <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <section class="space-y-3">
              @for (item of guestItems(); track item.variantId) {
                <article class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-4 sm:p-5">
                  <div class="flex gap-4">
                    @if (item.imageMediaId) { <img [src]="imageUrl(item.imageMediaId)" [alt]="item.productName" loading="lazy" decoding="async" class="size-24 shrink-0 rounded-[4px] bg-[var(--color-surface)] object-cover"> }
                    @else { <div class="flex size-24 shrink-0 items-center justify-center rounded-[4px] bg-[var(--color-surface)] text-[var(--color-text-muted)]"><app-icon name="image" size="26" /></div> }
                    <div class="min-w-0 flex-1">
                      <div class="flex items-start justify-between gap-2">
                        <div><a [routerLink]="['/products', item.productSlug]" class="font-bold text-[var(--color-heading)] hover:text-[var(--color-primary)]">{{ item.productName }}</a>@if (item.isDownloadable) { <span class="ms-2 rounded-full bg-[var(--color-surface)] px-2 py-1 text-[10px] text-[var(--color-text-muted)]">دانلودی</span> }<p class="mt-1 text-xs text-[var(--color-text-muted)]">{{ item.variantTitle || 'نوع محصول' }}</p><p class="mt-1 text-[11px] text-[var(--color-text-muted)]" dir="ltr">{{ item.sku }}</p></div>
                        <button type="button" (click)="removeGuestItem(item)" class="text-xs font-semibold text-rose-600">حذف</button>
                      </div>
                      <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center gap-2 rounded-[4px] border border-[var(--color-border)] p-1"><button type="button" (click)="changeGuestQuantity(item, item.quantity - 1)" [disabled]="item.quantity <= 1" aria-label="کاهش تعداد" class="flex size-8 items-center justify-center rounded-md text-lg disabled:opacity-30">−</button><span class="min-w-7 text-center text-sm font-bold">{{ item.quantity }}</span><button type="button" (click)="changeGuestQuantity(item, item.quantity + 1)" [disabled]="item.quantity >= item.maxQuantity" aria-label="افزایش تعداد" class="flex size-8 items-center justify-center rounded-md text-lg disabled:opacity-30">+</button></div>
                        <div class="text-left"><p class="text-[11px] text-[var(--color-text-muted)]">قیمت ثبت‌شده هنگام افزودن</p><p class="mt-1 font-bold text-[var(--color-price)]">{{ formatMoney(item.unitPrice * item.quantity) }}</p></div>
                      </div>
                    </div>
                  </div>
                </article>
              }
            </section>
            <aside class="h-fit rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-5 ">
              <h2 class="font-bold text-[var(--color-heading)]">خلاصه سبد مهمان</h2>
              <div class="mt-4 flex justify-between text-sm"><span class="text-[var(--color-text-muted)]">تعداد اقلام</span><b>{{ guestItems().length.toLocaleString('fa-IR') }}</b></div>
              <div class="mt-3 flex justify-between text-sm"><span class="text-[var(--color-text-muted)]">جمع تقریبی</span><b class="text-[var(--color-price)]">{{ formatMoney(guestTotal()) }}</b></div>
              <p class="mt-3 text-xs leading-6 text-[var(--color-text-muted)]">مبلغ نهایی، تخفیف و هزینه ارسال بعد از ورود و محاسبه در سرور مشخص می‌شود.</p>
              <a routerLink="/checkout" class="mt-5 flex h-11 items-center justify-center rounded-[4px] bg-[var(--color-primary)] text-sm font-bold text-white">ورود و ادامه ثبت سفارش</a>
              <button type="button" (click)="clearGuestCart()" class="mt-3 w-full rounded-[4px] border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-600">خالی‌کردن سبد خرید</button>
            </aside>
          </div>
        } @else {
          <div class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] px-5 py-16 text-center"><div class="mx-auto flex size-14 items-center justify-center border border-[var(--color-border)] text-[var(--color-text-muted)]"><app-icon name="shopping-bag" size="26" /></div><h2 class="mt-4 font-bold text-[var(--color-heading)]">سبد خرید شما خالی است</h2><p class="mt-2 text-sm text-[var(--color-text-muted)]">محصولات موردنظرتان را به سبد اضافه کنید.</p><a routerLink="/products" class="mt-5 inline-flex rounded-[4px] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white">مشاهده محصولات</a></div>
        }
      } @else if (!isCustomer()) {
        @if (pageError()) { <div role="alert" class="mb-4 rounded-[4px] bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</div> }
        <div class="rounded-[4px] border border-amber-200 bg-amber-50 p-6 text-sm leading-7 text-amber-800">سبد خرید برای حساب مشتری در دسترس است. لطفاً با حساب مشتری وارد شوید.</div>
      } @else {
        @if (pageError()) { <div role="alert" class="mb-5 rounded-[4px] bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</div> }
        @if (mergeNotice()) { <div role="status" class="mb-5 rounded-[4px] bg-amber-50 p-4 text-sm leading-7 text-amber-800">{{ mergeNotice() }}</div> }
        @if (mergePending()) { <div class="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-amber-200 bg-amber-50 p-4"><p class="text-sm leading-6 text-amber-800">انتقال سبد مهمان هنوز تأیید نشده است؛ اقلام محلی حذف نشده‌اند.</p><button type="button" (click)="mergeGuestCart()" [disabled]="merging()" class="rounded-[4px] bg-amber-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{{ merging() ? 'در حال انتقال...' : 'تلاش دوباره برای انتقال' }}</button></div> }
        @if (isLoading()) { <p class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-8 text-sm text-[var(--color-text-muted)]">در حال دریافت سبد خرید...</p> }
        @else if (!cart()?.items?.length) { <div class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] px-5 py-16 text-center"><div class="mx-auto flex size-14 items-center justify-center border border-[var(--color-border)] text-[var(--color-text-muted)]"><app-icon name="shopping-bag" size="26" /></div><h2 class="mt-4 font-bold text-[var(--color-heading)]">سبد خرید شما خالی است</h2><p class="mt-2 text-sm text-[var(--color-text-muted)]">پس از اضافه‌کردن محصولات، آن‌ها را اینجا می‌بینید.</p><a routerLink="/products" class="mt-5 inline-flex rounded-[4px] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white">مشاهده محصولات</a></div> }
        @else {
          <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <section class="space-y-3">@for (item of cart()!.items; track item.variantId) { <article class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-4 sm:p-5"><div class="flex gap-4">@if (item.imageMediaId) { <img [src]="imageUrl(item.imageMediaId)" [alt]="item.productName" loading="lazy" decoding="async" class="size-24 shrink-0 rounded-[4px] bg-[var(--color-surface)] object-cover sm:size-28"> } @else { <div class="flex size-24 shrink-0 items-center justify-center rounded-[4px] bg-[var(--color-surface)] text-[var(--color-text-muted)] sm:size-28"><app-icon name="image" size="26" /></div> }<div class="min-w-0 flex-1"><div class="flex flex-wrap items-start justify-between gap-2"><div><h2 class="font-bold text-[var(--color-heading)]">{{ item.productName }} @if (item.isDownloadable) { <span class="ms-2 rounded-full bg-[var(--color-surface)] px-2 py-1 text-[10px] text-[var(--color-text-muted)]">دانلودی</span> }</h2><p class="mt-1 text-xs text-[var(--color-text-muted)]">{{ item.variantTitle || 'نوع محصول' }}</p><p class="mt-1 text-[11px] text-[var(--color-text-muted)]" dir="ltr">{{ item.sku }}</p></div><button type="button" (click)="removeItem(item)" [disabled]="busyVariantId() !== null" class="text-xs font-semibold text-rose-600 disabled:opacity-40">{{ busyVariantId() === item.variantId ? 'در حال حذف...' : 'حذف' }}</button></div><div class="mt-4 flex flex-wrap items-center justify-between gap-3"><div class="flex items-center gap-2 rounded-[4px] border border-[var(--color-border)] p-1"><button type="button" (click)="changeQuantity(item, item.quantity-1)" [disabled]="busyVariantId() !== null" aria-label="کاهش تعداد" class="flex size-8 items-center justify-center rounded-md text-lg disabled:opacity-30">−</button><span class="min-w-7 text-center text-sm font-bold">{{ item.quantity }}</span><button type="button" (click)="changeQuantity(item, item.quantity+1)" [disabled]="busyVariantId() !== null" aria-label="افزایش تعداد" class="flex size-8 items-center justify-center rounded-md text-lg disabled:opacity-30">+</button></div><div class="text-left"><p class="text-[11px] text-[var(--color-text-muted)]">قیمت واحد {{ formatMoney(item.unitPrice) }}</p><p class="mt-1 font-bold text-[var(--color-price)]">{{ formatMoney(item.lineTotal) }}</p></div></div>@if (!item.isAvailable || item.quantity > item.availableQuantity) { <p class="mt-3 rounded-[4px] bg-amber-50 p-2 text-xs leading-5 text-amber-800">این نوع محصول در حال حاضر موجود نیست یا تعداد انتخابی بیشتر از موجودی فعلی است.</p> }</div></div></article> }</section>
            <aside class="h-fit rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-5 "><h2 class="font-bold text-[var(--color-heading)]">خلاصه سبد</h2><div class="mt-4 flex justify-between text-sm"><span class="text-[var(--color-text-muted)]">جمع اقلام</span><b class="text-[var(--color-price)]">{{ formatMoney(cart()!.itemsTotal) }}</b></div><p class="mt-3 text-xs leading-6 text-[var(--color-text-muted)]">هزینه ارسال و تخفیف در مرحله بعد محاسبه می‌شود. فایل محصولات دانلودی پس از پرداخت در بخش دانلودهای من قرار می‌گیرد.</p><div class="mt-5 border-t border-[var(--color-border)] pt-4"><a routerLink="/checkout" [class.pointer-events-none]="!cart()!.canCheckout || busyVariantId() !== null" [class.opacity-40]="!cart()!.canCheckout || busyVariantId() !== null" class="flex h-11 items-center justify-center rounded-[4px] bg-[var(--color-primary)] text-sm font-bold text-white">ادامه به پرداخت</a>@if (!cart()!.canCheckout) { <p class="mt-2 text-xs leading-5 text-amber-700">برای ادامه، اقلام ناموجود یا تعدادهای نامعتبر را اصلاح کنید.</p> }</div><button type="button" (click)="clearCart()" [disabled]="clearBusy() || busyVariantId() !== null" class="mt-3 w-full rounded-[4px] border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-600 disabled:opacity-40">{{ clearBusy() ? 'در حال خالی‌کردن...' : clearConfirm() ? 'تأیید خالی‌کردن سبد' : 'خالی‌کردن سبد خرید' }}</button></aside>
          </div>
        }
      }
    </section>
  `,
  styles: [`
    :host { display:block; min-width:0; }
    .cart-page { min-width:0; color:var(--color-text); }
    .cart-page__heading {
      box-sizing:border-box;
      display:flex;
      align-items:center;
      min-width:0;
      margin:0 0 1.5rem;
      padding:1.25rem 1rem 1.4rem;
      border-bottom:1px solid var(--color-border);
    }
    .cart-page__heading > div { min-width:0; }
    .cart-page__eyebrow { margin:0 0 .4rem; color:var(--color-primary); font-size:.7rem; font-weight:700; line-height:1.7; }
    .cart-page__heading h1 { margin:0; color:var(--color-heading); font-size:clamp(1.4rem,2.5vw,1.8rem); font-weight:800; line-height:1.5; }
    .cart-page__heading > div > p:last-child { margin:.55rem 0 0; color:var(--color-text-muted); font-size:.82rem; line-height:1.9; }
    .cart-page article, .cart-page aside, .cart-page [role="alert"], .cart-page [role="status"] {
      border-color:var(--color-border);
      box-shadow:none;
    }
    .cart-page aside { background:var(--color-card-background); }
    .cart-page button, .cart-page a { cursor:pointer; }
    .cart-page button:disabled { cursor:not-allowed; }
    .cart-page img { border-radius:3px; }
    @media(max-width:520px) {
      .cart-page__heading { padding:1rem .75rem 1.1rem; }
    }
  `],
})
export class CartPage {
  private readonly api = inject(CartApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly guestCart = inject(GuestCartService);
  private readonly cartBadge = inject(CartBadgeService);
  private readonly mediaApi = inject(MediaApiService);
  protected readonly isGuest = signal(!this.auth.isAuthenticated);
  protected readonly isCustomer = computed(() => {
    const roles = this.auth.currentUser()?.roles ?? [];
    return roles.length === 1 && roles[0] === 'Customer';
  });
  protected readonly guestItems = this.guestCart.items;
  protected readonly guestTotal = computed(() => this.guestItems().reduce((sum, item) => sum + item.unitPrice * item.quantity, 0));
  protected readonly cart = signal<CustomerCart | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly mergeNotice = signal('');
  protected readonly mergePending = signal(false);
  protected readonly merging = signal(false);
  protected readonly busyVariantId = signal<number | null>(null);
  protected readonly clearBusy = signal(false);
  protected readonly clearConfirm = signal(false);

  constructor() {
    const skipped = Number(this.route.snapshot.queryParamMap.get('mergeSkipped') ?? 0);
    const reduced = Number(this.route.snapshot.queryParamMap.get('mergeReduced') ?? 0);
    if (skipped || reduced) {
      const parts: string[] = [];
      if (skipped > 0) parts.push(`${skipped.toLocaleString('fa-IR')} قلم به دلیل ناموجود بودن یا محدودیت منتقل نشد`);
      if (reduced > 0) parts.push(`تعداد ${reduced.toLocaleString('fa-IR')} قلم با موجودی هماهنگ شد`);
      this.mergeNotice.set(parts.join('؛ ') + '؛ لطفاً سبد به‌روزشده را بررسی کنید.');
    }
    if (this.isGuest()) {
      this.isLoading.set(false);
      return;
    }
    this.auth.loadCurrentUser().subscribe({
      next: user => {
        if (user.roles.length === 1 && user.roles[0] === 'Customer') this.loadCart();
        else this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        if (!this.auth.isAuthenticated) this.isGuest.set(true);
        else this.pageError.set('بررسی نشست کاربری انجام نشد. اتصال سرور را بررسی و دوباره تلاش کنید.');
      },
    });
  }

  protected loadCart(): void {
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getCart().subscribe({
      next: cart => {
        this.cart.set(cart);
        this.cartBadge.update(cart);
        this.isLoading.set(false);
        if (this.guestItems().length) this.mergeGuestCart();
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.mergePending.set(this.guestItems().length > 0);
        this.pageError.set(this.errorMessage(error, 'دریافت سبد خرید انجام نشد.'));
      },
    });
  }

  protected mergeGuestCart(): void {
    if (this.merging() || !this.guestItems().length) return;
    const request = this.guestCart.merge();
    if (!request) return;
    this.merging.set(true);
    this.pageError.set('');
    request.subscribe({
      next: result => {
        this.cart.set(result.cart);
        this.cartBadge.update(result.cart);
        this.merging.set(false);
        this.mergePending.set(false);
        const notices: string[] = [];
        if (result.skippedVariantIds.length) notices.push(`${result.skippedVariantIds.length.toLocaleString('fa-IR')} قلم به دلیل ناموجود بودن یا محدودیت سبد منتقل نشد`);
        if (result.reducedVariantIds.length) notices.push(`تعداد ${result.reducedVariantIds.length.toLocaleString('fa-IR')} قلم با موجودی فعلی هماهنگ شد`);
        this.mergeNotice.set(notices.length ? notices.join('؛ ') + '؛ سبد حساب شما به‌روزرسانی شد.' : 'سبد مهمان با موفقیت به حساب شما منتقل شد.');
      },
      error: (error: unknown) => {
        this.merging.set(false);
        this.mergePending.set(true);
        this.pageError.set(this.errorMessage(error, 'انتقال سبد مهمان انجام نشد؛ اقلام ذخیره‌شده باقی مانده‌اند.'));
      },
    });
  }

  protected changeGuestQuantity(item: GuestCartItem, quantity: number): void { this.guestCart.setQuantity(item.variantId, quantity); }
  protected removeGuestItem(item: GuestCartItem): void { this.guestCart.remove(item.variantId); }
  protected clearGuestCart(): void { this.guestCart.clear(); }

  protected changeQuantity(item: CustomerCartItem, quantity: number): void {
    if (this.busyVariantId() !== null || quantity < 1) return;
    this.busyVariantId.set(item.variantId);
    this.pageError.set('');
    this.api.setItem(item.variantId, { quantity }).subscribe({
      next: cart => { this.cart.set(cart); this.cartBadge.update(cart); this.busyVariantId.set(null); },
      error: (error: unknown) => { this.busyVariantId.set(null); this.pageError.set(this.errorMessage(error, 'تغییر تعداد انجام نشد.')); },
    });
  }

  protected removeItem(item: CustomerCartItem): void {
    if (this.busyVariantId() !== null) return;
    this.busyVariantId.set(item.variantId);
    this.api.removeItem(item.variantId).subscribe({
      next: cart => { this.cart.set(cart); this.cartBadge.update(cart); this.busyVariantId.set(null); },
      error: (error: unknown) => { this.busyVariantId.set(null); this.pageError.set(this.errorMessage(error, 'حذف کالا از سبد انجام نشد.')); },
    });
  }

  protected clearCart(): void {
    if (this.clearBusy() || this.busyVariantId() !== null) return;
    if (!this.clearConfirm()) { this.clearConfirm.set(true); return; }
    this.clearBusy.set(true);
    this.api.clear().subscribe({
      next: () => { this.clearBusy.set(false); this.clearConfirm.set(false); this.loadCart(); },
      error: (error: unknown) => { this.clearBusy.set(false); this.clearConfirm.set(false); this.pageError.set(this.errorMessage(error, 'خالی‌کردن سبد خرید انجام نشد.')); },
    });
  }

  protected imageUrl(id: string): string { return this.mediaApi.fileUrl(id, true); }
  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'این عملیات فقط برای حساب مشتری در دسترس است.';
      if (error.status === 409) return error.error?.detail ?? 'موجودی یا اطلاعات کالا تغییر کرده است؛ سبد را تازه‌سازی کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با API برقرار نشد. اجرای بک‌اند روی https://localhost:7269 را بررسی کنید.';
    }
    return fallback;
  }
}
