import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-access-denied',
  template: `
    <main class="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section class="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-2xl text-amber-700">!</div>
        <h1 class="mt-5 text-xl font-bold text-slate-900">دسترسی مدیریت ندارید</h1>
        <p class="mt-3 text-sm leading-7 text-slate-500">حساب شما وارد شده است، اما برای ورود به پنل مدیریت باید دست‌کم یک نقش مدیریتی داشته باشید. برای دریافت دسترسی با مدیر سیستم تماس بگیرید.</p>
        <button type="button" class="mt-6 h-11 w-full rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white transition hover:bg-indigo-700" (click)="logout()">خروج از حساب</button>
      </section>
    </main>
  `,
})
export class AccessDeniedPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected logout(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
      error: () => void this.router.navigateByUrl('/login'),
    });
  }
}
