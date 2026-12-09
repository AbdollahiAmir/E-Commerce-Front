import { Component } from '@angular/core';
import { DownloadFilesCenterComponent } from './download-files-center.component';

@Component({
  selector: 'app-file-manager-page',
  imports: [DownloadFilesCenterComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-5">
      <header>
        <p class="text-sm font-semibold text-slate-600">مدیریت فایل‌های فروشگاه</p>
        <h1 class="mt-2 text-2xl font-bold text-slate-900">فایل منیجر</h1>
        <p class="mt-2 text-sm leading-7 text-slate-500">فایل‌ها و لینک‌های دانلودی متصل به محصولات دانلودی را مدیریت کنید.</p>
      </header>
      <app-download-files-center />
    </section>
  `,
})
export class FileManagerPage {}
