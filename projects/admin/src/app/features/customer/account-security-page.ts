import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-account-security-page',
  imports: [ReactiveFormsModule],
  template: `
    <section class="security-page">
      <header class="security-page__heading">
        <div>
          <p class="security-page__eyebrow">حساب کاربری</p>
          <h1>اطلاعات و امنیت حساب</h1>
          <p>اطلاعات شخصی و رمز عبور خود را مدیریت کنید.</p>
        </div>
      </header>

      <section class="security-page__section">
        <div class="security-page__section-heading">
          <h2>اطلاعات شخصی</h2>
          <p>مشخصات حساب خود را به‌روز نگه دارید.</p>
        </div>
        <form class="security-page__form" [formGroup]="profileForm" (ngSubmit)="saveProfile()">
          <div class="security-page__field">
            <label for="fullName">نام و نام خانوادگی</label>
            <input id="fullName" formControlName="fullName" autocomplete="name" />
            @if (profileForm.controls.fullName.touched && profileForm.controls.fullName.invalid) {
              <p class="security-page__field-error">نام باید بین ۲ تا ۱۰۰ کاراکتر باشد.</p>
            }
          </div>
          <div class="security-page__field">
            <label for="phoneNumber">شماره موبایل</label>
            <input id="phoneNumber" [value]="auth.currentUser()?.phoneNumber ?? ''" readonly dir="ltr" />
          </div>
          @if (profileMessage()) {
            <p role="status" class="security-page__message" [class.is-success]="profileSuccess()" [class.is-error]="!profileSuccess()">{{ profileMessage() }}</p>
          }
          <div class="security-page__actions">
            <button type="submit" [disabled]="profileForm.invalid || isSavingProfile()">
              {{ isSavingProfile() ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}
            </button>
          </div>
        </form>
      </section>

      <section class="security-page__section">
        <div class="security-page__section-heading">
          <h2>تغییر رمز عبور</h2>
          <p>برای امنیت بیشتر، از رمز عبور قوی استفاده کنید.</p>
        </div>
        <form class="security-page__form" [formGroup]="passwordForm" (ngSubmit)="changePassword()">
          <div class="security-page__field">
            <label for="currentPassword">رمز عبور فعلی</label>
            <input id="currentPassword" type="password" autocomplete="current-password" formControlName="currentPassword" />
          </div>
          <div class="security-page__field">
            <label for="newPassword">رمز عبور جدید</label>
            <input id="newPassword" type="password" autocomplete="new-password" formControlName="newPassword" />
          </div>
          @if (passwordMessage()) {
            <p role="status" class="security-page__message" [class.is-success]="passwordSuccess()" [class.is-error]="!passwordSuccess()">{{ passwordMessage() }}</p>
          }
          <div class="security-page__actions">
            <button type="submit" [disabled]="passwordForm.invalid || isChangingPassword()">
              {{ isChangingPassword() ? 'در حال تغییر...' : 'تغییر رمز عبور' }}
            </button>
          </div>
        </form>
      </section>

      <section class="security-page__section security-page__section--sessions">
        <div class="security-page__section-heading">
          <h2>نشست‌های فعال</h2>
          <p>با این کار، از حساب خود در تمام دستگاه‌های دیگر خارج می‌شوید.</p>
        </div>
        @if (logoutMessage()) {
          <p role="alert" class="security-page__message is-error">{{ logoutMessage() }}</p>
        }
        <div class="security-page__actions">
          <button type="button" class="security-page__danger-button" [disabled]="isLoggingOutAll()" (click)="logoutAll()">
            {{ isLoggingOutAll() ? 'در حال خروج...' : 'خروج از همه دستگاه‌ها' }}
          </button>
        </div>
      </section>
    </section>
  `,
  styles: [`
    :host { display:block; min-width:0; }
    .security-page { min-width:0; color:var(--color-text); }
    .security-page__heading { box-sizing:border-box; display:grid; grid-template-columns:minmax(0,1fr); gap:1.25rem; margin:0 0 1.5rem; padding:1.25rem 1rem 1.4rem; border-bottom:1px solid var(--color-border); }
    .security-page__eyebrow { margin:0 0 .4rem; color:var(--color-primary); font-size:.7rem; font-weight:700; line-height:1.7; }
    .security-page__heading h1 { margin:0; color:var(--color-heading); font-size:clamp(1.4rem,2.5vw,1.8rem); font-weight:800; line-height:1.5; }
    .security-page__heading > div > p:last-child { margin:.55rem 0 0; color:var(--color-text-muted); font-size:.82rem; line-height:1.9; }
    .security-page__section { min-width:0; margin-top:1.5rem; padding:1.35rem 1.25rem 1.5rem; border:1px solid var(--color-border); background:var(--color-card-background); }
    .security-page__section-heading { padding-bottom:1rem; border-bottom:1px solid var(--color-border); }
    .security-page__section-heading h2 { margin:0; color:var(--color-heading); font-size:1rem; font-weight:800; line-height:1.7; }
    .security-page__section-heading p { margin:.35rem 0 0; color:var(--color-text-muted); font-size:.75rem; line-height:1.8; }
    .security-page__form { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1.1rem 1rem; margin-top:1.25rem; }
    .security-page__field { display:grid; align-content:start; gap:.5rem; min-width:0; }
    .security-page__field label { color:var(--color-heading); font-size:.75rem; font-weight:700; }
    .security-page__field input { box-sizing:border-box; width:100%; min-width:0; height:2.9rem; border:1px solid var(--color-border); border-radius:0; background:var(--color-surface); padding:0 .85rem; color:var(--color-text); font:inherit; font-size:.82rem; outline:none; }
    .security-page__field input[readonly] { color:var(--color-text-muted); cursor:default; }
    .security-page__field input:focus { border-color:var(--color-primary); }
    .security-page__field-error { margin:0; color:var(--color-danger,var(--color-primary)); font-size:.7rem; line-height:1.7; }
    .security-page__message { grid-column:1/-1; margin:0; font-size:.75rem; line-height:1.8; }
    .security-page__message.is-success { color:var(--color-success,var(--color-primary)); }
    .security-page__message.is-error { color:var(--color-danger,var(--color-text)); }
    .security-page__actions { grid-column:1/-1; display:flex; justify-content:flex-start; }
    .security-page__actions button { min-height:2.7rem; border:1px solid var(--color-primary); border-radius:0; background:var(--color-primary); padding:.55rem 1.1rem; color:var(--color-on-primary,#fff); font:inherit; font-size:.75rem; font-weight:700; cursor:pointer; transition:opacity .2s,background .2s; }
    .security-page__actions button:hover:not(:disabled) { opacity:.88; }
    .security-page__actions button:disabled { opacity:.5; cursor:not-allowed; }
    .security-page__actions .security-page__danger-button { border:0; background:transparent; color:var(--color-danger,var(--color-primary)); padding:.5rem .65rem; }
    .security-page__actions .security-page__danger-button:hover:not(:disabled) { background:color-mix(in srgb, var(--color-danger,var(--color-primary)) 8%, transparent); opacity:1; }
    @media(max-width:640px) { .security-page__form { grid-template-columns:minmax(0,1fr); } }
    @media(max-width:520px) {
      .security-page__heading { padding:1rem .75rem 1.1rem; }
      .security-page__section { padding:1.1rem .85rem; }
    }
  `],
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
    fullName: [this.auth.currentUser()?.fullName ?? '', [Validators.required]],
  });

  protected readonly passwordForm = this.formBuilder.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required]],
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
