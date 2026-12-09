import { Component, signal } from '@angular/core';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { DownloadFilesCenterComponent } from './download-files-center.component';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
@Component({
  selector: 'app-media-center-page',
  imports: [MediaCenterComponent, DownloadFilesCenterComponent, HasPermissionDirective],
  template: `
    <section class="mx-auto max-w-7xl space-y-5">
      <header>
        <p class="text-sm font-semibold text-slate-600">مدیریت فایل‌های فروشگاه</p>
        <h1 class="mt-2 text-2xl font-bold text-slate-900">مدیا سنتر</h1>
        <p class="mt-2 text-sm leading-7 text-slate-500">تصاویر و فایل‌های قابل دانلود محصولات را از یک محل مدیریت کنید.</p>
      </header>

      <nav class="flex flex-wrap gap-2 border-b border-slate-200 pb-3" aria-label="بخش‌های مدیا سنتر">
        <button type="button" (click)="activeTab.set('images')" [attr.aria-pressed]="activeTab() === 'images'" [class.bg-slate-900]="activeTab() === 'images'" [class.text-white]="activeTab() === 'images'" [class.bg-white]="activeTab() !== 'images'" [class.text-slate-700]="activeTab() !== 'images'" class="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">کتابخانه تصاویر</button>
        <button type="button" (click)="activeTab.set('downloads')" [attr.aria-pressed]="activeTab() === 'downloads'" [class.bg-slate-900]="activeTab() === 'downloads'" [class.text-white]="activeTab() === 'downloads'" [class.bg-white]="activeTab() !== 'downloads'" [class.text-slate-700]="activeTab() !== 'downloads'" class="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">فایل‌های دانلودی محصولات</button>
      </nav>

      @if (activeTab() === 'images') {
        <app-media-center [pageMode]="true" />
      } @else {
        <app-download-files-center *appHasPermission="'products.edit'" />
      }
    </section>
  `,
})
export class MediaCenterPage {
  protected readonly activeTab = signal<'images' | 'downloads'>('images');
}
