import { DOCUMENT } from '@angular/common';
import { Component, ElementRef, HostListener, ViewChild, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../admin/src/app/core/auth/auth.service';
import { CartApiService } from '../../../../admin/src/app/core/customer/cart-api.service';
import { CartBadgeService } from '../../../../admin/src/app/core/customer/cart-badge.service';
import { CustomerCart, CustomerCartItem } from '../../../../admin/src/app/core/customer/cart.models';
import { GuestCartItem, GuestCartService } from '../../../../admin/src/app/core/customer/guest-cart.service';
import { MediaApiService } from '../../../../admin/src/app/core/media/media-api.service';
import { IconComponent } from '../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-cart-drawer',
  imports: [RouterLink, IconComponent],
  styles: [`
    .cart-drawer-panel {
      position: fixed;
      inset-block: 0;
      left: 0;
      right: auto;
      z-index: 101;
      display: flex;
      width: min(28rem, 100vw);
      height: 100vh;
      height: 100dvh;
      min-height: 0;
      flex-direction: column;
      overflow: hidden;
      background-color: var(--color-card-background, var(--color-background, #fff));
      color: var(--color-text, #172033);
      box-shadow: 0 20px 60px rgb(15 23 42 / 20%);
    }
  `],
  template: `
    <button #triggerButton type="button" (click)="openDrawer()" class="relative flex size-10 items-center justify-center rounded-none border border-[var(--color-border)] text-[var(--color-text)] transition hover:bg-[var(--color-surface)]" aria-label="باز کردن سبد خرید">
      <app-icon name="shopping-bag" size="20" />
      @if (cartCount() > 0) { <span class="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[10px] font-bold leading-5 text-white">{{ cartCount() > 99 ? '۹۹+' : cartCount().toLocaleString('fa-IR') }}</span> }
    </button>

    @if (opened()) {
      <div class="fixed inset-0 z-[100] overflow-hidden" dir="rtl">
        <button type="button" class="absolute inset-0 z-[100] bg-slate-950/40 backdrop-blur-[2px]" aria-label="بستن سبد خرید" (click)="closeDrawer()"></button>
        <aside #drawerPanel role="dialog" tabindex="-1" aria-modal="true" aria-labelledby="cart-drawer-title" class="cart-drawer-panel border-s border-[var(--color-border)]">
          <header class="flex shrink-0 items-center justify-between border-b border-[var(--color-border)] px-5 py-4">
            <div><h2 id="cart-drawer-title" class="font-bold text-[var(--color-heading)]">سبد خرید</h2><p class="mt-1 text-xs text-[var(--color-text-muted)]">{{ cartCount().toLocaleString('fa-IR') }} عدد کالا</p></div>
            <button type="button" (click)="closeDrawer()" data-autofocus aria-label="بستن" class="flex size-9 items-center justify-center rounded-none border border-[var(--color-border)] text-[var(--color-text)] transition hover:bg-[var(--color-surface)]"><app-icon name="close" size="19" /></button>
          </header>

          @if (loading()) {
            <div class="flex min-h-0 flex-1 items-center justify-center bg-[var(--color-card-background)] px-5 text-sm text-[var(--color-text-muted)]">در حال دریافت سبد خرید...</div>
          } @else if (error()) {
            <div class="m-5 shrink-0 border border-[var(--color-border)] bg-[var(--color-card-background)] p-4 text-sm leading-6 text-[var(--color-text)]" role="alert"><p>{{ error() }}</p><button type="button" (click)="retryLoad()" [disabled]="loading()" class="mt-3 inline-flex min-h-9 items-center border border-[var(--color-border)] px-3 text-xs font-bold text-[var(--color-heading)] hover:bg-[var(--color-surface)] disabled:opacity-50">تلاش دوباره</button></div>
          } @else if (!isCustomer() && !isGuest()) {
            <div class="flex min-h-0 flex-1 items-center justify-center bg-[var(--color-card-background)] p-6 text-center text-sm leading-7 text-[var(--color-text-muted)]">سبد خرید برای حساب مشتری در دسترس است.</div>
          } @else if (isGuest() ? !guestItems().length : !cart()?.items.length) {
            <div class="flex min-h-0 flex-1 flex-col items-center justify-center bg-[var(--color-card-background)] p-8 text-center">
              <app-icon name="shopping-bag" size="48" strokeWidth="1.35" />
              <p class="mt-4 font-bold text-[var(--color-heading)]">سبد خرید خالی است</p><p class="mt-2 text-sm text-[var(--color-text-muted)]">هنوز محصولی به سبد خرید اضافه نکرده‌اید.</p>
              <a routerLink="/products" (click)="closeDrawer()" class="mt-5 rounded-none bg-[var(--color-primary)] px-5 py-3 text-sm font-bold text-white">مشاهده محصولات</a>
            </div>
          } @else {
            <div class="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-[var(--color-card-background)] p-4">
              @if (isGuest()) {
                @for (item of guestItems(); track item.variantId) {
                  <article class="flex gap-3 border-b border-[var(--color-border)] pb-3">
                    @if (item.imageMediaId) { <img [src]="imageUrl(item.imageMediaId)" [alt]="item.productName" class="size-20 shrink-0 rounded-none bg-[var(--color-surface)] object-cover" loading="lazy"> }
                    @else { <div class="flex size-20 shrink-0 items-center justify-center bg-[var(--color-surface)] text-[var(--color-text-muted)]"><app-icon name="shopping-bag" size="28" /></div> }
                    <div class="min-w-0 flex-1">
                      <a [routerLink]="['/products', item.productSlug]" (click)="closeDrawer()" class="line-clamp-2 text-sm font-semibold leading-6 text-[var(--color-heading)]">{{ item.productName }}</a>
                      <p class="mt-1 text-xs text-[var(--color-text-muted)]">{{ item.variantTitle || 'نوع محصول' }}</p>
                      <p class="mt-1 text-[11px] text-[var(--color-text-muted)]">قیمت واحد: {{ money(item.unitPrice) }}</p>
                      <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center gap-2">
                          <button type="button" (click)="setGuestQuantity(item,item.quantity-1)" [disabled]="item.quantity<=1" [attr.aria-label]="'کاهش تعداد ' + item.productName" class="flex size-8 items-center justify-center border border-[var(--color-border)] text-sm disabled:opacity-30">−</button>
                          <span class="min-w-5 text-center text-xs font-bold tabular-nums">{{ item.quantity.toLocaleString('fa-IR') }}</span>
                          <button type="button" (click)="setGuestQuantity(item,item.quantity+1)" [disabled]="item.quantity>=item.maxQuantity" [attr.aria-label]="'افزایش تعداد ' + item.productName" class="flex size-8 items-center justify-center border border-[var(--color-border)] text-sm disabled:opacity-30">+</button>
                          <button type="button" (click)="removeGuest(item)" [attr.aria-label]="'حذف ' + item.productName" class="ms-1 text-xs font-semibold text-rose-600">حذف</button>
                        </div>
                        <div class="text-end"><span class="block text-[10px] text-[var(--color-text-muted)]">مبلغ</span><b class="whitespace-nowrap text-sm text-[var(--color-heading)]">{{ money(item.unitPrice*item.quantity) }}</b></div>
                      </div>
                    </div>
                  </article>
                }
              } @else {
                @for (item of cart()!.items; track item.variantId) {
                  <article class="flex gap-3 border-b border-[var(--color-border)] pb-3">
                    @if (item.imageMediaId) { <img [src]="imageUrl(item.imageMediaId)" [alt]="item.productName" class="size-20 shrink-0 rounded-none bg-[var(--color-surface)] object-cover" loading="lazy"> }
                    @else { <div class="flex size-20 shrink-0 items-center justify-center bg-[var(--color-surface)] text-[var(--color-text-muted)]"><app-icon name="shopping-bag" size="28" /></div> }
                    <div class="min-w-0 flex-1">
                      <p class="line-clamp-2 text-sm font-semibold leading-6 text-[var(--color-heading)]">{{ item.productName }}</p>
                      <p class="mt-1 text-xs text-[var(--color-text-muted)]">{{ item.variantTitle || 'نوع محصول' }}</p>
                      <p class="mt-1 text-[11px] text-[var(--color-text-muted)]">قیمت واحد: {{ money(item.unitPrice) }}</p>
                      @if (!item.isAvailable || item.quantity>item.availableQuantity) { <p class="mt-2 text-[11px] font-medium leading-5 text-[var(--color-primary)]">{{ item.isAvailable ? 'تعداد انتخاب‌شده بیشتر از موجودی فعلی است.' : 'این کالا در حال حاضر موجود نیست.' }}</p> }
                      <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center gap-2">
                          <button type="button" (click)="decreaseQuantity(item)" [disabled]="busy() || item.quantity<=1 || !item.isAvailable" [attr.aria-label]="'کاهش تعداد ' + item.productName" class="flex size-8 items-center justify-center border border-[var(--color-border)] text-sm disabled:opacity-30">−</button>
                          <span class="min-w-5 text-center text-xs font-bold tabular-nums">{{ item.quantity.toLocaleString('fa-IR') }}</span>
                          <button type="button" (click)="setQuantity(item,item.quantity+1)" [disabled]="busy() || !item.isAvailable || item.quantity>=item.availableQuantity" [attr.aria-label]="'افزایش تعداد ' + item.productName" class="flex size-8 items-center justify-center border border-[var(--color-border)] text-sm disabled:opacity-30">+</button>
                          <button type="button" (click)="removeItem(item)" [disabled]="busy()" [attr.aria-label]="'حذف ' + item.productName" class="ms-1 text-xs font-semibold text-rose-600 disabled:opacity-40">حذف</button>
                        </div>
                        <div class="text-end"><span class="block text-[10px] text-[var(--color-text-muted)]">مبلغ</span><b class="whitespace-nowrap text-sm text-[var(--color-heading)]">{{ money(item.lineTotal) }}</b></div>
                      </div>
                    </div>
                  </article>
                }
              }
            </div>
            <footer class="shrink-0 border-t border-[var(--color-border)] bg-[var(--color-card-background)] p-5">
              <div class="flex items-center justify-between text-sm"><span class="text-[var(--color-text-muted)]">جمع سبد خرید</span><strong class="text-base text-[var(--color-heading)]">{{ money(isGuest() ? guestTotal() : cart()!.itemsTotal) }}</strong></div>
              <p class="mt-2 text-[11px] leading-5 text-[var(--color-text-muted)]">هزینه ارسال و مبلغ نهایی در مرحله ثبت سفارش محاسبه می‌شود.</p>
              <a routerLink="/cart" (click)="closeDrawer()" class="mt-4 flex h-11 items-center justify-center rounded-none border border-[var(--color-border)] text-sm font-bold text-[var(--color-text)] hover:bg-[var(--color-surface)]">مشاهده سبد خرید</a>
              <a routerLink="/checkout" (click)="!isGuest() && !cart()?.canCheckout ? $event.preventDefault() : closeDrawer()" [attr.aria-disabled]="!isGuest() && !cart()?.canCheckout" [attr.tabindex]="!isGuest() && !cart()?.canCheckout ? -1 : 0" [class.pointer-events-none]="!isGuest() && !cart()?.canCheckout" [class.opacity-40]="!isGuest() && !cart()?.canCheckout" class="mt-2 flex h-11 items-center justify-center rounded-none bg-[var(--color-primary)] text-sm font-bold text-white">ادامه ثبت سفارش</a>
            </footer>
          }
        </aside>
      </div>
    }
  `,
})
export class CartDrawerComponent {
  private readonly document = inject(DOCUMENT);
  @ViewChild('triggerButton') private triggerButton?: ElementRef<HTMLButtonElement>;
  @ViewChild('drawerPanel') private drawerPanel?: ElementRef<HTMLElement>;
  private previousBodyOverflow = '';
  private previousHtmlOverflow = '';
  private readonly auth = inject(AuthService);
  private readonly api = inject(CartApiService);
  private readonly badge = inject(CartBadgeService);
  private readonly guest = inject(GuestCartService);
  private readonly media = inject(MediaApiService);
  protected readonly opened = signal(false);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly cart = signal<CustomerCart | null>(null);
  protected readonly guestItems = this.guest.items;
  protected readonly guestTotal = computed(() => this.guestItems().reduce((sum,item)=>sum+sumPrice(item.unitPrice,item.quantity),0));
  protected readonly cartCount = computed(() => this.auth.isAuthenticated ? (this.isCustomer() ? this.badge.count() : 0) : this.guest.quantityCount());
  protected readonly isGuest = computed(() => !this.auth.isAuthenticated);
  protected readonly isCustomer = computed(() => {
    const roles=this.auth.currentUser()?.roles ?? [];
    return roles.length===1 && roles[0]==='Customer';
  });
  protected readonly busy = signal(false);

