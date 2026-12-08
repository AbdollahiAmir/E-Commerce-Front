import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-account-security-page',
  imports: [ReactiveFormsModule],
  template: `
    <section class="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 class="text-2xl font-bold text-slate-900">اطلاعات و امنیت حساب</h1>
        <p class="mt-2 text-sm text-slate-500">اطلاعات شخصی و رمز عبور خود را مدیریت کنید.</p>
      </header>

      <section class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <h2 class="text-lg font-bold text-slate-900">اطلاعات شخصی</h2>
        <form class="mt-5 space-y-4" [formGroup]="profileForm" (ngSubmit)="saveProfile()">
          <div>
            <label for="fullName" class="mb-2 block text-sm font-semibold text-slate-700">نام و نام خانوادگی</label>
            <input id="fullName" formControlName="fullName" maxlength="100"
              class="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
            @if (profileForm.controls.fullName.touched && profileForm.controls.fullName.invalid) {
              <p class="mt-2 text-xs text-rose-600">نام باید بین ۲ تا ۱۰۰ کاراکتر باشد.</p>
            }
          </div>
          <div>
            <label class="mb-2 block text-sm font-semibold text-slate-700">شماره موبایل</label>
            <input [value]="auth.currentUser()?.phoneNumber ?? ''" readonly dir="ltr"
              class="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-left text-sm text-slate-500" />
          </div>
          @if (profileMessage()) {
            <p role="status" class="text-sm" [class.text-emerald-600]="profileSuccess()" [class.text-rose-600]="!profileSuccess()">{{ profileMessage() }}</p>
          }
          <button type="submit" [disabled]="profileForm.invalid || isSavingProfile()"
            class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50">
            {{ isSavingProfile() ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}
          </button>
        </form>
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <h2 class="text-lg font-bold text-slate-900">تغییر رمز عبور</h2>
        <form class="mt-5 space-y-4" [formGroup]="passwordForm" (ngSubmit)="changePassword()">
          <div>
            <label for="currentPassword" class="mb-2 block text-sm font-semibold text-slate-700">رمز عبور فعلی</label>
            <input id="currentPassword" type="password" autocomplete="current-password" formControlName="currentPassword"
              class="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
          </div>
          <div>
            <label for="newPassword" class="mb-2 block text-sm font-semibold text-slate-700">رمز عبور جدید</label>
            <input id="newPassword" type="password" autocomplete="new-password" formControlName="newPassword" maxlength="128"
              class="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
          </div>
          @if (passwordMessage()) {
            <p role="status" class="text-sm" [class.text-emerald-600]="passwordSuccess()" [class.text-rose-600]="!passwordSuccess()">{{ passwordMessage() }}</p>
          }
          <button type="submit" [disabled]="passwordForm.invalid || isChangingPassword()"
            class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50">
            {{ isChangingPassword() ? 'در حال تغییر...' : 'تغییر رمز عبور' }}
          </button>
        </form>
      </section>

      <section class="rounded-2xl border border-rose-200 bg-white p-5 sm:p-7">
        <h2 class="text-lg font-bold text-slate-900">خروج از همه دستگاه‌ها</h2>
        <p class="mt-2 text-sm leading-6 text-slate-500">تمام نشست‌های فعال حساب شما بسته می‌شوند.</p>
        @if (logoutMessage()) {
          <p role="alert" class="mt-3 text-sm text-rose-600">{{ logoutMessage() }}</p>
        }
        <button type="button" [disabled]="isLoggingOutAll()" (click)="logoutAll()"
          class="mt-4 h-11 rounded-xl border border-rose-200 px-5 text-sm font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50">
          {{ isLoggingOutAll() ? 'در حال خروج...' : 'خروج از همه دستگاه‌ها' }}
        </button>
      </section>
    </section>
  `,
})
export class AccountSecurityPage {
  protected readonly auth = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);

  protected readonly isSavingProfile = signal(false);
  protected readonly isChangingPassword = signal(false);
  protected readonly isLoggingOutAll = signal(false);
  protected readonly profileMessage = signal('');
  protected readonly profileSuccess = signal(false);
  protected readonly passwordMessage = signal('');
  protected readonly passwordSuccess = signal(false);
  protected readonly logoutMessage = signal('');

  protected readonly profileForm = this.formBuilder.nonNullable.group({
    fullName: [this.auth.currentUser()?.fullName ?? '', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
  });

  protected readonly passwordForm = this.formBuilder.nonNullable.group({
    currentPassword: ['', [Validators.required, Validators.maxLength(128)]],
    newPassword: ['', [Validators.required, Validators.maxLength(128)]],
  });

  protected saveProfile(): void {
    if (this.profileForm.invalid || this.isSavingProfile()) {
      this.profileForm.markAllAsTouched();
      return;
    }
    this.isSavingProfile.set(true);
    this.profileMessage.set('');
    this.auth.updateProfile(this.profileForm.getRawValue()).subscribe({
      next: (user) => {
        this.profileForm.patchValue({ fullName: user.fullName });
        this.profileSuccess.set(true);
        this.profileMessage.set('اطلاعات حساب ذخیره شد.');
        this.isSavingProfile.set(false);
      },
      error: () => {
        this.profileSuccess.set(false);
        this.profileMessage.set('ذخیره اطلاعات انجام نشد. دوباره تلاش کنید.');
        this.isSavingProfile.set(false);
      },
    });
  }

  protected changePassword(): void {
    if (this.passwordForm.invalid || this.isChangingPassword()) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.isChangingPassword.set(true);
    this.passwordMessage.set('');
    this.auth.changePassword(this.passwordForm.getRawValue()).subscribe({
      next: () => {
        this.passwordForm.reset();
        this.passwordSuccess.set(true);
        this.passwordMessage.set('رمز عبور با موفقیت تغییر کرد.');
        this.isChangingPassword.set(false);
      },
      error: (error: unknown) => {
        this.passwordSuccess.set(false);
        this.passwordMessage.set(error instanceof HttpErrorResponse && error.status === 400
          ? 'رمز عبور فعلی صحیح نیست یا رمز جدید پذیرفته نشد.'
          : 'تغییر رمز عبور انجام نشد. دوباره تلاش کنید.');
        this.isChangingPassword.set(false);
      },
    });
  }

  protected logoutAll(): void {
    if (this.isLoggingOutAll()) return;
    this.isLoggingOutAll.set(true);
    this.logoutMessage.set('');
    this.auth.logoutAll().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
      error: () => {
        this.isLoggingOutAll.set(false);
        this.logoutMessage.set('خروج از همه دستگاه‌ها انجام نشد. دوباره تلاش کنید.');
      },
    });
  }
}
