import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../../admin/src/app/core/auth/auth.service';

@Component({
  selector: 'app-customer-account-page',
  imports: [RouterLink],
  template: `
    <section class="account-page">
      <header class="account-page__heading">
        <div>
          <p class="account-page__eyebrow">حساب کاربری</p>
          <h1>سلام {{ user()?.fullName || 'مشتری عزیز' }}</h1>
          <p>سفارش‌ها، نشانی‌ها و اطلاعات حساب خود را مدیریت کنید.</p>
        </div>
        <button type="button" (click)="logout()" class="account-page__logout">خروج از حساب</button>
      </header>

      <nav class="account-page__links" aria-label="بخش‌های حساب کاربری">
        <a routerLink="/account/orders"><span aria-hidden="true">▤</span><span><strong>سفارش‌های من</strong><small>مشاهده و پیگیری سفارش‌ها</small></span><span class="account-page__arrow" aria-hidden="true">←</span></a>
        <a routerLink="/account/downloads"><span aria-hidden="true">↓</span><span><strong>دانلودهای من</strong><small>فایل محصولات خریداری‌شده</small></span><span class="account-page__arrow" aria-hidden="true">←</span></a>
        <a routerLink="/account/addresses"><span aria-hidden="true">⌖</span><span><strong>نشانی‌های من</strong><small>مدیریت نشانی‌های تحویل</small></span><span class="account-page__arrow" aria-hidden="true">←</span></a>
        <a routerLink="/account/returns"><span aria-hidden="true">↩</span><span><strong>مرجوعی‌های من</strong><small>پیگیری درخواست‌های مرجوعی</small></span><span class="account-page__arrow" aria-hidden="true">←</span></a>
      </nav>

      <section class="account-page__details">
        <div class="account-page__section-heading"><div><p>اطلاعات شخصی</p><h2>اطلاعات حساب</h2></div><a routerLink="/account/security">ویرایش اطلاعات و امنیت حساب <span aria-hidden="true">←</span></a></div>
        <dl>
          <div><dt>نام و نام خانوادگی</dt><dd>{{ user()?.fullName || '—' }}</dd></div>
          <div><dt>شماره موبایل</dt><dd dir="ltr">{{ user()?.phoneNumber || '—' }}</dd></div>
          <div><dt>عضویت از</dt><dd>{{ user()?.createdAt ? formatDate(user()!.createdAt) : '—' }}</dd></div>
        </dl>
      </section>
    </section>
  ,
})
export class AccountPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly user = computed(() => this.auth.currentUser());
  protected logout(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
      error: () => void this.router.navigateByUrl('/login'),
    });
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date);
  }
}
