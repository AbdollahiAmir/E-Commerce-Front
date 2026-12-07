import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  template: `
    <section class="mb-8 overflow-hidden rounded-3xl bg-gradient-to-l from-indigo-800 via-indigo-700 to-violet-600 p-6 text-white shadow-lg shadow-indigo-900/10 sm:p-9">
      <div class="flex items-center justify-between gap-5">
        <div class="max-w-2xl">
          <p class="text-sm font-semibold text-indigo-200">داشبورد مدیریت</p>
          <h1 class="mt-3 text-2xl leading-relaxed font-bold sm:text-3xl">به پنل مدیریت فروشگاه خوش آمدید</h1>
          <p class="mt-3 text-sm leading-8 text-indigo-100">از این بخش می‌توانید محصولات و سایر بخش‌های فروشگاه را مدیریت کنید.</p>
          <a routerLink="/admin/products" class="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50">
            مشاهده محصولات
            <span aria-hidden="true">←</span>
          </a>
        </div>
        <div class="hidden size-32 shrink-0 items-center justify-center rounded-[2rem] border border-white/15 bg-white/10 text-6xl text-white/90 lg:flex" aria-hidden="true">▦</div>
      </div>
    </section>

    <section aria-labelledby="modules-title">
      <div class="mb-4">
        <h2 id="modules-title" class="text-lg font-bold text-slate-900">بخش‌های فروشگاه</h2>
        <p class="mt-1 text-sm text-slate-500">ماژول‌ها به‌تدریج به پنل اضافه و به API متصل می‌شوند.</p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <a routerLink="/admin/products" class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
          <div class="flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-xl text-indigo-700">▣</div>
          <h3 class="mt-5 font-bold text-slate-900">مدیریت محصولات</h3>
          <p class="mt-2 text-sm leading-7 text-slate-500">مشاهده، جست‌وجو و فیلتر محصولات ثبت‌شده در فروشگاه.</p>
          <span class="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 group-hover:gap-3">ورود به بخش محصولات <span aria-hidden="true">←</span></span>
        </a>

        <article class="rounded-2xl border border-slate-200 bg-white p-5 opacity-80">
          <div class="flex size-11 items-center justify-center rounded-xl bg-sky-50 text-xl text-sky-700">▤</div>
          <h3 class="mt-5 font-bold text-slate-900">دسته‌بندی‌ها</h3>
          <p class="mt-2 text-sm leading-7 text-slate-500">ساختار دسته‌بندی و زیردسته‌های محصولات.</p>
          <span class="mt-5 inline-flex rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">در صف پیاده‌سازی</span>
        </article>

        <article class="rounded-2xl border border-slate-200 bg-white p-5 opacity-80">
          <div class="flex size-11 items-center justify-center rounded-xl bg-violet-50 text-xl text-violet-700">◇</div>
          <h3 class="mt-5 font-bold text-slate-900">برندها</h3>
          <p class="mt-2 text-sm leading-7 text-slate-500">مدیریت برندهای قابل انتخاب برای محصولات.</p>
          <span class="mt-5 inline-flex rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">در صف پیاده‌سازی</span>
        </article>
      </div>
    </section>

    <section class="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <div class="flex items-start gap-3">
        <span class="mt-0.5 text-lg text-amber-700" aria-hidden="true">ⓘ</span>
        <div>
          <h2 class="text-sm font-bold text-amber-900">درباره آمار داشبورد</h2>
          <p class="mt-2 text-sm leading-7 text-amber-800">در نسخه فعلی بک‌اند، endpoint اختصاصی برای خلاصه فروش، سفارش‌ها و فعالیت‌های مدیریتی وجود ندارد. برای جلوگیری از نمایش اعداد ساختگی، این آمار پس از طراحی API مربوطه اضافه خواهد شد.</p>
        </div>
      </div>
    </section>
  `,
})
export class DashboardPage {}
