import { Component } from '@angular/core';

@Component({
  selector: 'app-storefront-entry',
  template: `
    <main dir="rtl" class="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <section class="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <div class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl text-indigo-700">ف</div>
        <h1 class="mt-6 text-2xl font-bold text-slate-900">به فروشگاه خوش آمدید</h1>
        <p class="mt-3 text-sm leading-8 text-slate-500">ورود شما با موفقیت انجام شد. بخش فروشگاه مشتری در ادامه توسعه همین پروژه به این صفحه متصل می‌شود.</p>
      </section>
    </main>
  `,
})
export class StorefrontEntryPage {}
