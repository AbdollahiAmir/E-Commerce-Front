import { Component, signal } from '@angular/core';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import { DownloadFilesCenterComponent } from './download-files-center.component';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';

@Component({
  selector: 'app-media-center-page',
  imports: [MediaCenterComponent, DownloadFilesCenterComponent, HasPermissionDirective],
  template: `
    <section class="mx-auto max-w-7xl space-y-5">
      <header>
        <p class="text-sm font-semibold text-slate-600">کتابخانه رسانه فروشگاه</p>
        <h1 class="mt-2 text-2xl font-bold text-slate-900">مدیا سنتر</h1>
        <p class="mt-2 text-sm leading-7 text-slate-500">تصاویر، رسانه‌ها و فایل‌های محصولات دانلودی را از یک محل مدیریت کنید.</p>
      </header>
      <nav class="flex flex-wrap gap-2 border-b border-slate-200" aria-label="بخش‌های مدیا سنتر">
        <button type="button" (click)="activeTab.set('media')" [class.border-indigo-600]="activeTab() === 'media'" [class.text-indigo-700]="activeTab() === 'media'" class="border-b-2 border-transparent px-4 py-3 text-sm font-semibold text-slate-500">کتابخانه رسانه</button>
        <button *appHasPermission="'products.edit'" type="button" (click)="activeTab.set('downloads')" [class.border-indigo-600]="activeTab() === 'downloads'" [class.text-indigo-700]="activeTab() === 'downloads'" class="border-b-2 border-transparent px-4 py-3 text-sm font-semibold text-slate-500">فایل‌های دانلودی محصولات</button>
      </nav>
      @if (activeTab() === 'media') {
        <app-media-center [pageMode]="true" />
      } @else {
        <app-download-files-center />
      }
    </section>
  `,
})
export class MediaCenterPage {
  protected readonly activeTab = signal<'media' | 'downloads'>('media');
}
