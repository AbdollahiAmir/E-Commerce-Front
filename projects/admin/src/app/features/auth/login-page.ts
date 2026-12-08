import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeToggleComponent } from '../../core/theme/theme-toggle.component';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, ThemeToggleComponent],
  template: `
    <main class="relative flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div class="absolute left-4 top-4 z-10"><app-theme-toggle /></div>
      <div class="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-200/70 lg:grid-cols-2">
        <section class="hidden flex-col justify-between bg-gradient-to-br from-indigo-700 via-indigo-700 to-violet-800 p-12 text-white lg:flex">
          <div class="flex items-center gap-3">
            <div class="flex size-12 items-center justify-center rounded-2xl bg-white/15 text-2xl font-bold">ف</div>
            <div><p class="text-lg font-bold">فروشگاه شما</p><p class="mt-1 text-sm text-indigo-200">حساب کاربری</p></div>
          </div>
          <div>
            <p class="text-sm font-medium text-indigo-200">خرید آسان‌تر، تجربه بهتر</p>
            <h1 class="mt-4 text-4xl leading-[1.6] font-bold">به حساب خود وارد شوید.</h1>
          </div>
          <p class="text-xs text-indigo-200">فروشگاه شما</p>
        </section>
        <section class="flex items-center justify-center px-6 py-12 sm:px-12 lg:px-14">
          <div class="w-full max-w-md">
            <div class="mb-10 lg:hidden">
              <div class="flex size-12 items-center justify-center rounded-2xl bg-indigo-600 text-2xl font-bold text-white">ف</div>
              <p class="mt-4 text-lg font-bold text-slate-900">فروشگاه شما</p>
            </div>
            <div>
              <p class="text-sm font-semibold text-indigo-600">خوش آمدید</p>
              <h2 class="mt-2 text-3xl font-bold text-slate-900">ورود به حساب</h2>
              <p class="mt-3 text-sm leading-7 text-slate-500">شماره موبایل و رمز عبور خود را وارد کنید.</p>
            </div>
            <form class="mt-8 space-y-5" [formGroup]="form" (ngSubmit)="submit()">
              <div>
                <label for="phoneNumber" class="mb-2 block text-sm font-semibold text-slate-700">شماره موبایل</label>
                <input id="phoneNumber" type="tel" inputmode="tel" autocomplete="username" formControlName="phoneNumber"
                  placeholder="مثلاً 09123456789" class="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-left text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" dir="ltr" />
                @if (form.controls.phoneNumber.touched && form.controls.phoneNumber.invalid) {
                  <p class="mt-2 text-xs text-rose-600">شماره موبایل را وارد کنید.</p>
                }
              </div>
              <div>
                <label for="password" class="mb-2 block text-sm font-semibold text-slate-700">رمز عبور</label>
                <input id="password" type="password" autocomplete="current-password" formControlName="password"
                  placeholder="رمز عبور حساب" class="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
                @if (form.controls.password.touched && form.controls.password.invalid) {
                  <p class="mt-2 text-xs text-rose-600">رمز عبور الزامی است.</p>
                }
              </div>
              @if (errorMessage()) {
                <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700">{{ errorMessage() }}</div>
              }
              <button type="submit" [disabled]="form.invalid || isSubmitting()"
                class="flex h-12 w-full items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
                {{ isSubmitting() ? 'در حال ورود...' : 'ورود' }}
              </button>
            </form>
            <p class="mt-7 text-center text-sm text-slate-500">حساب ندارید؟
              <a routerLink="/register" class="font-bold text-indigo-600 hover:text-indigo-700">ثبت‌نام کنید</a>
            </p>
          </div>
        </section>
      </div>
    </main>
  `,
})
export class LoginPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly form = this.formBuilder.nonNullable.group({
    phoneNumber: ['', [Validators.required, Validators.maxLength(20)]],
    password: ['', [Validators.required, Validators.maxLength(128)]],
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
          void this.router.navigateByUrl(user.roles.every((role) => role === 'Customer') ? '/' : '/admin');
        },
        error: (error: unknown) => {
          this.auth.clearSession();
          this.showError(error);
        },
      }),
      error: (error: unknown) => this.showError(error),
    });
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
