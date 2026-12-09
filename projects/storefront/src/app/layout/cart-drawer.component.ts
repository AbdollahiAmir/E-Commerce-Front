import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../admin/src/app/core/auth/auth.service';
import { CartApiService } from '../../../../admin/src/app/core/customer/cart-api.service';
import { CartBadgeService } from '../../../../admin/src/app/core/customer/cart-badge.service';
import { CustomerCart, CustomerCartItem } from '../../../../admin/src/app/core/customer/cart.models';
import { GuestCartItem, GuestCartService } from '../../../../admin/src/app/core/customer/guest-cart.service';
import { MediaApiService } from '../../../../admin/src/app/core/media/media-api.service';

@Component({
  selector: 'app-cart-drawer',
  imports: [RouterLink],
  template: `
    <button type="button" (click)="openDrawer()" class="relative flex size-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50" aria-label="باز کردن سبد خرید">
      <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>
      @if (cartCount() > 0) { <span class="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold leading-5 text-white">{{ cartCount() > 99 ? '۹۹+' : cartCount().toLocaleString('fa-IR') }}</span> }
    </button>

    @if (opened()) {
      <div class="fixed inset-0 z-[100] flex justify-end" dir="rtl">
        <button type="button" class="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px]" aria-label="بستن سبد خرید" (click)="closeDrawer()"></button>
        <aside role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title" class="cart-drawer-panel relative z-10 flex h-full w-full max-w-md flex-col border-s border-slate-200 shadow-2xl" style="background-color: var(--color-card-background, Canvas) !important; opacity: 1;">
          <header class="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div><h2 id="cart-drawer-title" class="font-bold text-slate-900">سبد خرید</h2><p class="mt-1 text-xs text-slate-500">{{ cartCount().toLocaleString('fa-IR') }} عدد کالا</p></div>
            <button type="button" (click)="closeDrawer()" aria-label="بستن" class="flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"><svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
          </header>

          @if (loading()) {
            <div class="flex flex-1 items-center justify-center text-sm text-slate-500">در حال دریافت سبد خرید...</div>
          } @else if (error()) {
            <div class="m-5 rounded-xl bg-rose-50 p-4 text-sm leading-6 text-rose-700">{{ error() }}</div>
          } @else if (!isCustomer() && !isGuest()) {
            <div class="flex flex-1 items-center justify-center p-6 text-center text-sm leading-7 text-slate-500" style="background-color: var(--color-card-background, Canvas) !important;">سبد خرید برای حساب مشتری در دسترس است.</div>
          } @else if (isGuest() ? !guestItems().length : !cart()?.items.length) {
            <div class="flex min-h-[calc(100dvh-76px)] flex-1 flex-col items-center justify-center p-8 text-center" style="background-color: var(--color-card-background, Canvas) !important; opacity: 1;">
              <svg viewBox="0 0 48 48" class="size-14 text-slate-300" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M8 16h32l-2.5 26h-27L8 16Z"/><path d="M17 17v-5a7 7 0 0 1 14 0v5"/></svg>
              <p class="mt-4 font-bold text-slate-800">سبد خرید خالی است</p><p class="mt-2 text-sm text-slate-500">هنوز محصولی به سبد خرید اضافه نکرده‌اید.</p>
              <a routerLink="/products" (click)="closeDrawer()" class="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white">مشاهده محصولات</a>
            </div>
          } @else {
            <div class="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
              @if (isGuest()) {
                @for (item of guestItems(); track item.variantId) {
                  <article class="flex gap-3 border-b border-slate-100 pb-3">
                    @if (item.imageMediaId) { <img [src]="imageUrl(item.imageMediaId)" [alt]="item.productName" class="size-20 shrink-0 rounded-lg bg-slate-100 object-cover" loading="lazy"> }
                    @else { <div class="size-20 shrink-0 rounded-lg bg-slate-100"></div> }
                    <div class="min-w-0 flex-1">
                      <a [routerLink]="['/products', item.productSlug]" (click)="closeDrawer()" class="line-clamp-2 text-sm font-semibold text-slate-800">{{ item.productName }}</a>
                      <p class="mt-1 text-xs text-slate-500">{{ item.variantTitle || 'نوع محصول' }}</p>
                      <div class="mt-2 flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2"><button type="button" (click)="setGuestQuantity(item,item.quantity-1)" [disabled]="item.quantity<=1" class="size-7 rounded-md border border-slate-200 disabled:opacity-30">−</button><span class="text-xs font-bold">{{ item.quantity }}</span><button type="button" (click)="setGuestQuantity(item,item.quantity+1)" [disabled]="item.quantity>=item.maxQuantity" class="size-7 rounded-md border border-slate-200 disabled:opacity-30">+</button><button type="button" (click)="removeGuest(item)" class="text-xs text-rose-600">حذف</button></div>
                        <b class="whitespace-nowrap text-xs text-slate-800">{{ money(item.unitPrice*item.quantity) }}</b>
                      </div>
                    </div>
                  </article>
                }
              } @else {
                @for (item of cart()!.items; track item.variantId) {
                  <article class="flex gap-3 border-b border-slate-100 pb-3">
                    @if (item.imageMediaId) { <img [src]="imageUrl(item.imageMediaId)" [alt]="item.productName" class="size-20 shrink-0 rounded-lg bg-slate-100 object-cover" loading="lazy"> }
                    @else { <div class="size-20 shrink-0 rounded-lg bg-slate-100"></div> }
                    <div class="min-w-0 flex-1">
                      <p class="line-clamp-2 text-sm font-semibold text-slate-800">{{ item.productName }}</p><p class="mt-1 text-xs text-slate-500">{{ item.variantTitle || 'نوع محصول' }}</p>
                      @if (!item.isAvailable || item.quantity>item.availableQuantity) { <p class="mt-1 text-[11px] text-amber-700">موجودی این کالا تغییر کرده است.</p> }
                      <div class="mt-2 flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2"><button type="button" (click)="setQuantity(item,item.quantity-1)" [disabled]="busy() || item.quantity<=1" class="size-7 rounded-md border border-slate-200 disabled:opacity-30">−</button><span class="text-xs font-bold">{{ item.quantity }}</span><button type="button" (click)="setQuantity(item,item.quantity+1)" [disabled]="busy()" class="size-7 rounded-md border border-slate-200 disabled:opacity-30">+</button><button type="button" (click)="removeItem(item)" [disabled]="busy()" class="text-xs text-rose-600 disabled:opacity-40">حذف</button></div>
                        <b class="whitespace-nowrap text-xs text-slate-800">{{ money(item.lineTotal) }}</b>
                      </div>
                    </div>
                  </article>
                }
              }
            </div>
            <footer class="border-t border-slate-200 bg-white p-5">
              <div class="flex items-center justify-between text-sm"><span class="text-slate-500">جمع سبد خرید</span><strong class="text-base text-slate-900">{{ money(isGuest() ? guestTotal() : cart()!.itemsTotal) }}</strong></div>
              <p class="mt-2 text-[11px] leading-5 text-slate-400">هزینه ارسال و مبلغ نهایی در مرحله ثبت سفارش محاسبه می‌شود.</p>
              <a routerLink="/cart" (click)="closeDrawer()" class="mt-4 flex h-11 items-center justify-center rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50">مشاهده سبد خرید</a>
              <a routerLink="/checkout" (click)="closeDrawer()" [class.pointer-events-none]="!isGuest() && !cart()?.canCheckout" [class.opacity-40]="!isGuest() && !cart()?.canCheckout" class="mt-2 flex h-11 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">ادامه ثبت سفارش</a>
            </footer>
          }
        </aside>
      </div>
    }
  `,
})
export class CartDrawerComponent {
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
    this.opened.set(true);
    this.error.set('');
    if (!this.auth.isAuthenticated) return;
    this.loading.set(true);
    const load = () => {
      if (!this.isCustomer()) { this.loading.set(false); return; }
      this.api.getCart().subscribe({next: cart=>{this.cart.set(cart);this.badge.update(cart);this.loading.set(false);},error:()=>{this.error.set('دریافت سبد خرید انجام نشد. دوباره تلاش کنید.');this.loading.set(false);}});
    };
    if (this.auth.currentUser()) load();
    else this.auth.loadCurrentUser().subscribe({next:()=>load(),error:()=>{this.loading.set(false);this.error.set('بررسی حساب کاربری انجام نشد.');}});
  }

  protected closeDrawer(): void { this.opened.set(false); }
  protected setGuestQuantity(item:GuestCartItem,quantity:number):void { this.guest.setQuantity(item.variantId,quantity); }
  protected removeGuest(item:GuestCartItem):void { this.guest.remove(item.variantId); }
  protected setQuantity(item:CustomerCartItem,quantity:number):void {
    if(this.busy()||quantity<1)return;this.busy.set(true);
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
