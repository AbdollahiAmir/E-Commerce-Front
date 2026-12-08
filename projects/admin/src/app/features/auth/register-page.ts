import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeToggleComponent } from '../../core/theme/theme-toggle.component';

@Component({
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink, ThemeToggleComponent],
  template: `
    <main class="relative flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div class="absolute left-4 top-4 z-10"><app-theme-toggle /></div>
      <section class="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl shadow-slate-200/70 sm:p-10">
        <a routerLink="/" class="inline-flex items-center gap-2 text-sm font-bold text-indigo-600"><span class="flex size-9 items-center justify-center rounded-xl bg-indigo-600 text-white">ف</span> فروشگاه شما</a>
        <div class="mt-8">
          <p class="text-sm font-semibold text-indigo-600">به ما بپیوندید</p>
          <h1 class="mt-2 text-3xl font-bold text-slate-900">ساخت حساب کاربری</h1>
          <p class="mt-3 text-sm text-slate-500">برای ایجاد حساب، اطلاعات زیر را وارد کنید.</p>
        </div>
        <form class="mt-8 space-y-5" [formGroup]="form" (ngSubmit)="submit()">
          <div>
            <label for="fullName" class="mb-2 block text-sm font-semibold text-slate-700">نام و نام خانوادگی</label>
            <input id="fullName" type="text" autocomplete="name" formControlName="fullName" maxlength="100"
              class="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
            @if (form.controls.fullName.touched && form.controls.fullName.invalid) {
              <p class="mt-2 text-xs text-rose-600">نام باید حداقل ۲ و حداکثر ۱۰۰ کاراکتر باشد.</p>
            }
          </div>
          <div>
            <label for="phoneNumber" class="mb-2 block text-sm font-semibold text-slate-700">شماره موبایل</label>
            <input id="phoneNumber" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" formControlName="phoneNumber" maxlength="20"
              class="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-left text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
            @if (form.controls.phoneNumber.touched && form.controls.phoneNumber.invalid) {
              <p class="mt-2 text-xs text-rose-600">شماره موبایل الزامی است.</p>
            }
          </div>
          <div>
            <label for="password" class="mb-2 block text-sm font-semibold text-slate-700">رمز عبور</label>
            <input id="password" type="password" autocomplete="new-password" formControlName="password" maxlength="128"
              class="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <p class="mt-2 text-xs text-rose-600">رمز عبور الزامی است.</p>
            }
          </div>
          @if (errorMessage()) {
            <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{{ errorMessage() }}</div>
          }
          <button type="submit" [disabled]="form.invalid || isSubmitting()"
            class="flex h-12 w-full items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
            {{ isSubmitting() ? 'در حال ساخت حساب...' : 'ثبت‌نام' }}
          </button>
        </form>
        <p class="mt-7 text-center text-sm text-slate-500">قبلاً حساب ساخته‌اید؟
          <a routerLink="/login" class="font-bold text-indigo-600 hover:text-indigo-700">وارد شوید</a>
        </p>
      </section>
    </main>
  `,
})
export class RegisterPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly form = this.formBuilder.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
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
    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => this.auth.loadCurrentUser().subscribe({
        next: (user) => {
          this.isSubmitting.set(false);
          if (user.roles.length === 1 && user.roles[0] === 'Customer') {
            void this.router.navigateByUrl('/');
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
