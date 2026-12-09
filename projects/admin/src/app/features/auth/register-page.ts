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
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink, ThemeToggleComponent],
  template: `
    <main class="relative flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10 sm:px-6">
      <div class="absolute left-4 top-4 z-10"><app-theme-toggle /></div>

      <section class="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl shadow-slate-200/70">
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
              <span class="mt-0.5 block text-xs text-indigo-100">ساخت حساب جدید</span>
            </span>
          </a>
        </header>

        <div class="p-6 sm:p-8">
          <div class="mb-7">
            <p class="text-sm font-semibold text-indigo-600">به جمع ما بپیوندید</p>
            <h1 class="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">ساخت حساب کاربری</h1>
            <p class="mt-2 text-sm leading-7 text-slate-500">برای شروع، اطلاعات حساب خود را وارد کنید.</p>
          </div>

          <form class="space-y-4" [formGroup]="form" (ngSubmit)="submit()">
            <div>
              <label for="fullName" class="mb-2 block text-sm font-semibold text-slate-700">نام و نام خانوادگی</label>
              <input id="fullName" type="text" autocomplete="name" formControlName="fullName" 
                placeholder="نام خود را وارد کنید"
                class="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
              @if (form.controls.fullName.touched && form.controls.fullName.invalid) {
                <p class="mt-1.5 text-xs text-rose-600">نام باید حداقل ۲ و حداکثر ۱۰۰ کاراکتر باشد.</p>
              }
            </div>

            <div>
              <label for="phoneNumber" class="mb-2 block text-sm font-semibold text-slate-700">شماره موبایل</label>
              <input id="phoneNumber" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" formControlName="phoneNumber" 
                placeholder="مثلاً 09123456789"
                class="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-left text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
              @if (form.controls.phoneNumber.touched && form.controls.phoneNumber.invalid) {
                <p class="mt-1.5 text-xs text-rose-600">شماره موبایل الزامی است.</p>
              }
            </div>

            <div>
              <label for="password" class="mb-2 block text-sm font-semibold text-slate-700">رمز عبور</label>
              <input id="password" type="password" autocomplete="new-password" formControlName="password" 
                placeholder="رمز عبور خود را انتخاب کنید"
                class="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <p class="mt-1.5 text-xs text-rose-600">وارد کردن رمز عبور الزامی است.</p>
              }
            </div>

            <div>
              <label for="confirmPassword" class="mb-2 block text-sm font-semibold text-slate-700">تکرار رمز عبور</label>
              <input id="confirmPassword" type="password" autocomplete="new-password" formControlName="confirmPassword" 
                placeholder="رمز عبور را دوباره وارد کنید"
                class="h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
              @if (form.controls.confirmPassword.touched && form.controls.confirmPassword.invalid) {
                <p class="mt-1.5 text-xs text-rose-600">تکرار رمز عبور الزامی است.</p>
              } @else if (form.controls.confirmPassword.touched && form.hasError('passwordMismatch')) {
                <p class="mt-1.5 text-xs text-rose-600">رمز عبور و تکرار آن یکسان نیستند.</p>
              }
            </div>

            @if (errorMessage()) {
              <div role="alert" class="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700">{{ errorMessage() }}</div>
            }

            <button type="submit" [disabled]="form.invalid || isSubmitting()"
              class="flex h-12 w-full items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-bold text-white shadow-md shadow-indigo-600/15 transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-50">
              {{ isSubmitting() ? 'در حال ساخت حساب...' : 'ثبت‌نام' }}
            </button>
          </form>

          <div class="my-6 flex items-center gap-3">
            <span class="h-px flex-1 bg-slate-100"></span>
            <span class="text-xs text-slate-400">یا</span>
            <span class="h-px flex-1 bg-slate-100"></span>
          </div>

          <p class="text-center text-sm text-slate-500">قبلاً حساب ساخته‌اید؟
            <a routerLink="/login" [queryParams]="returnQueryParams" class="font-bold text-indigo-600 transition hover:text-indigo-700">وارد شوید</a>
          </p>
        </div>
      </section>
    </main>
  `,
})
export class RegisterPage {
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
    fullName: ['', [Validators.required]],
    phoneNumber: ['', [Validators.required]],
    password: ['', [Validators.required]],
    confirmPassword: ['', [Validators.required]],
  }, { validators: (group) => group.get('password')?.value === group.get('confirmPassword')?.value ? null : { passwordMismatch: true } });

  private safeReturnUrl(value: string | null): string {
    if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/login') || value.startsWith('/register')) return '/';
    return value;
  }

  protected submit(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');
    const { fullName, phoneNumber, password } = this.form.getRawValue();
    this.auth.register({ fullName, phoneNumber, password }).subscribe({
      next: () => this.auth.loadCurrentUser().subscribe({
        next: (user) => {
          this.isSubmitting.set(false);
          if (user.roles.length === 1 && user.roles[0] === 'Customer') {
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
              next: result => {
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
          } else {
            this.auth.clearSession();
            this.errorMessage.set('ثبت‌نام مشتری در دسترس نیست.');
          }
        },
        error: () => {
          this.auth.clearSession();
          this.isSubmitting.set(false);
          this.errorMessage.set('حساب ساخته شد، اما ورود کامل نشد. دوباره وارد شوید.');
        },
      }),
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        if (error instanceof HttpErrorResponse && error.status === 0) {
          this.errorMessage.set('ارتباط با سرور برقرار نشد. دوباره تلاش کنید.');
        } else if (error instanceof HttpErrorResponse && error.status === 409) {
          this.errorMessage.set('این شماره موبایل قبلاً ثبت شده است.');
        } else if (error instanceof HttpErrorResponse && error.status === 429) {
          this.errorMessage.set('تعداد تلاش‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.');
        } else {
          this.errorMessage.set('ثبت‌نام انجام نشد. اطلاعات را بررسی کنید.');
        }
      },
    });
  }
}