  protected openDrawer(): void {
    if (this.opened()) return;
    this.previousBodyOverflow = this.document.body.style.overflow;
    this.previousHtmlOverflow = this.document.documentElement.style.overflow;
    this.document.body.style.overflow = 'hidden';
    this.document.documentElement.style.overflow = 'hidden';
    this.opened.set(true);
    this.error.set('');
    setTimeout(() => {
      const panel = this.drawerPanel?.nativeElement;
      if (!panel) return;
      (panel.querySelector<HTMLElement>('[data-autofocus]') ?? panel).focus();
    }, 0);
    this.loadCart();
  }

  protected retryLoad(): void {
    if (this.loading()) return;
    this.error.set('');
    this.loadCart();
  }

  protected closeDrawer(): void {
    if (!this.opened()) return;
    this.opened.set(false);
    this.document.body.style.overflow = this.previousBodyOverflow;
    this.document.documentElement.style.overflow = this.previousHtmlOverflow;
    setTimeout(() => this.triggerButton?.nativeElement.focus(), 0);
  }

  @HostListener('document:keydown', ['$event'])
  protected onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.opened()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeDrawer();
      return;
    }
    if (event.key !== 'Tab') return;
    const panel = this.drawerPanel?.nativeElement;
    if (!panel) return;
    const focusable = Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])'))
      .filter(element => !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true');
    if (!focusable.length) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = this.document.activeElement;
    if (event.shiftKey && (active === first || !panel.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  }

  private loadCart(): void {
    if (!this.auth.isAuthenticated) return;
    this.loading.set(true);
    const load = () => {
      if (!this.isCustomer()) {
        this.loading.set(false);
        return;
      }
      this.api.getCart().subscribe({
        next: cart => {
          this.cart.set(cart);
          this.badge.update(cart);
          this.loading.set(false);
          this.error.set('');
        },
        error: () => {
          this.error.set('دریافت سبد خرید انجام نشد. دوباره تلاش کنید.');
          this.loading.set(false);
        },
      });
    };
    if (this.auth.currentUser()) load();
    else this.auth.loadCurrentUser().subscribe({
      next: () => load(),
      error: () => {
        this.loading.set(false);
        this.error.set('بررسی حساب کاربری انجام نشد.');
      },
    });
  }
  protected setGuestQuantity(item:GuestCartItem,quantity:number):void { this.guest.setQuantity(item.variantId,quantity); }
  protected removeGuest(item:GuestCartItem):void { this.guest.remove(item.variantId); }
  protected decreaseQuantity(item: CustomerCartItem): void {
    if (!item.isAvailable || item.quantity <= 1) return;
    this.setQuantity(item, Math.min(item.quantity - 1, item.availableQuantity));
  }

  protected setQuantity(item:CustomerCartItem,quantity:number):void {
    if (this.busy() || quantity < 1 || !item.isAvailable || quantity > item.availableQuantity) return;
    this.busy.set(true);
    this.api.setItem(item.variantId,{quantity}).subscribe({next:cart=>{this.cart.set(cart);this.badge.update(cart);this.busy.set(false);},error:()=>{this.busy.set(false);this.error.set('تغییر تعداد انجام نشد.');}});
  }
  protected removeItem(item:CustomerCartItem):void {
    if(this.busy())return;this.busy.set(true);
    this.api.removeItem(item.variantId).subscribe({next:cart=>{this.cart.set(cart);this.badge.update(cart);this.busy.set(false);},error:()=>{this.busy.set(false);this.error.set('حذف کالا انجام نشد.');}});
  }
  protected imageUrl(id:string):string { return this.media.fileUrl(id,true); }
  protected money(value:number):string { return new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2}).format(value); }
}

function sumPrice(price:number,quantity:number):number { return price*quantity; }
