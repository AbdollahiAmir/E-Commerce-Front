import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  template: `
    <section class="mb-8 overflow-hidden rounded-3xl bg-gradient-to-l from-indigo-800 via-indigo-700 to-violet-700 p-6 text-white shadow-lg shadow-indigo-900/10 sm:p-9">
      <div class="max-w-3xl">
        <p class="text-sm font-semibold text-indigo-200">پنل مدیریت فروشگاه</p>
        <h1 class="mt-3 text-2xl leading-relaxed font-bold sm:text-3xl">به فضای مدیریت فروشگاه خوش آمدید</h1>
        <p class="mt-3 text-sm leading-8 text-indigo-100">از اینجا به بخش‌های عملیاتی و مدیریتی دسترسی دارید. امکانات بر اساس مجوزهای حساب شما در API کنترل می‌شوند.</p>
        <a routerLink="/admin/products" class="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50">رفتن به محصولات <span aria-hidden="true">←</span></a>
      </div>
    </section>

    <section aria-labelledby="modules-title">
      <div class="mb-4"><h2 id="modules-title" class="text-lg font-bold text-slate-900">ماژول‌های در دسترس در فرانت‌اند</h2><p class="mt-1 text-sm leading-6 text-slate-500">برای ورود به هر بخش، دسترسی حساب شما توسط بک‌اند بررسی می‌شود.</p></div>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <a routerLink="/admin/products" class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div class="flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-xl text-indigo-700">▣</div><h3 class="mt-4 font-bold text-slate-900">محصولات</h3><p class="mt-2 text-sm leading-7 text-slate-500">فهرست، جست‌وجو، ایجاد، ویرایش، نوع‌ها و تصاویر محصول.</p><span class="mt-4 inline-flex text-sm font-semibold text-indigo-600">ورود به بخش ←</span></a>
        <a routerLink="/admin/categories" class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div class="flex size-11 items-center justify-center rounded-xl bg-sky-50 text-xl text-sky-700">▤</div><h3 class="mt-4 font-bold text-slate-900">دسته‌بندی‌ها</h3><p class="mt-2 text-sm leading-7 text-slate-500">مدیریت دسته‌ها، ارتباط والد و فرزند و تصویر دسته‌بندی.</p><span class="mt-4 inline-flex text-sm font-semibold text-indigo-600">ورود به بخش ←</span></a>
        <a routerLink="/admin/brands" class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div class="flex size-11 items-center justify-center rounded-xl bg-violet-50 text-xl text-violet-700">◇</div><h3 class="mt-4 font-bold text-slate-900">برندها</h3><p class="mt-2 text-sm leading-7 text-slate-500">ثبت و مدیریت برندها و لوگوی اختصاصی هر برند.</p><span class="mt-4 inline-flex text-sm font-semibold text-indigo-600">ورود به بخش ←</span></a>
        <a routerLink="/admin/attributes" class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div class="flex size-11 items-center justify-center rounded-xl bg-amber-50 text-xl text-amber-700">⌘</div><h3 class="mt-4 font-bold text-slate-900">ویژگی‌های محصولات</h3><p class="mt-2 text-sm leading-7 text-slate-500">تعریف ویژگی‌هایی مانند رنگ، اندازه و ظرفیت برای انواع محصول.</p><span class="mt-4 inline-flex text-sm font-semibold text-indigo-600">ورود به بخش ←</span></a>
        <a routerLink="/admin/media" class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div class="flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-xl text-emerald-700">▧</div><h3 class="mt-4 font-bold text-slate-900">مدیا سنتر</h3><p class="mt-2 text-sm leading-7 text-slate-500">بارگذاری، جست‌وجو و انتخاب دوباره تصاویر کتابخانه رسانه.</p><span class="mt-4 inline-flex text-sm font-semibold text-indigo-600">ورود به بخش ←</span></a>
        <a routerLink="/admin/users" class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div class="flex size-11 items-center justify-center rounded-xl bg-cyan-50 text-xl text-cyan-700">♙</div><h3 class="mt-4 font-bold text-slate-900">کاربران</h3><p class="mt-2 text-sm leading-7 text-slate-500">مشاهده حساب‌ها، بررسی نقش‌ها و مدیریت وضعیت فعالیت.</p><span class="mt-4 inline-flex text-sm font-semibold text-indigo-600">ورود به بخش ←</span></a>
        <a routerLink="/admin/roles" class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"><div class="flex size-11 items-center justify-center rounded-xl bg-rose-50 text-xl text-rose-700">♧</div><h3 class="mt-4 font-bold text-slate-900">نقش‌ها و مجوزها</h3><p class="mt-2 text-sm leading-7 text-slate-500">ساخت نقش و تعیین مجوزها در محدوده اختیارات حساب.</p><span class="mt-4 inline-flex text-sm font-semibold text-indigo-600">ورود به بخش ←</span></a>
      </div>
    </section>

    <section class="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <h2 class="text-sm font-bold text-amber-900">چرا هنوز آمار فروش نمی‌بینید؟</h2>
      <p class="mt-2 text-sm leading-7 text-amber-800">در بک‌اند فعلی endpoint اختصاصی برای خلاصه فروش، درآمد، سفارش‌های اخیر و فعالیت‌های مدیریتی وجود ندارد. برای جلوگیری از نمایش آمار ساختگی یا ارسال چند درخواست سنگین برای محاسبه آمار، این بخش را پس از طراحی API مناسب تکمیل می‌کنیم.</p>
    </section>
  `,
})
export class DashboardPage {}
