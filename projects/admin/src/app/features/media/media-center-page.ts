import { Component } from '@angular/core';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';

@Component({
  selector: 'app-media-center-page',
  imports: [MediaCenterComponent],
  template: `
    <section class="mx-auto max-w-7xl space-y-5">
      <header>
        <p class="text-sm font-semibold text-slate-600">کتابخانه رسانه فروشگاه</p>
        <h1 class="mt-2 text-2xl font-bold text-slate-900">مدیا منیجر</h1>
        <p class="mt-2 text-sm leading-7 text-slate-500">تصاویر مورد استفاده در محصولات، دسته‌بندی‌ها، برندها و تنظیمات سایت را مدیریت کنید.</p>
      </header>
      <app-media-center [pageMode]="true" />
    </section>
  `,
})
export class MediaCenterPage {}
