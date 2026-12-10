import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import { DownloadFilesCenterComponent } from './download-files-center.component';
import { FileManagerComponent } from './file-manager.component';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';

@Component({
  selector: 'app-media-center-page',
  imports: [MediaCenterComponent, FileManagerComponent, DownloadFilesCenterComponent, HasPermissionDirective],
  template: `
    <section class="mx-auto max-w-7xl space-y-6 px-4 sm:px-6">
      <header>
        <h1 class="text-2xl font-bold text-slate-900">مدیا سنتر</h1>
        <p class="mt-2 text-sm leading-7 text-slate-500">کتابخانه تصاویر و فایل‌های فروشگاه را مدیریت کنید.</p>
      </header>
      <nav class="flex flex-wrap gap-3 border-b border-slate-200 pb-1" aria-label="بخش‌های مدیا سنتر">
        <button *appHasPermission="['media.manage', 'products.create', 'products.edit', 'brands.manage', 'categories.manage', 'blog.write', 'settings.manage', 'seo.manage']" type="button" (click)="activeTab.set('media')" [class.border-indigo-600]="activeTab() === 'media'" [class.text-indigo-700]="activeTab() === 'media'" class="border-b-2 border-transparent px-4 py-3 text-sm font-semibold text-slate-500">کتابخانه رسانه</button>
        <button *appHasPermission="['files.manage', 'products.create', 'products.edit']" type="button" (click)="activeTab.set('files')" [class.border-indigo-600]="activeTab() === 'files'" [class.text-indigo-700]="activeTab() === 'files'" class="border-b-2 border-transparent px-4 py-3 text-sm font-semibold text-slate-500">فایل‌منیجر</button>
        <button *appHasPermission="'products.edit'" type="button" (click)="activeTab.set('downloads')" [class.border-indigo-600]="activeTab() === 'downloads'" [class.text-indigo-700]="activeTab() === 'downloads'" class="border-b-2 border-transparent px-4 py-3 text-sm font-semibold text-slate-500">اتصال فایل به محصول</button>
      </nav>
      @if (activeTab() === 'media') {
        <app-media-center [pageMode]="true" />
      } @else if (activeTab() === 'files') {
        <app-file-manager />
      } @else {
        <app-download-files-center />
      }
    </section>
  `,
})
export class MediaCenterPage {
  private readonly auth = inject(AuthService);
  protected readonly activeTab = signal<'media' | 'files' | 'downloads'>(
    this.auth.hasPermission(['media.manage', 'products.create', 'products.edit', 'brands.manage', 'categories.manage', 'blog.write', 'settings.manage', 'seo.manage'])
      ? 'media'
      : this.auth.hasPermission(['files.manage', 'products.create', 'products.edit']) ? 'files' : 'downloads',
  );
}
