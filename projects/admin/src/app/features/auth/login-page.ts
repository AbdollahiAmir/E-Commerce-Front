import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { GuestCartService } from '../../core/customer/guest-cart.service';
import { CartBadgeService } from '../../core/customer/cart-badge.service';
import { CartApiService } from '../../core/customer/cart-api.service';
import { SiteSettingsApiService } from '../../core/settings/site-settings-api.service';
import { ThemeToggleComponent } from '../../core/theme/theme-toggle.component';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, ThemeToggleComponent],
  template: `
    <main class="relative flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10 sm:px-6">
      <div class="absolute left-4 top-4 z-10"><app-theme-toggle /></div>

      <section class="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/70">
        <header class="bg-indigo-600 px-6 py-6 text-white sm:px-8">
          <a routerLink="/" class="inline-flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-white">
            <span class="flex h-12 min-w-12 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white/15 px-2">
              @if (logoUrl()) {
                <img [src]="logoUrl()" alt="لوگوی سایت" class="max-h-10 max-w-32 object-contain">
              } @else {
                <span class="text-sm font-extrabold">فروشگاه</span>
              }
            </span>
            <span>
              <span class="block text-lg font-bold">حساب کاربری</span>
              <span class="mt-0.5 block text-xs text-indigo-100">ورود امن به حساب شما</span>
            </span>
          </a>
        </header>

        <div class="p-6 sm:p-8">
          <div class="mb-7">
            <p class="text-sm font-semibold text-indigo-600">خوش آمدید</p>
            <h1 class="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">ورود به حساب</h1>
            <p class="mt-2 text-sm leading-7 text-slate-500">شماره موبایل و رمز عبور خود را وارد کنید.</p>
          </div>

          <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()">
            <div>
              <label for="phoneNumber" class="mb-2 block text-sm font-semibold text-slate-700">شماره موبایل</label>
              <input id="phoneNumber" type="tel" inputmode="tel" autocomplete="username" formControlName="phoneNumber"
                placeholder="مثلاً 09123456789" class="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-left text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" dir="ltr" />
              @if (form.controls.phoneNumber.touched && form.controls.phoneNumber.invalid) {
                <p class="mt-1.5 text-xs text-rose-600">شماره موبایل را وارد کنید.</p>
              }
            </div>

            <div>
              <label for="password" class="mb-2 block text-sm font-semibold text-slate-700">رمز عبور</label>
              <input id="password" type="password" autocomplete="current-password" formControlName="password"
                placeholder="رمز عبور حساب" class="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <p class="mt-1.5 text-xs text-rose-600">رمز عبور الزامی است.</p>
              }
            </div>

            @if (errorMessage()) {
              <div role="alert" class="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700">{{ errorMessage() }}</div>
            }

            <button type="submit" [disabled]="form.invalid || isSubmitting()"
              class="flex h-12 w-full items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-bold text-white shadow-md shadow-indigo-600/15 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
              {{ isSubmitting() ? 'در حال ورود...' : 'ورود' }}
            </button>
          </form>

          <div class="my-6 flex items-center gap-3">
            <span class="h-px flex-1 bg-slate-100"></span>
            <span class="text-xs text-slate-400">یا</span>
            <span class="h-px flex-1 bg-slate-100"></span>
          </div>

          <p class="text-center text-sm text-slate-500">حساب ندارید؟
            <a routerLink="/register" [queryParams]="returnQueryParams" class="font-bold text-indigo-600 transition hover:text-indigo-700">ثبت‌نام کنید</a>
          </p>
        </div>
      </section>
    </main>
  `,
})
export class LoginPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly guestCart = inject(GuestCartService);
  private readonly cartBadge = inject(CartBadgeService);
  private readonly cartApi = inject(CartApiService);
  private readonly siteSettings = inject(SiteSettingsApiService);
  protected readonly publicSite = this.siteSettings.publicSite;
  protected readonly returnQueryParams = this.route.snapshot.queryParamMap.get('returnUrl') ? { returnUrl: this.route.snapshot.queryParamMap.get('returnUrl') } : {};

  protected logoUrl(): string | null {
    const id = this.publicSite()?.logoMediaId;
    return id ? `${this.siteSettings.mediaFileUrl(id)}?thumbnail=true` : null;
  }

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly form = this.formBuilder.nonNullable.group({
    phoneNumber: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  protected submit(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => this.auth.loadCurrentUser().subscribe({
        next: (user) => {
          this.isSubmitting.set(false);
          if (!user.roles.length) {
            this.auth.clearSession();
            this.errorMessage.set('این حساب دسترسی فعالی ندارد.');
            return;
          }
          if (user.roles.every((role) => role === 'Customer')) {
            const destination = this.safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
            const mergeRequest = this.guestCart.merge();
            if (!mergeRequest) {
              this.cartApi.getCart().subscribe({
                next: cart => { this.cartBadge.update(cart); void this.router.navigateByUrl(destination); },
                error: () => void this.router.navigateByUrl(destination),
              });
              return;
            }
            this.isSubmitting.set(true);
            mergeRequest.subscribe({
              next: (result) => {
                this.cartBadge.update(result.cart);
                this.isSubmitting.set(false);
                if (result.skippedVariantIds.length || result.reducedVariantIds.length) {
                  const query = new URLSearchParams({
                    mergeSkipped: String(result.skippedVariantIds.length),
                    mergeReduced: String(result.reducedVariantIds.length),
                  });
                  void this.router.navigateByUrl('/cart?' + query.toString());
                } else {
                  void this.router.navigateByUrl(destination);
                }
              },
              error: () => {
                this.isSubmitting.set(false);
                void this.router.navigateByUrl('/cart?mergePending=true');
              },
            });
            return;
          }
          void this.router.navigateByUrl('/admin');
        },
        error: (error: unknown) => {
          this.auth.clearSession();
          this.showError(error);
        },
      }),
      error: (error: unknown) => this.showError(error),
    });
  }

  private safeReturnUrl(value: string | null): string {
    if (!value || !value.startsWith('/') || value.startsWith('//')
      || value.startsWith('/login') || value.startsWith('/register')) return '/';
    return value;
  }

  private showError(error: unknown): void {
    this.isSubmitting.set(false);
    if (error instanceof HttpErrorResponse) {
      const status = error.status;
      this.errorMessage.set(status === 401
        ? 'شماره موبایل یا رمز عبور صحیح نیست.'
        : status === 403
          ? 'حساب کاربری غیرفعال است یا اجازه ورود ندارد.'
          : status === 429
            ? 'تعداد تلاش‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.'
            : status === 0
              ? 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.'
              : 'ورود انجام نشد. دوباره تلاش کنید.');
      return;
    }
    this.errorMessage.set('ورود انجام نشد. دوباره تلاش کنید.');
  }
}
