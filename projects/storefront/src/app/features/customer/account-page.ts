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
  `,
  styles: [`
    :host { display:block; }
    .account-page { color:var(--color-text); }
    .account-page__heading { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:.5rem .25rem 1.4rem; border-bottom:1px solid var(--color-border); }
    .account-page__eyebrow,.account-page__section-heading > div > p { margin:0 0 .35rem; color:var(--color-primary); font-size:.7rem; font-weight:700; }
    .account-page__heading h1 { margin:0; color:var(--color-heading); font-size:clamp(1.4rem,2.5vw,1.8rem); font-weight:800; line-height:1.6; }
    .account-page__heading > div > p:last-child { margin:.4rem 0 0; color:var(--color-text-muted); font-size:.82rem; line-height:1.9; }
    .account-page__logout { flex-shrink:0; border:1px solid var(--color-border); padding:.6rem 1rem; color:var(--color-text); font-size:.75rem; font-weight:700; transition:background .2s; }
    .account-page__logout:hover { background:var(--color-surface); }
    .account-page__links { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 1.5rem; margin-top:1.5rem; border-top:1px solid var(--color-border); }
    .account-page__links a { display:flex; align-items:center; gap:1rem; min-width:0; padding:1.15rem .5rem; border-bottom:1px solid var(--color-border); color:var(--color-primary); transition:background .2s; }
    .account-page__links a:hover { background:var(--color-surface); }
    .account-page__links a > span:first-child { display:grid; place-items:center; width:2.5rem; height:2.5rem; flex:0 0 auto; border:1px solid var(--color-border); color:var(--color-primary); font-size:1.25rem; }
    .account-page__links a > span:nth-child(2) { display:grid; gap:.25rem; min-width:0; }
    .account-page__links strong { color:var(--color-heading); font-size:.85rem; }
    .account-page__links small { color:var(--color-text-muted); font-size:.72rem; line-height:1.7; }
    .account-page__arrow { margin-inline-start:auto; color:var(--color-text-muted); }
    .account-page__details { margin-top:2rem; padding:1.25rem .25rem; border-top:1px solid var(--color-border); border-bottom:1px solid var(--color-border); }
    .account-page__section-heading { display:flex; justify-content:space-between; align-items:end; gap:1rem; }
    .account-page__section-heading h2 { margin:0; color:var(--color-heading); font-size:1rem; font-weight:800; }
    .account-page__section-heading a { color:var(--color-primary); font-size:.72rem; font-weight:700; }
    .account-page__details dl { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1rem; margin:1.25rem 0 0; }
    .account-page__details dl > div { min-width:0; }
    .account-page__details dt { color:var(--color-text-muted); font-size:.7rem; }
    .account-page__details dd { margin:.35rem 0 0; color:var(--color-heading); font-size:.82rem; font-weight:700; overflow-wrap:anywhere; }
    @media(max-width:640px) { .account-page__links { grid-template-columns:1fr; } .account-page__details dl { grid-template-columns:1fr 1fr; } }
    @media(max-width:420px) { .account-page__heading { align-items:flex-start; flex-direction:column; } .account-page__section-heading { align-items:flex-start; flex-direction:column; } }
`],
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
