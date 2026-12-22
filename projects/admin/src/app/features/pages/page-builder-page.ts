import { HttpErrorResponse } from '@angular/common/http';
import { moveItemInArray } from '@angular/cdk/drag-drop';
import { OverlayModule } from '@angular/cdk/overlay';
import { DestroyRef, Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, Subject } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PagesApiService } from '../../core/pages/pages-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { PageBlock, PageConfig, PageDetails, PageDocument, PageListItem, PageStatus, SavePageRequest, PageBlockStyle, PageSettings } from '../../core/pages/pages.models';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { PageBuilderRichTextEditorComponent } from './page-builder-rich-text-editor.component';
import { PAGE_BLOCK_REGISTRY, BlockFieldSchema } from './page-blocks.registry';
import { PageBuilderHistory } from './page-builder-history';
import { StoreApiService } from '../../core/store/store-api.service';
import { StoreCategory, StoreProductListItem } from '../../core/store/store.models';
import { PublicPageBlockComponent } from '../../../../../storefront/src/app/features/storefront/public-page.component';

@Component({
  selector: 'app-page-builder-page',
  imports: [FormsModule, RouterLink, MediaCenterComponent, PageBuilderRichTextEditorComponent, PublicPageBlockComponent, OverlayModule],
  template: `
    @if (!editing()) {
      <section class="space-y-6" dir="rtl">
        <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p class="text-sm font-semibold text-indigo-600">مدیریت محتوا</p><h1 class="mt-2 text-2xl font-bold text-slate-900">صفحه‌ساز</h1><p class="mt-2 text-sm text-slate-500">تمام صفحات فروشگاه، از صفحات اصلی تا صفحات سفارشی را مدیریت کنید.</p></div>
          <div class="flex flex-wrap gap-2">@if (canManage()) { <button type="button" (click)="startCreate()" class="h-11 rounded-lg bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700">ایجاد صفحه جدید</button> }<a routerLink="/admin/pages/content" class="inline-flex h-11 items-center rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700">ویرایش صفحات ثابت</a></div>
        </header>
        @if (error()) { <p role="alert" class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{{ error() }}</p> }
        <section class="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
          <input [ngModel]="search()" (ngModelChange)="search.set($event)" (keydown.enter)="loadPages()" placeholder="جست‌وجوی عنوان یا نشانی صفحه" class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm">
          <select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)" class="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="">همه وضعیت‌ها</option><option value="draft">پیش‌نویس</option><option value="published">منتشرشده</option></select>
          <button type="button" (click)="loadPages()" [disabled]="loading()" class="h-10 rounded-lg border border-slate-200 px-5 text-sm font-semibold disabled:opacity-50">جست‌وجو</button>
        </section>
        <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 class="font-bold text-slate-800">فهرست صفحات</h2><span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} صفحه</span></div>
          @if (loading()) { <div class="p-8 text-sm text-slate-500">در حال دریافت صفحات...</div> }
          @else if (pages().length) {
            <div class="hidden overflow-x-auto md:block"><table class="w-full min-w-[720px] text-right"><thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-5 py-3">عنوان</th><th class="px-4 py-3">نشانی</th><th class="px-4 py-3">وضعیت</th><th class="px-5 py-3">عملیات</th></tr></thead><tbody class="divide-y divide-slate-100">
              @for (page of pages(); track page.id) { <tr><td class="px-5 py-4 text-sm font-semibold text-slate-800">{{ page.title }} @if (page.kind === 'locked') { <span class="mr-2 rounded bg-indigo-50 px-2 py-1 text-[10px] text-indigo-700">صفحه سیستمی · فقط سئو</span> } @else { <span class="mr-2 rounded bg-emerald-50 px-2 py-1 text-[10px] text-emerald-700">صفحه قابل طراحی</span> }</td><td class="px-4 py-4 text-xs text-slate-500" dir="ltr">/{{ page.slug }}</td><td class="px-4 py-4"><span [class]="page.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="rounded-md px-2.5 py-1 text-xs font-semibold">{{ page.kind === 'locked' ? 'سیستمی' : (page.status === 'published' ? 'منتشرشده' : 'پیش‌نویس') }}</span></td><td class="px-5 py-4"><div class="flex flex-wrap gap-2">@if (canManage()) { <button type="button" (click)="editPage(page)" [disabled]="busy() || (!page.capabilities.canEditContent && !page.capabilities.canEditSeo)" class="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold">ویرایش</button> }@if (canManage() && page.kind !== 'locked') { @if (page.status === 'published') { <button type="button" (click)="changeStatus(page.id, false)" [disabled]="busy()" class="rounded-md border border-amber-200 px-3 py-2 text-xs text-amber-700">لغو انتشار</button> } @else { <button type="button" (click)="changeStatus(page.id, true)" [disabled]="busy()" class="rounded-md border border-emerald-200 px-3 py-2 text-xs text-emerald-700">انتشار</button> } } @if (canManage() && page.capabilities.canDelete) { @if (pendingDeleteId() === page.id) { <button type="button" (click)="confirmDeletePage(page.id)" [disabled]="busy()" class="rounded-md bg-rose-600 px-3 py-2 text-xs font-semibold text-white">تأیید حذف</button><button type="button" (click)="cancelDeletePage()" [disabled]="busy()" class="rounded-md border border-slate-200 px-3 py-2 text-xs">انصراف</button> } @else { <button type="button" (click)="requestDeletePage(page.id)" [disabled]="busy()" class="rounded-md border border-rose-200 px-3 py-2 text-xs text-rose-700">حذف</button> } } </div></td></tr> }
            </tbody></table></div>
            <div class="grid gap-3 p-3 md:hidden">@for (page of pages(); track page.id) { <article class="rounded-lg border border-slate-200 p-4"><div class="flex items-start justify-between gap-3"><div><h3 class="font-semibold text-slate-800">{{ page.title }}</h3>@if (page.kind === 'locked') { <span class="mt-1 inline-flex rounded bg-indigo-50 px-2 py-1 text-[10px] text-indigo-700">صفحه سیستمی · فقط سئو</span> } @else { <span class="mt-1 inline-flex rounded bg-emerald-50 px-2 py-1 text-[10px] text-emerald-700">صفحه قابل طراحی</span> }</div><span [class]="page.status === 'published' ? 'text-emerald-700' : 'text-slate-500'" class="shrink-0 text-xs">{{ page.kind === 'locked' ? 'سیستمی' : (page.status === 'published' ? 'منتشرشده' : 'پیش‌نویس') }}</span></div><p class="mt-2 text-xs text-slate-500" dir="ltr">/{{ page.slug }}</p><div class="mt-3 flex flex-wrap gap-2">@if (canManage()) { <button type="button" (click)="editPage(page)" [disabled]="!page.capabilities.canEditContent && !page.capabilities.canEditSeo" class="rounded-md border border-slate-200 px-3 py-2 text-xs">ویرایش</button> }@if (canManage() && page.kind !== 'locked') { <button type="button" (click)="changeStatus(page.id, page.status !== 'published')" class="rounded-md border border-slate-200 px-3 py-2 text-xs">{{ page.status === 'published' ? 'لغو انتشار' : 'انتشار' }}</button> } @if (canManage() && page.capabilities.canDelete) { @if (pendingDeleteId() === page.id) { <button type="button" (click)="confirmDeletePage(page.id)" [disabled]="busy()" class="rounded-md bg-rose-600 px-3 py-2 text-xs font-semibold text-white">تأیید حذف</button><button type="button" (click)="cancelDeletePage()" [disabled]="busy()" class="rounded-md border border-slate-200 px-3 py-2 text-xs">انصراف</button> } @else { <button type="button" (click)="requestDeletePage(page.id)" [disabled]="busy()" class="rounded-md border border-rose-200 px-3 py-2 text-xs text-rose-700">حذف</button> } }</div></article> }</div>
            <footer class="flex items-center justify-between border-t border-slate-100 px-5 py-3"><span class="text-xs text-slate-500">صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage() <= 1 || loading()" class="rounded-md border border-slate-200 px-3 py-2 text-xs disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage() >= totalPages() || loading()" class="rounded-md border border-slate-200 px-3 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button></div></footer>
          } @else { <div class="p-10 text-center"><p class="font-semibold text-slate-700">هنوز صفحه‌ای ساخته نشده است.</p><p class="mt-2 text-sm text-slate-500">با ایجاد صفحه جدید می‌توانید محتوای دلخواه را با بلوک‌ها بچینید.</p></div> }
        </section>
      </section>
    } @else {
      <section class="page-builder-shell fixed inset-0 z-[100] flex h-[100dvh] flex-col overflow-hidden bg-slate-100" dir="rtl">
        <header class="page-builder-topbar relative z-30 shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-3 sm:px-5">
          <div class="flex min-w-0 items-center gap-3">
            <button type="button" (click)="closeEditor()" class="flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600" aria-label="بازگشت">→</button>
            <div class="min-w-0"><p class="text-[11px] font-semibold text-indigo-600">{{ isLocked() ? 'ویرایش محتوای صفحه ثابت' : 'صفحه‌ساز' }}</p><h1 class="truncate text-sm font-bold text-slate-900">{{ title() || 'صفحه بدون عنوان' }}</h1></div>
            <span class="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[10px] text-slate-500 sm:inline-flex">{{ dirty() ? 'ذخیره‌نشده' : 'ذخیره شده' }}</span>
          </div>
          <div class="flex flex-wrap items-center justify-end gap-2">
            <div class="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button type="button" (click)="undo()" [disabled]="!canUndo() || busy()" title="واگرد" aria-label="واگرد" class="flex size-9 items-center justify-center rounded-lg text-xl text-slate-600 transition hover:bg-white hover:text-indigo-700 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-30">↶</button>
              <button type="button" (click)="redo()" [disabled]="!canRedo() || busy()" title="از نو" aria-label="از نو" class="flex size-9 items-center justify-center rounded-lg text-xl text-slate-600 transition hover:bg-white hover:text-indigo-700 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-30">↷</button>
            </div>
            <div class="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button type="button" (click)="exitPreview()" [class]="!previewMode() ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-indigo-100' : 'text-slate-600 hover:bg-white/80'" class="h-9 rounded-lg px-3 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">ویرایش</button>
              <button type="button" (click)="enterPreview()" [class]="previewMode() ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-indigo-100' : 'text-slate-600 hover:bg-white/80'" class="h-9 rounded-lg px-3 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">پیش‌نمایش</button>
            </div>
            @if (previewMode()) {
              <div class="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                <button type="button" (click)="previewDevice.set('desktop')" [attr.aria-pressed]="previewDevice() === 'desktop'" [class]="previewDevice() === 'desktop' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'" class="flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"><span aria-hidden="true" class="text-sm">▣</span><span>دسکتاپ</span></button>
                <button type="button" (click)="previewDevice.set('tablet')" [attr.aria-pressed]="previewDevice() === 'tablet'" [class]="previewDevice() === 'tablet' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'" class="flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"><span aria-hidden="true" class="text-sm">▤</span><span>تبلت</span></button>
                <button type="button" (click)="previewDevice.set('mobile')" [attr.aria-pressed]="previewDevice() === 'mobile'" [class]="previewDevice() === 'mobile' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'" class="flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"><span aria-hidden="true" class="text-sm">▯</span><span>موبایل</span></button>
              </div>
            }
            @if (pageId() && !isLocked() && currentDetails()?.status === 'published' && canManage()) { <button type="button" (click)="changeStatus(pageId()!, false)" [disabled]="busy()" class="h-9 rounded-lg border border-amber-200 px-3 text-xs font-semibold text-amber-700">لغو انتشار</button> }
            <button type="button" (click)="savePage()" [disabled]="busy() || !canManage() || (!canEditContent() && !canEditSeo())" title="ذخیره (Ctrl+S)" aria-keyshortcuts="Control+S Meta+S" class="h-9 rounded-lg bg-indigo-600 px-4 text-xs font-bold text-white disabled:opacity-40">{{ busy() ? 'در حال ذخیره...' : (isLocked() ? 'ذخیره سئو' : 'ذخیره') }} <span class="mr-1 hidden text-[10px] font-medium opacity-70 xl:inline">⌘/Ctrl S</span></button>
            @if (pageId() && !isLocked() && currentDetails()?.status !== 'published' && canManage()) { <button type="button" (click)="publishCurrent()" [disabled]="busy() || dirty()" class="h-9 rounded-lg border border-emerald-200 px-3 text-xs font-semibold text-emerald-700 disabled:opacity-40">انتشار</button> }
          </div>
        </header>
        @if (error()) { <p role="alert" class="mx-3 mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 sm:mx-5">{{ error() }}</p> }
        @if (notice()) { <p role="status" class="mx-3 mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 sm:mx-5">{{ notice() }}</p> }
        @if (isLocked()) { <section class="mx-3 mt-3 rounded-xl border border-indigo-100 bg-white p-4 sm:mx-5"><div class="mb-4"><h2 class="text-sm font-bold text-slate-800">تنظیمات سئوی صفحه سیستمی</h2><p class="mt-1 text-xs leading-6 text-slate-500">محتوای این صفحه در بخش اختصاصی فروشگاه پیاده‌سازی شده و از صفحه‌ساز قابل تغییر نیست. فقط اطلاعات سئو قابل ویرایش است.</p></div><div class="grid gap-3 sm:grid-cols-2"><label class="text-xs font-semibold text-slate-600">عنوان سئو<input [ngModel]="seoTitle()" (ngModelChange)="seoTitle.set($event); markDirty()" maxlength="200" class="mt-2 h-10 w-full rounded-md border border-slate-200 px-3 text-sm font-normal"></label><label class="text-xs font-semibold text-slate-600">توضیحات سئو<input [ngModel]="seoDescription()" (ngModelChange)="seoDescription.set($event); markDirty()" maxlength="320" class="mt-2 h-10 w-full rounded-md border border-slate-200 px-3 text-sm font-normal"></label><div class="sm:col-span-2"><app-media-center label="تصویر شبکه‌های اجتماعی (اختیاری)" [selectedIds]="ogImageId() ? [ogImageId()!] : []" (selectedIdsChange)="ogImageId.set($event[0] ?? null); markDirty()" /></div></div></section> }
        @if (!isLocked()) { <details class="mx-3 mt-3 rounded-lg border border-slate-200 bg-white sm:mx-5">
          <summary class="cursor-pointer px-4 py-3 text-xs font-bold text-slate-700">تنظیمات صفحه و سئو</summary>
          <div class="grid gap-3 border-t border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <label class="text-xs font-semibold text-slate-600">عرض محتوای صفحه
              <select [ngModel]="pageSettings().contentWidth ?? 'normal'" (ngModelChange)="updatePageSetting('contentWidth',$event)" class="mt-2 h-9 w-full rounded-md border border-slate-200 px-3 text-sm font-normal">
                @for (option of styleOptions('contentWidth'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }
              </select>
            </label>
            <label class="text-xs font-semibold text-slate-600">پس‌زمینه صفحه
              <select [ngModel]="pageSettings().background ?? 'none'" (ngModelChange)="updatePageSetting('background',$event)" class="mt-2 h-9 w-full rounded-md border border-slate-200 px-3 text-sm font-normal">
                @for (option of styleOptions('palette'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }
              </select>
            </label>
            <label class="text-xs font-semibold text-slate-600">عنوان صفحه<input [ngModel]="title()" (ngModelChange)="title.set($event); markDirty()" maxlength="150" class="mt-2 h-9 w-full rounded-md border border-slate-200 px-3 text-sm font-normal"></label>
            @if (canEditSlug()) { <label class="text-xs font-semibold text-slate-600">نشانی (Slug)<input [ngModel]="slug()" (ngModelChange)="slug.set($event); markDirty()" maxlength="100" dir="ltr" placeholder="about-us" class="mt-2 h-9 w-full rounded-md border border-slate-200 px-3 text-sm font-normal"></label> }
            <label class="text-xs font-semibold text-slate-600">عنوان سئو<input [ngModel]="seoTitle()" (ngModelChange)="seoTitle.set($event); markDirty()" maxlength="200" class="mt-2 h-9 w-full rounded-md border border-slate-200 px-3 text-sm font-normal"></label>
            <label class="text-xs font-semibold text-slate-600">توضیحات سئو<input [ngModel]="seoDescription()" (ngModelChange)="seoDescription.set($event); markDirty()" maxlength="320" class="mt-2 h-9 w-full rounded-md border border-slate-200 px-3 text-sm font-normal"></label>
            <label class="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" [ngModel]="showInHeader()" (ngModelChange)="showInHeader.set($event); markDirty()" class="size-4 accent-indigo-600"> نمایش در سربرگ</label>
            <label class="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" [ngModel]="showInFooter()" (ngModelChange)="showInFooter.set($event); markDirty()" class="size-4 accent-indigo-600"> نمایش در فوتر</label>
            <label class="text-xs font-semibold text-slate-600">ترتیب منو<input type="number" min="0" [ngModel]="menuOrder()" (ngModelChange)="setMenuOrder($event)" class="mt-2 h-9 w-full rounded-md border border-slate-200 px-3 text-sm font-normal"></label>
            <div class="sm:col-span-2 lg:col-span-4"><app-media-center label="تصویر شبکه‌های اجتماعی (اختیاری)" [selectedIds]="ogImageId() ? [ogImageId()!] : []" (selectedIdsChange)="ogImageId.set($event[0] ?? null); markDirty()" /></div>
          </div>
        </details> }
        @if (config() && !isLocked()) { <p class="px-4 pt-2 text-[10px] text-slate-400">محدودیت سرور: حداکثر {{ config()!.maxBlocks }} بلوک، {{ (config()!.maxContentBytes / 1024).toFixed(0) }} کیلوبایت محتوا.</p> }
        @if (!isLocked()) { <div class="page-builder-workspace grid min-h-0 flex-1 grid-cols-1 overflow-y-auto border-y border-slate-200 bg-slate-100 lg:grid-cols-[230px_minmax(0,1fr)_310px]" [class.page-builder-workspace--preview]="previewMode()" [class.page-builder-workspace--locked]="isLocked()">
          @if (!previewMode() && canAddBlocks()) {
          <aside class="page-builder-panel order-2 border-b border-slate-200 bg-white lg:order-1 lg:border-b-0 lg:border-l">
            <div class="border-b border-slate-100 px-4 py-4"><h2 class="text-sm font-bold text-slate-800">المان‌ها</h2><p class="mt-1 text-[11px] text-slate-400">برای افزودن، انتخاب کنید.</p></div>
            <div class="page-builder-palette grid grid-cols-2 gap-2 p-3 lg:grid-cols-1">
              @for (category of ['content','media','conversion']; track category) {
                <div class="col-span-2 pt-2 first:pt-0 lg:col-span-1"><p class="mb-2 text-[10px] font-bold text-slate-400">{{ categoryLabel(category) }}</p><div class="grid grid-cols-2 gap-2 lg:grid-cols-1">
                  @for (type of blockTypesIn(category); track type) {
                    <button type="button" (click)="addBlock(type)" class="page-builder-palette__item flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-right text-xs font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50 hover:shadow-sm">
                      <span class="flex size-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-indigo-600">{{ blockIcon(type) }}</span><span>{{ blockLabel(type) }}</span>
                    </button>
                  }
                </div></div>
              }
            </div>
          </aside>
          }
          <main class="order-1 min-w-0 p-3 sm:p-5 lg:order-2">
            <div class="mb-3 flex items-center justify-between gap-2"><div><p class="text-xs font-bold text-slate-700">بوم طراحی</p><p class="mt-1 text-[10px] text-slate-400">{{ blockCount() }} المان در صفحه</p></div><span class="rounded-full bg-white px-3 py-1 text-[10px] text-slate-500">{{ previewMode() ? 'حالت مشاهده' : 'حالت ویرایش' }}</span></div>
            <div class="page-builder-canvas mx-auto min-h-[590px] overflow-hidden rounded-xl border border-slate-200 shadow-sm" [style.max-width]="pageWidthStyle()" [style.background-color]="paletteCss(pageSettings().background ?? 'none')" [class.page-builder-canvas--preview]="previewMode()">
              <div class="border-b border-slate-100 px-5 py-3"><h1 class="text-xl font-extrabold text-slate-900">{{ title() || 'عنوان صفحه' }}</h1></div>
              @if (previewMode()) {
                @if (previewLoading()) {
                  <div class="flex min-h-[420px] items-center justify-center p-8 text-sm text-slate-500">در حال آماده‌سازی پیش‌نمایش با پردازش سرور...</div>
                } @else if (previewContent(); as serverPreview) {
                  <div class="space-y-6 p-4 sm:p-6">@for (block of serverPreview.blocks; track block.id) { <app-public-page-block [block]="block" [preview]="true" /> }</div>
                } @else {
                  <div class="p-8 text-center text-sm text-slate-500">پیش‌نمایش سرور در دسترس نیست.</div>
                }
              } @else {
                <div class="page-builder-canvas__dropzone min-h-[530px] space-y-3 p-3 sm:p-5" (dragover)="canMoveBlocks() && allowBlockDrop($event)" (dragleave)="canMoveBlocks() && clearBlockDrop($event)" (drop)="canMoveBlocks() && dropBlockToRoot($event)">
                  @for (block of blocks(); track block.id; let i = $index) {
                    <article (dragover)="!isLocked() && allowBlockDrop($event)" (dragleave)="!isLocked() && clearBlockDrop($event)" (drop)="canMoveBlocks() && dropBlockBefore($event,i)" (click)="selectBlock(block.id)" [class.page-builder-block--selected]="selectedBlockId() === block.id" class="page-builder-block group relative cursor-pointer rounded-lg border-2 border-transparent bg-white transition-[border-color,box-shadow] duration-150 hover:border-indigo-200">
                      @if (canMoveBlocks() && canDeleteBlocks() && canEditStyles()) { <div class="hidden page-builder-block__toolbar absolute inset-x-2 top-2 z-10 flex items-center justify-between rounded-lg border border-slate-200 bg-white/95 px-2 py-1 opacity-100 shadow-sm sm:opacity-0 sm:group-hover:opacity-100" [class.page-builder-block__toolbar--active]="selectedBlockId() === block.id">
                        <div class="flex items-center gap-2"><button type="button" draggable="true" (dragstart)="startRootBlockDrag($event,block.id)" (click)="$event.stopPropagation()" class="flex size-7 cursor-grab touch-none items-center justify-center rounded-md text-base text-slate-500 hover:bg-indigo-50 hover:text-indigo-700 active:cursor-grabbing" title="برای جابه‌جایی داخل بوم بکشید" aria-label="دسته جابه‌جایی بلوک">⠿</button><span class="flex size-6 items-center justify-center rounded-md bg-indigo-50 text-xs font-bold text-indigo-600">{{ (i+1).toLocaleString('fa-IR') }}</span><span class="text-[10px] font-semibold text-slate-600">{{ blockLabel(block.type) }}</span></div>
                        <div class="flex flex-wrap items-center justify-end gap-1">
                          <select [ngModel]="blockStyleValue(block,'textAlign')" (click)="$event.stopPropagation()" (ngModelChange)="updateBlockStyle(block,'textAlign',$event)" aria-label="تراز محتوا" title="تراز محتوا" class="h-7 max-w-20 rounded-md border border-slate-200 bg-white px-1 text-[10px]"><option value="none">تراز</option>@for (option of styleOptions('textAlign'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select>
                          <select [ngModel]="blockStyleValue(block,'background')" (click)="$event.stopPropagation()" (ngModelChange)="updateBlockStyle(block,'background',$event)" aria-label="پس‌زمینه بلوک" title="پس‌زمینه" class="h-7 max-w-24 rounded-md border border-slate-200 bg-white px-1 text-[10px]"><option value="none">پس‌زمینه</option>@for (option of styleOptions('palette'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select><button type="button" (click)="moveBlock(i,-1,$event)" [disabled]="i===0" class="size-7 rounded-md text-xs hover:bg-slate-100 disabled:opacity-30" title="انتقال به بالا">↑</button><button type="button" (click)="moveBlock(i,1,$event)" [disabled]="i===blocks().length-1" class="size-7 rounded-md text-xs hover:bg-slate-100 disabled:opacity-30" title="انتقال به پایین">↓</button><button type="button" (click)="duplicateBlock(block,$event)" class="size-7 rounded-md text-xs hover:bg-slate-100" title="تکثیر">⧉</button><button type="button" (click)="removeBlock(block.id,$event)" class="size-7 rounded-md text-xs text-rose-600 hover:bg-rose-50" title="حذف">×</button></div>
                      </div> }
                      <div class="px-1 pb-2 pt-2" (click)="selectBlock(block.id)">
                        <app-public-page-block [block]="block" [preview]="true" [editMode]="true" [lockedMode]="!canMoveBlocks() || !canDeleteBlocks() || !canEditStyles() || !canEditLayout()" [selectedBlockId]="selectedBlockId()" [selectedColumnKey]="selectedColumnKey()" [siblingIndex]="i" (blockChange)="updateVisualBlock($event)" (blockSelect)="selectBlock($event)" (columnSelect)="selectColumn($event)" (blockMove)="moveBlockAcrossTree($event)" (imageRequest)="openBlockImagePicker($event)" (blockAction)="handleCanvasBlockAction($event)" (resizeChange)="applyCanvasResize($event)" />
                      </div>
                    </article>
                  }
                  @if (!blocks().length) { <div class="flex min-h-[480px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center"><span class="mb-4 flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-2xl text-indigo-600">＋</span><h3 class="font-bold text-slate-700">صفحه‌ات را از اینجا بساز</h3><p class="mt-2 max-w-xs text-xs leading-6 text-slate-400">برای شروع، یک المان را از پنل کناری انتخاب کن. بعد از افزودن، روی همان بخش کلیک کن تا ابزارهای ویرایشش را ببینی.</p></div> }
                </div>
              }
            </div>
          </main>
          @if (!previewMode()) {
          <aside class="page-builder-panel order-3 border-t border-slate-200 bg-white lg:border-t-0 lg:border-r">
            <div class="border-b border-slate-100 px-4 py-4"><h2 class="text-sm font-bold text-slate-800">ویرایشگر</h2><p class="mt-1 text-[11px] text-slate-400">تنظیمات المان انتخاب‌شده</p></div>
            <div class="space-y-4 p-3">
            <section class="rounded-xl border border-slate-200 bg-white p-4">
              <h2 class="mb-4 font-bold text-slate-800">تنظیمات بلوک</h2>
              @if (selectedColumn(); as columnSelection) {
                @if (selectedBlock(); as columnParent) {
                  <section class="mb-4 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3">
                    <div class="mb-3 flex items-center justify-between"><div><p class="text-xs font-bold text-indigo-800">تنظیمات ستون {{ (columnSelection.index + 1).toLocaleString('fa-IR') }}</p><p class="mt-1 text-[10px] text-indigo-600">ستون به‌صورت مستقل انتخاب شده است.</p></div><button type="button" (click)="selectedColumn.set(null)" class="text-xs text-indigo-700">بستن</button></div>
                    @if (columnsFor(columnParent)[columnSelection.index]; as column) {
                      <div class="grid grid-cols-3 gap-2">
                        <label class="text-[10px] font-semibold text-slate-600">دسکتاپ<input type="number" min="1" max="12" [ngModel]="column['span'] ?? 12" (ngModelChange)="setColumnSpan(columnParent,columnSelection.index,'span',$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"></label>
                        <label class="text-[10px] font-semibold text-slate-600">تبلت<input type="number" min="1" max="12" [ngModel]="column['tabletSpan'] ?? 12" (ngModelChange)="setColumnSpan(columnParent,columnSelection.index,'tabletSpan',$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"></label>
                        <label class="text-[10px] font-semibold text-slate-600">موبایل<input type="number" min="1" max="12" [ngModel]="column['mobileSpan'] ?? 12" (ngModelChange)="setColumnSpan(columnParent,columnSelection.index,'mobileSpan',$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"></label>
                      </div>
                      <div class="mt-3 grid grid-cols-2 gap-2">
                        <label class="text-[10px] font-semibold text-slate-600">پس‌زمینه ستون<select [ngModel]="columnStyleValue(column,'background')" (ngModelChange)="updateColumnStyle(columnParent,columnSelection.index,'background',$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"><option value="none">بدون رنگ</option>@for (option of styleOptions('palette'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                        <label class="text-[10px] font-semibold text-slate-600">رنگ متن<select [ngModel]="columnStyleValue(column,'textColor')" (ngModelChange)="updateColumnStyle(columnParent,columnSelection.index,'textColor',$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"><option value="none">پیش‌فرض</option>@for (option of styleOptions('palette'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                        <label class="col-span-2 text-[10px] font-semibold text-slate-600">گردی گوشه<select [ngModel]="columnStyleValue(column,'radius')" (ngModelChange)="updateColumnStyle(columnParent,columnSelection.index,'radius',$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs">@for (option of styleOptions('radius'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                      </div>
                    }
                  </section>
                }
              }
              @if (selectedBlock(); as block) {
                <p class="mb-4 text-sm font-semibold text-indigo-700">{{ blockLabel(block.type) }}</p>
                @if (block.type === 'productList' && stringValue(block,'mode') === 'featured') {
                  <section class="mb-4 space-y-3 rounded-lg border border-slate-200 p-3">
                    <div class="flex items-center justify-between gap-2"><p class="text-xs font-bold text-slate-700">انتخاب محصولات</p><span class="text-[11px] text-slate-500">{{ selectedProductIds(block).length.toLocaleString('fa-IR') }} از ۲۴</span></div>
                    <p class="text-[11px] leading-5 text-slate-500">محصولات از فهرست عمومی فروشگاه انتخاب می‌شوند.</p>
                    @if (productsLoading()) { <p class="py-3 text-xs text-slate-500">در حال دریافت محصولات...</p> }
                    @else if (productsForSelection().length) {
                      <div class="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-slate-100 p-2">
                        @for (product of productsForSelection(); track product.id) {
                          <label class="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs hover:bg-slate-50">
                            <input type="checkbox" [checked]="selectedProductIds(block).includes(product.id)" [disabled]="!selectedProductIds(block).includes(product.id) && selectedProductIds(block).length >= 24" (change)="toggleProduct(block,product.id,checkedValue($event))" class="size-4 accent-indigo-600">
                            <span class="min-w-0 flex-1 truncate">{{ product.name }}</span><span class="text-[10px] text-slate-400">#{{ product.id }}</span>
                          </label>
                        }
                      </div>
                    } @else { <p class="text-xs text-slate-500">محصولی برای انتخاب پیدا نشد.</p> }
                  </section>
                }
                @if (block.type === 'productList' && stringValue(block,'mode') === 'category') {
                  <label class="mb-4 block text-xs font-semibold text-slate-600">دسته‌بندی محصولات
                    <select [ngModel]="selectedCategoryId(block)" (ngModelChange)="setCategoryId($event)" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal">
                      <option [ngValue]="null">انتخاب دسته‌بندی</option>
                      @for (category of categoriesForSelection(); track category.id) { <option [ngValue]="category.id">{{ category.name }}</option> }
                    </select>
                  </label>
                }
                @if (block.type === 'gallery' && imageIds(block).length === 0) { <p class="mb-3 text-xs text-amber-700">برای ذخیره گالری، دست‌کم یک تصویر انتخاب کنید.</p> }
                @if (block.type === 'container' && canEditLayout()) {
                  <section class="mb-4 space-y-3 rounded-lg border border-slate-200 p-3">
                    <p class="text-xs font-semibold text-slate-700">محتوای کانتینر</p>
                    @for (child of containerBlocks(block); track child.id; let childIndex = $index) {
                      <div class="space-y-2 rounded-md bg-slate-50 p-3">
                        <div class="flex items-center justify-between gap-2"><span class="min-w-0 flex-1 truncate text-xs font-semibold">{{ blockLabel(child.type) }}</span><button type="button" (click)="removeContainerChild(block,childIndex)" class="rounded-md border border-rose-200 px-2 py-1 text-xs text-rose-600">حذف</button></div>
                        @if (child.type === 'richText') { <app-page-builder-rich-text-editor [compact]="true" [value]="columnHtml(child)" (valueChange)="updateContainerChildField(block,childIndex,'html',$event)" /> }
                        @else if (child.type === 'image') { <app-media-center label="تصویر بلوک داخلی" [selectedIds]="columnImageIds(child)" (selectedIdsChange)="updateContainerChildImage(block,childIndex,$event)" /> }
                        @else {
                          @for (field of nestedFields(child); track field.key) {
                            <label class="block text-[11px] font-medium text-slate-600">{{ field.label }}
                              @if (field.kind === 'textarea') { <textarea [ngModel]="nestedValue(child,field.key)" (ngModelChange)="updateContainerChildField(block,childIndex,field.key,$event)" rows="2" class="mt-1 w-full rounded border border-slate-200 p-2 text-xs"></textarea> }
                              @else if (field.kind === 'select') { <select [ngModel]="nestedValue(child,field.key)" (ngModelChange)="updateContainerChildField(block,childIndex,field.key,$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs">@for (option of field.options ?? []; track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select> }
                              @else if (field.kind === 'checkbox') { <input type="checkbox" [ngModel]="nestedValue(child,field.key)" (ngModelChange)="updateContainerChildField(block,childIndex,field.key,$event)" class="ms-2 size-4 accent-indigo-600"> }
                              @else { <input [type]="field.kind === 'number' ? 'number' : 'text'" [ngModel]="nestedValue(child,field.key)" (ngModelChange)="updateContainerChildField(block,childIndex,field.key,$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"> }
                            </label>
                          }
                        }
                      </div>
                    }
                    <div class="flex gap-2">
                      <select #containerType class="h-9 min-w-0 flex-1 rounded-md border border-slate-200 px-2 text-xs">
                        @for (type of nestedBlockTypes(); track type) { <option [value]="type">{{ blockLabel(type) }}</option> }
                      </select>
                      <button type="button" (click)="addContainerChild(block,containerType.value)" [disabled]="containerBlocks(block).length >= (config()?.maxChildren ?? 20)" class="rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white disabled:opacity-40">افزودن</button>
                    </div>
                  </section>
                }
                @if (block.type === 'columns' && canEditLayout()) {
                  <div class="mb-4 space-y-3">
                    <p class="text-[10px] leading-5 text-slate-500">برای تعیین عرض سفارشی، مقدار هر ستون را مشخص کنید؛ مجموع عرض ستون‌ها در هر دستگاه نباید از ۱۲ بیشتر شود.</p>
                    <div class="grid grid-cols-2 gap-2">
                      <label class="text-xs font-semibold text-slate-600">فاصله ستون‌ها<select [ngModel]="block.props['gap'] ?? 'md'" (ngModelChange)="updateField('gap',$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-xs">@for (option of styleOptions('spacing'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                      <label class="text-xs font-semibold text-slate-600">زیرهم‌شدن در<select [ngModel]="block.props['stackOn'] ?? 'mobile'" (ngModelChange)="updateField('stackOn',$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-xs">@for (option of styleOptions('stackOn'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                      <label class="text-xs font-semibold text-slate-600">حداکثر عرض<input [ngModel]="block.props['maxWidth'] ?? 'full'" (ngModelChange)="updateField('maxWidth',$event)" placeholder="مثلاً wide یا 1200px" class="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-xs"></label>
                      <label class="text-xs font-semibold text-slate-600">تراز عمودی<select [ngModel]="block.props['verticalAlign'] ?? 'stretch'" (ngModelChange)="updateField('verticalAlign',$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-xs">@for (option of styleOptions('verticalAlign'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                    </div>
                    <p class="text-xs leading-6 text-slate-500">هر ستون می‌تواند چند بلوک متن، تصویر یا فراخوان اقدام داشته باشد.</p>
                    @for (column of columnsFor(block); track $index; let columnIndex = $index) {
                      <section class="space-y-3 rounded-lg border border-slate-200 p-3">
                        <div class="flex items-center justify-between"><span class="text-xs font-bold text-slate-700">ستون {{ (columnIndex + 1).toLocaleString('fa-IR') }}</span><div class="flex gap-1"><label class="text-[10px] text-slate-500">عرض دسکتاپ<input type="number" min="1" max="12" [ngModel]="column['span'] ?? null" (ngModelChange)="setColumnSpan(block,columnIndex,'span',$event)" class="mt-1 h-8 w-12 rounded border border-slate-200 px-1 text-xs"></label><label class="text-[10px] text-slate-500">تبلت<input type="number" min="1" max="12" [ngModel]="column['tabletSpan'] ?? null" (ngModelChange)="setColumnSpan(block,columnIndex,'tabletSpan',$event)" class="mt-1 h-8 w-12 rounded border border-slate-200 px-1 text-xs"></label><label class="text-[10px] text-slate-500">موبایل<input type="number" min="1" max="12" [ngModel]="column['mobileSpan'] ?? null" (ngModelChange)="setColumnSpan(block,columnIndex,'mobileSpan',$event)" class="mt-1 h-8 w-12 rounded border border-slate-200 px-1 text-xs"></label></div><button type="button" (click)="removeColumn(block,columnIndex)" [disabled]="columnsFor(block).length <= (config()?.minColumns ?? 2)" class="text-xs text-rose-600 disabled:opacity-30">حذف ستون</button></div>
                        @for (child of columnBlocks(column); track child.id; let childIndex = $index) {
                          <div class="space-y-3 rounded-lg bg-slate-50 p-3">
                            <div class="flex items-center justify-between gap-2">
                              <span class="text-xs font-semibold text-slate-600">بلوک {{ (childIndex + 1).toLocaleString('fa-IR') }}</span>
                              <div class="flex items-center gap-2">
                                <select [value]="child.type" (change)="setColumnChildType(block,columnIndex,childIndex,eventValue($event))" aria-label="نوع بلوک داخل ستون" class="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs">
                                  @for (type of availableBlockTypes(); track type) { <option [value]="type">{{ blockLabel(type) }}</option> }
                                </select>
                                <button type="button" (click)="removeColumnChild(block,columnIndex,childIndex)" aria-label="حذف بلوک از ستون" class="size-8 rounded-md border border-rose-200 text-sm text-rose-600">×</button>
                              </div>
                            </div>
                            @if (child.type === 'richText') { <app-page-builder-rich-text-editor [compact]="true" [value]="columnHtml(child)" (valueChange)="updateColumnHtml(block,columnIndex,childIndex,$event)" /> }
                            @else if (child.type === 'image') {
                              <app-media-center label="تصویر ستون" [selectedIds]="columnImageIds(child)" (selectedIdsChange)="setColumnImage(block,columnIndex,childIndex,$event)" />
                              <label class="block text-xs font-semibold text-slate-600">متن جایگزین تصویر<input [value]="columnImageAlt(child)" (input)="updateColumnImageAlt(block,columnIndex,childIndex,eventValue($event))" class="mt-2 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm font-normal"></label>
                            } @else if (child.type === 'cta') {
                              <label class="block text-xs font-semibold text-slate-600">عنوان<input [value]="columnCtaValue(child,'title')" (input)="updateColumnCta(block,columnIndex,childIndex,'title',eventValue($event))" class="mt-2 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm font-normal"></label>
                              <label class="block text-xs font-semibold text-slate-600">متن<textarea [value]="columnCtaValue(child,'text')" (input)="updateColumnCta(block,columnIndex,childIndex,'text',eventValue($event))" rows="2" class="mt-2 w-full rounded-md border border-slate-200 bg-white p-2 text-sm font-normal"></textarea></label>
                              <label class="block text-xs font-semibold text-slate-600">عنوان دکمه<input [value]="columnCtaValue(child,'button.label')" (input)="updateColumnCta(block,columnIndex,childIndex,'button.label',eventValue($event))" class="mt-2 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm font-normal"></label>
                              <label class="block text-xs font-semibold text-slate-600">نشانی دکمه<input [value]="columnCtaValue(child,'button.url')" (input)="updateColumnCta(block,columnIndex,childIndex,'button.url',eventValue($event))" class="mt-2 h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-sm font-normal"></label>
                            } @else {
                              @for (field of nestedFields(child); track field.key) {
                                <label class="block text-[11px] font-medium text-slate-600">{{ field.label }}
                                  @if (field.kind === 'textarea') { <textarea [ngModel]="nestedValue(child,field.key)" (ngModelChange)="updateColumnChildField(block,columnIndex,childIndex,field.key,$event)" rows="2" class="mt-1 w-full rounded border border-slate-200 p-2 text-xs"></textarea> }
                                  @else if (field.kind === 'select') { <select [ngModel]="nestedValue(child,field.key)" (ngModelChange)="updateColumnChildField(block,columnIndex,childIndex,field.key,$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs">@for (option of field.options ?? []; track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select> }
                                  @else if (field.kind === 'checkbox') { <input type="checkbox" [ngModel]="nestedValue(child,field.key)" (ngModelChange)="updateColumnChildField(block,columnIndex,childIndex,field.key,$event)" class="ms-2 size-4 accent-indigo-600"> }
                                  @else { <input [type]="field.kind === 'number' ? 'number' : 'text'" [ngModel]="nestedValue(child,field.key)" (ngModelChange)="updateColumnChildField(block,columnIndex,childIndex,field.key,$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"> }
                                </label>
                              }
                            }
                          </div>
                        }
                        <div class="flex flex-wrap gap-2">
                          <select #nestedType class="h-9 min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2 text-xs">@for (type of availableBlockTypes(); track type) { <option [value]="type">{{ blockLabel(type) }}</option> }</select>
                          <button type="button" (click)="addColumnChild(block,columnIndex,nestedType.value)" [disabled]="columnBlocks(column).length >= (config()?.maxChildren ?? 20)" class="rounded-md border border-indigo-200 bg-white px-3 py-2 text-[11px] font-semibold text-indigo-700 disabled:opacity-40">افزودن بلوک +</button>
                        </div>
                      </section>
                    }
                    <button type="button" (click)="addColumn(block)" [disabled]="columnsFor(block).length >= (config()?.maxColumns ?? 4)" class="rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 disabled:opacity-40">افزودن ستون +</button>
                  </div>
                }
                @for (field of fieldsFor(block); track field.key) {
                  <label class="mb-3 block text-xs font-semibold text-slate-600">{{ field.label }}
                    @if (field.kind === 'textarea') { <textarea [ngModel]="readField(block,field.key)" (ngModelChange)="updateField(field.key,$event)" rows="3" class="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm font-normal"></textarea> }
                    @else if (field.kind === 'number') { <input type="number" [ngModel]="readField(block,field.key)" (ngModelChange)="updateField(field.key,$event)" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"> }
                    @else if (field.kind === 'checkbox') { <input type="checkbox" [ngModel]="readField(block,field.key)" (ngModelChange)="updateField(field.key,$event)" class="ms-2 size-4 accent-indigo-600"> }
                    @else if (field.kind === 'select') { <select [ngModel]="readField(block,field.key)" (ngModelChange)="updateField(field.key,$event)" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal">@for (option of field.options ?? []; track option) { <option [value]="option">{{ option }}</option> }</select> }
                    @else if (field.kind === 'lines') { <textarea [ngModel]="linesField(block,field.key)" (ngModelChange)="updateLinesField(field.key,$event)" rows="3" class="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm font-normal"></textarea> }
                    @else if (field.kind === 'repeater') { <div class="mt-2 space-y-3">@for (item of repeaterItems(block,field.key); track $index; let i = $index) { <div class="rounded-lg border border-slate-200 p-3">@for (itemField of field.itemFields ?? []; track itemField.key) { <label class="mb-2 block text-xs font-medium text-slate-600">{{ itemField.label }}@if (itemField.kind === 'textarea') { <textarea [ngModel]="item[itemField.key]" (ngModelChange)="updateRepeaterItem(field.key,i,itemField.key,$event)" rows="3" class="mt-1 w-full rounded-md border border-slate-200 p-2 text-sm font-normal"></textarea> } @else if (itemField.kind === 'select') { <select [ngModel]="item[itemField.key]" (ngModelChange)="updateRepeaterItem(field.key,i,itemField.key,$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-sm font-normal">@for (option of itemField.options ?? []; track option) { <option [value]="option">{{ option }}</option> }</select> } @else { <input [ngModel]="item[itemField.key]" (ngModelChange)="updateRepeaterItem(field.key,i,itemField.key,$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-sm font-normal"> }</label> }<button type="button" (click)="removeRepeaterItem(field.key,i)" class="text-xs font-semibold text-rose-600">حذف این مورد</button></div> }<button type="button" (click)="addRepeaterItem(field.key)" class="rounded-md border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700">افزودن مورد +</button></div> }
                    @else { <input type="text" [ngModel]="readField(block,field.key)" (ngModelChange)="updateField(field.key,$event)" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"> }
                  </label>
                }
                @if (hasImage(block.type)) {
                  <div class="mt-4 border-t border-slate-100 pt-4"><app-media-center label="تصویر بلوک" [selectedIds]="imageIds(block)" [multiple]="block.type === 'gallery'" (selectedIdsChange)="setBlockImages(block,$event)" /></div>
                  @if (block.type !== 'gallery') { <label class="mt-3 block text-xs font-semibold text-slate-600">متن جایگزین تصویر<input [ngModel]="imageAlt(block)" (ngModelChange)="setImageAlt(block,$event)" maxlength="200" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label> }
                }
                @if (canEditStyles()) { <section class="mt-4 border-t border-slate-100 pt-4">
                  <h3 class="mb-3 text-xs font-bold text-slate-700">ظاهر و فاصله‌ها</h3>
                  <div class="grid grid-cols-2 gap-2">
                    @for (field of blockStyleFields; track field.key) {
                      <label class="text-[11px] font-semibold text-slate-600">{{ field.label }}
                        <select [ngModel]="blockStyleValue(block,field.key)" (ngModelChange)="updateBlockStyle(block,field.key,$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-xs">
                          @for (option of styleOptions(field.group); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }
                        </select>
                      </label>
                    }
                  </div>
                  <div class="mt-4 border-t border-slate-100 pt-3">
                    <p class="mb-3 text-[11px] font-bold text-slate-600">اندازه و رفتار المان در چیدمان</p>
                    <div class="grid grid-cols-2 gap-2">
                      @for (field of blockSizingFields; track field.key) {
                        <label class="text-[10px] font-semibold text-slate-600">{{ field.label }}
                          @if (field.kind === 'select') {
                            <select [ngModel]="blockSizingValue(block,field.key)" (ngModelChange)="updateBlockSizing(block,field.key,$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-xs">
                              <option value="">پیش‌فرض</option>
                              @for (option of styleOptions(field.group ?? 'alignSelf'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }
                            </select>
                          } @else {
                            <input [type]="field.kind === 'number' ? 'number' : 'text'" [min]="field.min ?? null" [max]="field.max ?? null" [ngModel]="blockSizingValue(block,field.key)" (ngModelChange)="updateBlockSizing(block,field.key,$event)" [placeholder]="field.kind === 'size' ? 'مثلاً 50% یا 320px' : ''" class="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-xs">
                          }
                        </label>
                      }
                    </div>
                  </div>
                  <div class="mt-4 border-t border-slate-100 pt-3">
                    <app-media-center label="تصویر پس‌زمینه بلوک" [selectedIds]="blockBackgroundImageId(block) ? [blockBackgroundImageId(block)!] : []" (selectedIdsChange)="setBlockBackgroundImage(block,$event)" />
                    <label class="mt-3 block text-[11px] font-semibold text-slate-600">پوشش تصویر
                      <select [ngModel]="block.style?.backgroundOverlay ?? 'none'" (ngModelChange)="updateBlockStyle(block,'backgroundOverlay',$event)" class="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-xs">
                        @for (option of styleOptions('overlay'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }
                      </select>
                    </label>
                  </div>
                  <div class="mt-4 space-y-2">
                    <p class="text-[11px] font-bold text-slate-600">نمایش در دستگاه‌ها</p>
                    @for (device of responsiveDevices; track device.key) {
                      <div class="rounded-md bg-slate-50 p-3">
                        <label class="flex items-center justify-between text-xs"><span class="font-semibold">{{ device.label }}</span><span class="flex items-center gap-2 text-[10px] text-slate-500">مخفی شود<input type="checkbox" [checked]="blockHidden(block,device.key)" (change)="setBlockHidden(block,device.key,checkedValue($event))" class="size-4 accent-indigo-600"></span></label>
                        <div class="mt-2 grid grid-cols-2 gap-2">
                          <label class="text-[10px] text-slate-500">تراز متن<select [ngModel]="responsiveStyleValue(block,device.key,'textAlign')" (ngModelChange)="updateResponsiveStyle(block,device.key,'textAlign',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-1 text-xs"><option value="">پیش‌فرض</option>@for (option of styleOptions('textAlign'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                          <label class="text-[10px] text-slate-500">پس‌زمینه<select [ngModel]="responsiveStyleValue(block,device.key,'background')" (ngModelChange)="updateResponsiveStyle(block,device.key,'background',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-1 text-xs"><option value="">پیش‌فرض</option>@for (option of styleOptions('palette'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                        </div>
                        <div class="mt-2 grid grid-cols-2 gap-2 border-t border-slate-200 pt-2">
                          <label class="text-[10px] text-slate-500">عرض<input [ngModel]="responsiveStyleValue(block,device.key,'width')" (ngModelChange)="updateResponsiveStyle(block,device.key,'width',$event)" placeholder="مثلاً 100%" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"></label>
                          <label class="text-[10px] text-slate-500">ارتفاع<input [ngModel]="responsiveStyleValue(block,device.key,'height')" (ngModelChange)="updateResponsiveStyle(block,device.key,'height',$event)" placeholder="مثلاً auto" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"></label>
                          <label class="text-[10px] text-slate-500">حداقل عرض<input [ngModel]="responsiveStyleValue(block,device.key,'minWidth')" (ngModelChange)="updateResponsiveStyle(block,device.key,'minWidth',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"></label>
                          <label class="text-[10px] text-slate-500">حداقل ارتفاع<input [ngModel]="responsiveStyleValue(block,device.key,'minHeight')" (ngModelChange)="updateResponsiveStyle(block,device.key,'minHeight',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"></label>
                          <label class="text-[10px] text-slate-500">حداکثر عرض<input [ngModel]="responsiveStyleValue(block,device.key,'maxWidth')" (ngModelChange)="updateResponsiveStyle(block,device.key,'maxWidth',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"></label>
                          <label class="text-[10px] text-slate-500">حداکثر ارتفاع<input [ngModel]="responsiveStyleValue(block,device.key,'maxHeight')" (ngModelChange)="updateResponsiveStyle(block,device.key,'maxHeight',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"></label>
                          <label class="text-[10px] text-slate-500">اندازه پایه Flex<input [ngModel]="responsiveStyleValue(block,device.key,'flexBasis')" (ngModelChange)="updateResponsiveStyle(block,device.key,'flexBasis',$event)" placeholder="مثلاً 50%" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"></label>
                          <label class="text-[10px] text-slate-500">رشد Flex<input type="number" min="0" max="12" [ngModel]="responsiveStyleValue(block,device.key,'flexGrow')" (ngModelChange)="updateResponsiveStyle(block,device.key,'flexGrow',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"></label>
                          <label class="text-[10px] text-slate-500">جمع‌شدن Flex<input type="number" min="0" max="12" [ngModel]="responsiveStyleValue(block,device.key,'flexShrink')" (ngModelChange)="updateResponsiveStyle(block,device.key,'flexShrink',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"></label>
                          <label class="text-[10px] text-slate-500">تراز مستقل<select [ngModel]="responsiveStyleValue(block,device.key,'alignSelf')" (ngModelChange)="updateResponsiveStyle(block,device.key,'alignSelf',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-1 text-xs"><option value="">پیش‌فرض</option>@for (option of styleOptions('alignSelf'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                          <label class="text-[10px] text-slate-500">ترتیب<input type="number" min="-50" max="50" [ngModel]="responsiveStyleValue(block,device.key,'order')" (ngModelChange)="updateResponsiveStyle(block,device.key,'order',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-2 text-xs"></label>
                        </div>
                        @if (block.type === 'container') {
                          <div class="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3">
                            <label class="text-[10px] text-slate-500">جهت چیدمان<select [ngModel]="responsiveLayoutValue(block,device.key,'direction')" (ngModelChange)="updateResponsiveLayout(block,device.key,'direction',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-1 text-xs"><option value="">پیش‌فرض</option>@for (option of styleOptions('direction'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                            <label class="text-[10px] text-slate-500">شکستن المان‌ها<select [ngModel]="responsiveLayoutValue(block,device.key,'wrap')" (ngModelChange)="updateResponsiveLayout(block,device.key,'wrap',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-1 text-xs"><option value="">پیش‌فرض</option>@for (option of styleOptions('wrap'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                            <label class="text-[10px] text-slate-500">توزیع افقی<select [ngModel]="responsiveLayoutValue(block,device.key,'justifyContent')" (ngModelChange)="updateResponsiveLayout(block,device.key,'justifyContent',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-1 text-xs"><option value="">پیش‌فرض</option>@for (option of styleOptions('justifyContent'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                            <label class="text-[10px] text-slate-500">تراز عمودی<select [ngModel]="responsiveLayoutValue(block,device.key,'alignItems')" (ngModelChange)="updateResponsiveLayout(block,device.key,'alignItems',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-1 text-xs"><option value="">پیش‌فرض</option>@for (option of styleOptions('alignItems'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                            <label class="text-[10px] text-slate-500">تراز ردیف‌ها<select [ngModel]="responsiveLayoutValue(block,device.key,'alignContent')" (ngModelChange)="updateResponsiveLayout(block,device.key,'alignContent',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-1 text-xs"><option value="">پیش‌فرض</option>@for (option of styleOptions('alignContent'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                            <label class="text-[10px] text-slate-500">فاصله کلی<select [ngModel]="responsiveLayoutValue(block,device.key,'gap')" (ngModelChange)="updateResponsiveLayout(block,device.key,'gap',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-1 text-xs"><option value="">پیش‌فرض</option>@for (option of styleOptions('spacing'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                            <label class="text-[10px] text-slate-500">فاصله ردیف‌ها<select [ngModel]="responsiveLayoutValue(block,device.key,'rowGap')" (ngModelChange)="updateResponsiveLayout(block,device.key,'rowGap',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-1 text-xs"><option value="">پیش‌فرض</option>@for (option of styleOptions('spacing'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                            <label class="text-[10px] text-slate-500">فاصله ستون‌ها<select [ngModel]="responsiveLayoutValue(block,device.key,'columnGap')" (ngModelChange)="updateResponsiveLayout(block,device.key,'columnGap',$event)" class="mt-1 h-8 w-full rounded border border-slate-200 px-1 text-xs"><option value="">پیش‌فرض</option>@for (option of styleOptions('spacing'); track option) { <option [value]="option">{{ styleLabel(option) }}</option> }</select></label>
                          </div>
                        } 
                      </div>
                    }
                  </div>
                </section> }
              } @else { <p class="text-sm leading-7 text-slate-500">برای ویرایش، یک بلوک را از چیدمان انتخاب کنید.</p> }
            </section>

              @if (config()) { <section class="rounded-xl bg-slate-50 p-3"><h3 class="text-[11px] font-bold text-slate-700">قوانین صفحه‌ساز</h3><p class="mt-2 text-[10px] leading-5 text-slate-500">نوع المان‌ها و رنگ‌های قابل استفاده از تنظیمات سرور دریافت می‌شوند. اعتبارسنجی نهایی سمت سرور انجام می‌شود.</p></section> }
            </div>
          </aside>
          }
        </div>
        @if (imagePickerBlock(); as imageBlock) {
          <div class="fixed inset-0 z-[160] overflow-y-auto bg-slate-950/45 p-2 sm:p-5" (click)="imagePickerBlock.set(null)">
            <div class="mx-auto my-4 max-w-6xl rounded-2xl bg-white p-3 shadow-2xl sm:p-5" (click)="$event.stopPropagation()">
              <div class="mb-3 flex items-center justify-between"><h3 class="text-sm font-bold text-slate-800">تعویض تصویر المان</h3><button type="button" (click)="imagePickerBlock.set(null)" class="size-8 rounded-lg border border-slate-200 text-slate-500">×</button></div>
              <app-media-center [autoOpen]="true" label="تصویر المان" [selectedIds]="imageIds(imageBlock)" [multiple]="imageBlock.type === 'gallery'" (selectedIdsChange)="setBlockImages(imageBlock,$event); imagePickerBlock.set(null)" (closed)="imagePickerBlock.set(null)" />
            </div>
          </div>
        }
        }
      </section>
    }
  `,
  styles: [`
    .page-builder-shell { color: var(--color-text); isolation: isolate; }
    .page-builder-topbar { background: var(--color-header-background); color: var(--color-header-text); border-color: var(--color-card-border); box-shadow: 0 1px 3px var(--color-shadow); }
    .page-builder-panel { min-width: 0; overflow-y: auto; overscroll-behavior: contain; background: var(--color-card-background); color: var(--color-text); border-color: var(--color-card-border); }
    .page-builder-workspace--preview { grid-template-columns: minmax(0, 1fr); }
    @media (min-width: 1024px) { .page-builder-workspace--locked:not(.page-builder-workspace--preview) { grid-template-columns: minmax(0, 1fr) 310px; } }
    .page-builder-workspace--preview > main { order: 1; width: 100%; max-width: none; padding: 20px; }
    .page-builder-canvas { width: 100%; container-type: inline-size; transition: max-width 240ms cubic-bezier(0.2, 0.7, 0.2, 1); }
    .page-builder-canvas__dropzone { background-image: radial-gradient(var(--color-border) 0.8px, transparent 0.8px); background-size: 18px 18px; transition: background-color 140ms ease, box-shadow 140ms ease; }
    .page-builder-drop-active { outline:2px dashed var(--color-primary) !important; outline-offset:-3px; background-color:color-mix(in srgb, var(--color-primary) 12%, transparent) !important; }
    .page-builder-block { border-color: transparent; }
    .page-builder-block--selected { border-color: var(--color-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 14%, transparent); }
    .page-builder-block__toolbar { transition: opacity 120ms ease; }
    .page-builder-block__toolbar--active { opacity: 1 !important; }
    .page-builder-inline-editor { position: relative; z-index: 2; animation: page-builder-editor-in 140ms ease-out; }
    .page-builder-inline-editor input, .page-builder-inline-editor textarea, .page-builder-inline-editor select { cursor: text; }
    .page-builder-inline-editor select, .page-builder-inline-editor input[type="checkbox"] { cursor: pointer; }
    @keyframes page-builder-editor-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
    .page-builder-canvas--preview .page-builder-block__toolbar { display: none; }
    @media (max-width: 1023px) { .page-builder-panel { border-left: 0; border-right: 0; } }
  `],

})
export class PageBuilderPage implements OnInit {
  private readonly api = inject(PagesApiService);
  private readonly auth = inject(AuthService);
  private readonly storeApi = inject(StoreApiService);
  readonly pages = signal<PageListItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly search = signal('');
  readonly statusFilter = signal('');
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);
  readonly editing = signal(false);
  readonly pageId = signal<number | null>(null);
  readonly currentDetails = signal<PageDetails | null>(null);
  readonly config = signal<PageConfig | null>(null);
  readonly title = signal('');
  readonly slug = signal('');
  readonly seoTitle = signal('');
  readonly seoDescription = signal('');
  readonly ogImageId = signal<string | null>(null);
  readonly showInHeader = signal(false);
  readonly showInFooter = signal(false);
  readonly menuOrder = signal(0);
  readonly blocks = signal<PageBlock[]>([]);
  readonly pageSettings = signal<PageSettings>({ contentWidth: 'normal', background: 'none' });
  readonly blockStyleFields = [
    { key: 'background', label: 'پس‌زمینه', group: 'palette' },
    { key: 'textColor', label: 'رنگ متن', group: 'palette' },
    { key: 'textAlign', label: 'تراز متن', group: 'textAlign' },
    { key: 'radius', label: 'گردی گوشه', group: 'radius' },
    { key: 'shadow', label: 'سایه', group: 'shadow' },
    { key: 'borderWidth', label: 'ضخامت کادر', group: 'borderWidth' },
    { key: 'borderColor', label: 'رنگ کادر', group: 'palette' },
    { key: 'borderStyle', label: 'نوع کادر', group: 'borderStyle' },
  ];
  readonly blockSizingFields: Array<{ key: string; label: string; kind: 'size' | 'number' | 'select'; min?: number; max?: number; group?: string }> = [
    { key: 'width', label: 'عرض', kind: 'size' },
    { key: 'height', label: 'ارتفاع', kind: 'size' },
    { key: 'minWidth', label: 'حداقل عرض', kind: 'size' },
    { key: 'maxWidth', label: 'حداکثر عرض', kind: 'size' },
    { key: 'minHeight', label: 'حداقل ارتفاع', kind: 'size' },
    { key: 'maxHeight', label: 'حداکثر ارتفاع', kind: 'size' },
    { key: 'flexBasis', label: 'اندازه پایه Flex', kind: 'size' },
    { key: 'flexGrow', label: 'میزان رشد', kind: 'number', min: 0, max: 12 },
    { key: 'flexShrink', label: 'میزان جمع‌شدن', kind: 'number', min: 0, max: 12 },
    { key: 'alignSelf', label: 'تراز مستقل', kind: 'select', group: 'alignSelf' },
    { key: 'order', label: 'ترتیب نمایش', kind: 'number', min: -50, max: 50 },
  ];
  readonly responsiveDevices = [{ key: 'mobile' as const, label: 'موبایل' }, { key: 'tablet' as const, label: 'تبلت' }, { key: 'desktop' as const, label: 'دسکتاپ' }];
  readonly selectedBlockId = signal<string | null>(null);
  readonly selectedColumn = signal<{ blockId: string; index: number } | null>(null);
  readonly selectedColumnKey = computed(() => { const value = this.selectedColumn(); return value ? value.blockId + ':' + value.index : null; });
  readonly imagePickerBlock = signal<PageBlock | null>(null);
  readonly busy = signal(false);
  readonly canManage = computed(() => this.auth.hasPermission('pages.manage'));
  readonly isLocked = computed(() => this.currentDetails()?.kind === 'locked' || this.currentDetails()?.isSystem === true);
  readonly pageCapabilities = computed(() => this.currentDetails()?.capabilities);
  readonly canEditContent = computed(() => this.pageCapabilities()?.canEditContent ?? true);\n  readonly canEditSeo = computed(() => this.pageCapabilities()?.canEditSeo ?? true);
  readonly canEditSlug = computed(() => this.pageCapabilities()?.canEditSlug ?? !this.isLocked());
  readonly canAddBlocks = computed(() => this.pageCapabilities()?.canAddBlocks ?? !this.isLocked());
  readonly canDeleteBlocks = computed(() => this.pageCapabilities()?.canDeleteBlocks ?? !this.isLocked());
  readonly canMoveBlocks = computed(() => this.pageCapabilities()?.canMoveBlocks ?? !this.isLocked());
  readonly canEditStyles = computed(() => this.pageCapabilities()?.canEditStyles ?? !this.isLocked());
  readonly canEditLayout = computed(() => this.pageCapabilities()?.canEditLayout ?? !this.isLocked());
  readonly pendingDeleteId = signal<number | null>(null);
  readonly previewMode = signal(false);
  readonly previewContent = signal<PageDocument | null>(null);
  readonly previewLoading = signal(false);
  readonly previewDevice = signal<'desktop' | 'tablet' | 'mobile'>('desktop');
  readonly insertIndex = signal<number | null>(null);
  readonly productsForSelection = signal<StoreProductListItem[]>([]);
  readonly categoriesForSelection = signal<StoreCategory[]>([]);
  readonly productsLoading = signal(false);
  readonly dirty = signal(false);
  private readonly blockHistory = new PageBuilderHistory<PageBlock>(50, value => JSON.parse(JSON.stringify(value)) as PageBlock[]);
  readonly canUndo = signal(false);
  readonly canRedo = signal(false);
  private readonly autoSaveChanges = new Subject<void>();
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadPages();
    this.autoSaveChanges.pipe(debounceTime(1200), takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (!this.dirty() || !this.pageId() || this.currentDetails()?.status !== 'draft') return;
      if (this.busy()) { this.autoSaveChanges.next(); return; }
      this.savePage(true);
    });
    this.api.getConfig().subscribe({ next: value => this.config.set(value), error: error => this.error.set(this.errorText(error, 'دریافت تنظیمات صفحه‌ساز انجام نشد.')) });
  }

  requestDeletePage(id: number): void { const page = this.pages().find(item => item.id === id); if (!page?.capabilities.canDelete || !this.canManage()) return; this.pendingDeleteId.set(id); }
  cancelDeletePage(): void { this.pendingDeleteId.set(null); }
  confirmDeletePage(id: number): void { if (this.pendingDeleteId() !== id || !this.canManage()) return; const page = this.pages().find(item => item.id === id); if (!page?.capabilities.canDelete) return; this.busy.set(true); this.api.delete(id).subscribe({ next: () => { this.busy.set(false); this.pendingDeleteId.set(null); this.notice.set('صفحه با موفقیت حذف شد.'); this.loadPages(); }, error: error => { this.busy.set(false); this.error.set(this.errorText(error,'حذف صفحه با مشکل روبه‌رو شد.')); } }); }
  loadPages(): void {
    this.loading.set(true); this.error.set('');
    this.api.getPaged(this.currentPage(), 20, { search: this.search(), status: (this.statusFilter() || undefined) as PageStatus | undefined }).subscribe({
      next: result => { this.pages.set(result.items); this.totalCount.set(result.totalCount); this.totalPages.set(result.totalPages || Math.max(1, Math.ceil(result.totalCount / result.pageSize))); this.loading.set(false); },
      error: error => { this.loading.set(false); this.error.set(this.errorText(error, 'دریافت صفحات انجام نشد.')); },
    });
  }

  changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.loading()) return; this.currentPage.set(page); this.loadPages(); }
  startCreate(): void {
    this.pageId.set(null); this.currentDetails.set(null); this.title.set(''); this.slug.set(''); this.seoTitle.set(''); this.seoDescription.set('');
    this.ogImageId.set(null); this.showInHeader.set(false); this.showInFooter.set(false); this.menuOrder.set(0); this.pageSettings.set({ contentWidth: 'normal', background: 'none' }); this.blocks.set([]); this.selectedBlockId.set(null); this.error.set(''); this.notice.set(''); this.dirty.set(false); this.resetHistory(); this.previewMode.set(false); this.editing.set(true);
  }
  editPage(page: PageListItem): void {
    this.busy.set(true); this.error.set('');
    this.api.getById(page.id).subscribe({
      next: detail => { this.busy.set(false); this.pageId.set(detail.id); this.currentDetails.set(detail); this.title.set(detail.title); this.slug.set(detail.slug); this.seoTitle.set(detail.seoTitle ?? ''); this.seoDescription.set(detail.seoDescription ?? ''); this.ogImageId.set(detail.ogImageMediaId); this.showInHeader.set(detail.showInHeader); this.showInFooter.set(detail.showInFooter); this.menuOrder.set(detail.menuOrder); this.pageSettings.set(detail.content?.settings ?? { contentWidth: 'normal', background: 'none' }); this.blocks.set(detail.content?.blocks ?? []); this.selectedBlockId.set(null); this.dirty.set(false); this.resetHistory(); this.previewMode.set(false); this.editing.set(true); },
      error: error => { this.busy.set(false); this.error.set(this.errorText(error, 'دریافت صفحه انجام نشد.')); },
    });
  }
  canDeactivate(): boolean {
    if (this.busy()) return false;
    return !this.dirty() || window.confirm('تغییرات ذخیره‌نشده دارید. بدون ذخیره از صفحه خارج می‌شوید؟');
  }
  closeEditor(): void {
    if (this.busy() || !this.canDeactivate()) return;
    this.editing.set(false); this.loadPages();
  }
  @HostListener('window:keydown', ['$event'])
  onEditorKeydown(event: KeyboardEvent): void {
    if (!this.editing() || event.altKey || event.repeat) return;
    const modifier = event.ctrlKey || event.metaKey;
    if (!modifier && event.key !== 'Escape') return;

    const target = event.target;
    const isTextEntry = target instanceof HTMLElement &&
      !!target.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]');

    if (modifier && event.key.toLowerCase() === 's') {
      event.preventDefault();
      if (!this.busy() && this.canManage() && this.title().trim()) this.savePage();
      return;
    }

    if (isTextEntry) return;
    if (event.key === 'Escape') {
      if (this.previewMode()) {
        event.preventDefault();
        this.exitPreview();
      }
      return;
    }
    if (!modifier || this.busy() || this.previewMode()) return;

    const key = event.key.toLowerCase();
    if (key === 'z' && event.shiftKey || key === 'y') {
      if (this.canRedo()) {
        event.preventDefault();
        this.redo();
      }
    } else if (key === 'z') {
      if (this.canUndo()) {
        event.preventDefault();
        this.undo();
      }
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(event: BeforeUnloadEvent): void {
    if (!this.dirty()) return;
    event.preventDefault();
    event.returnValue = '';
  }
  previewWidth(): number { return this.previewDevice() === 'mobile' ? 375 : this.previewDevice() === 'tablet' ? 820 : 1440; }
  private cloneBlocks(value: PageBlock[]): PageBlock[] { return JSON.parse(JSON.stringify(value)) as PageBlock[]; }
  private syncHistoryControls(): void { this.canUndo.set(this.blockHistory.canUndo); this.canRedo.set(this.blockHistory.canRedo); }
  private resetHistory(): void { this.blockHistory.clear(); this.syncHistoryControls(); }
  private commitBlocks(next: PageBlock[]): void {
    const current = this.blocks();
    if (JSON.stringify(current) === JSON.stringify(next)) return;
    this.blockHistory.record(current);
    this.syncHistoryControls();
    this.blocks.set(next);
    this.markDirty();
  }
  setMenuOrder(value: unknown): void { const parsed = Number(value); this.menuOrder.set(Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : 0); this.markDirty(); }
  markDirty(): void {
    this.dirty.set(true);
    this.notice.set('');
    this.autoSaveChanges.next();
  }
  undo(): void {
    const previous = this.blockHistory.undo(this.blocks());
    if (!previous) return;
    this.blocks.set(previous); this.syncHistoryControls(); this.markDirty();
  }
  redo(): void {
    const next = this.blockHistory.redo(this.blocks());
    if (!next) return;
    this.blocks.set(next); this.syncHistoryControls(); this.markDirty();
  }
  categoryLabel(category: string): string {
    const labels: Record<string, string> = { content: 'محتوا', media: 'رسانه', conversion: 'تعامل و فروش' };
    return labels[category] ?? category;
  }
  blockTypesIn(category: string): string[] {
    return this.availableBlockTypes().filter(type => PAGE_BLOCK_REGISTRY[type]?.category === category);
  }
  blockIcon(type: string): string {
    const icons: Record<string, string> = { image: '▧', file: '¶', columns: '▥', message: '✉', pin: '⌖', newspaper: '☷', grid: '▦', 'map-pin': '⌖', video: '▷', 'shopping-bag': '▣', layout: '▦', minus: '—', 'move-vertical': '↕' };
    return icons[PAGE_BLOCK_REGISTRY[type]?.icon ?? ''] ?? '＋';
  }

  blockCount(blocks: PageBlock[] = this.blocks()): number {
    return blocks.reduce((total, block) => {
      const columnChildren = block.type === 'columns' ? this.columnsFor(block).flatMap(column => this.columnBlocks(column)) : [];
      const containerChildren = block.type === 'container' ? this.containerBlocks(block) : [];
      return total + 1 + this.blockCount([...columnChildren, ...containerChildren]);
    }, 0);
  }
  availableBlockTypes(): string[] { const supported = this.config()?.blockTypes ?? []; return supported.filter(type => !!PAGE_BLOCK_REGISTRY[type]); }
  private layoutDepthOf(targetId: string, blocks: PageBlock[] = this.blocks(), depth = 0): number | null {
    const layoutTypes = this.config()?.layoutBlockTypes ?? ['columns', 'container'];
    for (const block of blocks) {
      const currentDepth = depth + (layoutTypes.includes(block.type) ? 1 : 0);
      if (block.id === targetId) return currentDepth;
      const children = block.type === 'columns'
        ? this.columnsFor(block).flatMap(column => this.columnBlocks(column))
        : block.type === 'container' ? this.containerBlocks(block) : [];
      const found = this.layoutDepthOf(targetId, children, currentDepth);
      if (found !== null) return found;
    }
    return null;
  }
  private canAddNestedBlock(parent: PageBlock, type: string): boolean {
    const layoutTypes = this.config()?.layoutBlockTypes ?? ['columns', 'container'];
    if (!layoutTypes.includes(type)) return true;
    const depth = this.layoutDepthOf(parent.id);
    return depth !== null && depth < (this.config()?.maxLayoutDepth ?? 3);
  }
  nestedBlockTypes(): string[] { const config = this.config(); const supported = config?.nestedBlockTypes ?? this.availableBlockTypes(); return supported.filter(type => !!PAGE_BLOCK_REGISTRY[type]); }
  styleOptions(group: string): string[] {
    const config = this.config();
    if (group === 'palette') return config?.palette ?? [];
    if (group === 'textAlign') return config?.styleTokens?.['textAlign'] ?? ['start','center','end'];
    return config?.styleTokens?.[group] ?? [];
  }
  styleLabel(value: string): string {
    const labels: Record<string,string> = { none:'بدون', xs:'خیلی کم', sm:'کم', md:'متوسط', lg:'زیاد', xl:'خیلی زیاد', primary:'اصلی', secondary:'ثانویه', accent:'تأکیدی', surface:'سطح', muted:'ملایم', dark:'تیره', narrow:'باریک', normal:'معمولی', wide:'عریض', full:'تمام‌عرض', start:'ابتدا', center:'وسط', end:'انتها', mobile:'موبایل', tablet:'تبلت', row:'افقی', column:'عمودی', rowReverse:'افقی معکوس', columnReverse:'عمودی معکوس', wrap:'مجاز', wrapReverse:'شکست معکوس', nowrap:'بدون شکست', spaceBetween:'فاصله بین المان‌ها', spaceAround:'فاصله پیرامونی', spaceEvenly:'فاصله مساوی', baseline:'خط مبنا', auto:'خودکار', 'flex-start':'ابتدا', 'flex-end':'انتها', 'space-between':'فاصله یکنواخت', 'space-around':'فاصله پیرامونی', stretch:'کشیده' };
    return labels[value] ?? value;
  }
  pageWidthStyle(): string { if (this.previewMode()) return this.previewWidth() + 'px'; const widths: Record<string,string> = { narrow:'42rem', normal:'64rem', wide:'80rem', full:'100%' }; return widths[this.pageSettings().contentWidth ?? 'normal'] ?? '64rem'; }
  paletteCss(value: string): string { const colors: Record<string,string> = { none:'transparent', primary:'var(--color-primary)', secondary:'var(--color-secondary)', accent:'var(--color-accent)', surface:'var(--color-surface)', muted:'var(--color-surface-alt)', dark:'var(--color-footer-background)' }; return colors[value] ?? 'transparent'; }
  updatePageSetting(key: keyof PageSettings, value: string): void { if (!this.canEditLayout() || !this.canEditStyles()) return; this.pageSettings.set({ ...this.pageSettings(), [key]: value }); this.markDirty(); }
  blockStyleValue(block: PageBlock, key: string): string { return String((block.style as Record<string, unknown> | null | undefined)?.[key] ?? 'none'); }
  blockSizingValue(block: PageBlock, key: string): string { const value = (block.style as Record<string, unknown> | null | undefined)?.[key]; return value === null || value === undefined ? '' : String(value); }
  updateBlockSizing(block: PageBlock, key: string, raw: unknown): void {
    if (!this.canEditStyles()) return;
    const allowed = ['width','height','minWidth','maxWidth','minHeight','maxHeight','flexBasis','flexGrow','flexShrink','alignSelf','order'];
    if (!allowed.includes(key)) return;
    const style: PageBlockStyle = { ...(block.style ?? {}) };
    if (raw === '' || raw === null || raw === undefined) delete (style as Record<string,unknown>)[key];
    else if (['flexGrow','flexShrink','order'].includes(key)) {
      const value = Number(raw);
      if (!Number.isFinite(value)) return;
      const min = key === 'order' ? -50 : 0;
      const max = key === 'order' ? 50 : 12;
      (style as Record<string,unknown>)[key] = Math.max(min, Math.min(max, key === 'order' ? Math.trunc(value) : value));
    } else if (key === 'alignSelf') {
      const value = String(raw);
      if (!this.styleOptions('alignSelf').includes(value)) return;
      (style as Record<string,unknown>)[key] = value;
    } else {
      const value = String(raw).trim();
      const contentWidthTokens = ['narrow','normal','wide','full'];
      if (!(key === 'maxWidth' && contentWidthTokens.includes(value)) && !/^(auto|0|\d+(?:px|%|rem|vh))$/.test(value)) return;
      (style as Record<string,unknown>)[key] = value;
    }
    this.commitBlocks(this.replaceBlockInTree(this.blocks(), block.id, item => ({ ...item, style })));
  }
  updateBlockStyle(block: PageBlock, key: string, value: string): void {
    if (!this.canEditStyles()) return;
    const allowed = ['background','textColor','textAlign','radius','shadow','borderWidth','borderColor','borderStyle','maxWidth','backgroundOverlay'];
    if (!allowed.includes(key)) return;
    const style: PageBlockStyle = { ...(block.style ?? {}) };
    (style as Record<string, unknown>)[key] = value;
    this.commitBlocks(this.replaceBlockInTree(this.blocks(), block.id, item => ({ ...item, style })));
  }
  blockBackgroundImageId(block: PageBlock): string | null { return block.style?.backgroundImage?.mediaId ?? null; }
  setBlockBackgroundImage(block: PageBlock, ids: string[]): void {
    if (!this.canEditStyles()) return;
    const style: PageBlockStyle = { ...(block.style ?? {}), backgroundImage: ids[0] ? { mediaId: ids[0] } : null };
    this.commitBlocks(this.replaceBlockInTree(this.blocks(), block.id, item => ({ ...item, style })));
  }
    blockHidden(block: PageBlock, device: 'mobile'|'tablet'|'desktop'): boolean { return !!block.responsive?.[device]?.hidden; }
  responsiveStyleValue(block: PageBlock, device: 'mobile'|'tablet'|'desktop', key: string): string {
    return String((block.responsive?.[device]?.style as Record<string, unknown> | null | undefined)?.[key] ?? '');
  }
  updateResponsiveStyle(block: PageBlock, device: 'mobile'|'tablet'|'desktop', key: string, value: string): void {
    if (!this.canEditStyles()) return;
    const current = block.responsive?.[device] ?? {};
    const parsed: unknown = ['flexGrow','flexShrink','order'].includes(key) && value !== '' ? Number(value) : value || null;
    const style = { ...(current.style ?? {}), [key]: parsed };
    const responsive = { ...(block.responsive ?? {}), [device]: { ...current, style } };
    this.commitBlocks(this.replaceBlockInTree(this.blocks(), block.id, item => ({ ...item, responsive })));
  }
  responsiveLayoutValue(block: PageBlock, device: 'mobile'|'tablet'|'desktop', key: string): string { return String((block.responsive?.[device]?.layout as Record<string,unknown> | null | undefined)?.[key] ?? ''); }
  updateResponsiveLayout(block: PageBlock, device: 'mobile'|'tablet'|'desktop', key: string, value: string): void {
    if (!this.canEditLayout() || block.type !== 'container') return;
    const current = block.responsive?.[device] ?? {};
    const layout = { ...(current.layout ?? {}), [key]: value || null };
    const responsive = { ...(block.responsive ?? {}), [device]: { ...current, layout } };
    this.commitBlocks(this.replaceBlockInTree(this.blocks(), block.id, item => ({ ...item, responsive })));
  }
  setBlockHidden(block: PageBlock, device: 'mobile'|'tablet'|'desktop', hidden: boolean): void {
    if (!this.canEditLayout()) return;
    const next = { ...(block.responsive ?? {}), [device]: { ...(block.responsive?.[device] ?? {}), hidden } };
    if (hidden && ['mobile','tablet','desktop'].every(key => key === device ? true : !!(next as Record<string, {hidden?:boolean}>)[key]?.hidden)) {
      this.error.set('بلوک باید دست‌کم در یکی از دستگاه‌ها قابل مشاهده باشد.');
      return;
    }
    this.commitBlocks(this.replaceBlockInTree(this.blocks(), block.id, item => ({ ...item, responsive: next })));
  }
  blockLabel(type: string): string { return PAGE_BLOCK_REGISTRY[type]?.label ?? type; }
  openInsert(index: number): void { this.insertIndex.set(index); }
  addBlock(type: string, index = this.blocks().length): void {
    if (!this.canAddBlocks()) return;
    const config = this.config();
    const definition = PAGE_BLOCK_REGISTRY[type];
    if (!config || !config.blockTypes.includes(type) || !definition || this.blockCount() >= config.maxBlocks) return;
    const column = this.selectedColumn();
    if (column) { const parent = this.findBlock(column.blockId); if (parent?.type === 'columns') { this.addColumnChild(parent, column.index, type); return; } }
    const selected = this.selectedBlock();
    if (selected?.type === 'container') { this.addContainerChild(selected, type); return; }
    const block: PageBlock = { id: 'b' + Math.random().toString(36).slice(2, 13), type, props: JSON.parse(JSON.stringify(definition.defaultProps)) as Record<string, unknown> };
    if (selected) {
      const location = this.findBlockLocation(selected.id);
      if (location) {
        if (location.parentId === null) {
          const next = [...this.blocks()]; next.splice(location.index + 1, 0, block); this.commitBlocks(next);
        } else if (location.columnIndex !== null) {
          const parent = this.findBlock(location.parentId);
          if (parent?.type === 'columns') {
            const columns = this.columnsFor(parent).map(item => ({ ...item }));
            const children = [...this.columnBlocks(columns[location.columnIndex])]; children.splice(location.index + 1, 0, block);
            columns[location.columnIndex] = { ...columns[location.columnIndex], blocks: children }; this.updateColumns(parent, columns);
          }
        } else {
          const parent = this.findBlock(location.parentId);
          if (parent?.type === 'container') {
            this.commitBlocks(this.replaceBlockInTree(this.blocks(), parent.id, item => { const children = [...this.containerBlocks(item)]; children.splice(location.index + 1, 0, block); return { ...item, props: { ...item.props, blocks: children } }; }));
          }
        }
        this.selectBlock(block.id); this.insertIndex.set(null); return;
      }
    }
    const next = [...this.blocks()]; next.splice(Math.max(0, Math.min(index, next.length)), 0, block);
    this.commitBlocks(next); this.selectBlock(block.id); this.insertIndex.set(null);
  }
  selectBlock(id: string): void {
    this.selectedColumn.set(null);
    this.selectedBlockId.set(id);
    const block = this.findBlock(id);
    if (block?.type === 'productList') this.loadProductPickerData(block);
  }
  selectColumn(value: { blockId: string; index: number }): void {
    const parent = this.findBlock(value.blockId);
    if (!parent || parent.type !== 'columns' || !this.columnsFor(parent)[value.index]) return;
    this.selectedBlockId.set(parent.id);
    this.selectedColumn.set(value);
  }
  private replaceBlockInTree(items: PageBlock[], id: string, update: (block: PageBlock) => PageBlock): PageBlock[] {
    return items.map(item => {
      if (item.id === id) return update(item);
      const props = { ...item.props };
      if (item.type === 'container') props['blocks'] = this.replaceBlockInTree(this.containerBlocks(item), id, update);
      if (item.type === 'columns') props['columns'] = this.columnsFor(item).map(column => ({ ...column, blocks: this.replaceBlockInTree(this.columnBlocks(column), id, update) }));
      return { ...item, props };
    });
  }
  private findBlock(id: string, items: PageBlock[] = this.blocks()): PageBlock | null {
    for (const block of items) {
      if (block.id === id) return block;
      if (block.type === 'container') {
        const found = this.findBlock(id, this.containerBlocks(block));
        if (found) return found;
      } else if (block.type === 'columns') {
        for (const column of this.columnsFor(block)) {
          const found = this.findBlock(id, this.columnBlocks(column));
          if (found) return found;
        }
      }
    }
    return null;
  }
  updateBlockHtml(id: string, html: string): void {
    this.commitBlocks(this.blocks().map(block => block.id === id ? { ...block, props: { ...block.props, html } } : block));
  }
  updateBlockField(id: string, path: string, value: unknown): void {
    const block = this.findBlock(id);
    if (!block) return;
    const normalized = ['columns', 'count', 'zoom', 'lat', 'lng'].includes(path) && typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    this.commitBlocks(this.replaceBlockInTree(this.blocks(), id, item => ({ ...item, props: this.updateNestedProps(item.props, path, normalized) })));
  }
  linesToArray(value: string): string[] { return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean); }
  selectedBlock(): PageBlock | null { const id = this.selectedBlockId(); return id ? this.findBlock(id) : null; }
  private loadProductPickerData(block: PageBlock): void {
    const mode = String(block.props['mode'] ?? 'latest');
    if (mode === 'featured') {
      this.productsLoading.set(true);
      this.storeApi.getProducts(1, 100).subscribe({
        next: result => { this.productsForSelection.set(result.items); this.productsLoading.set(false); },
        error: error => { this.productsForSelection.set([]); this.productsLoading.set(false); this.error.set(this.errorText(error, 'دریافت محصولات انجام نشد.')); },
      });
    } else if (mode === 'category') {
      this.storeApi.getCategories().subscribe({
        next: categories => this.categoriesForSelection.set(this.flattenCategories(categories)),
        error: error => { this.categoriesForSelection.set([]); this.error.set(this.errorText(error, 'دریافت دسته‌بندی‌ها انجام نشد.')); },
      });
    }
  }
  private flattenCategories(items: StoreCategory[]): StoreCategory[] {
    return items.flatMap(item => [item, ...this.flattenCategories(item.children ?? [])]);
  }
  selectedProductIds(block: PageBlock): number[] {
    const ids = block.props['productIds'];
    return Array.isArray(ids) ? ids.filter((id): id is number => typeof id === 'number' && Number.isInteger(id)) : [];
  }
  toggleProduct(block: PageBlock, id: number, checked: boolean): void {
    const ids = this.selectedProductIds(block);
    const next = checked ? [...ids, id].slice(0, 24) : ids.filter(value => value !== id);
    this.updateField('productIds', next);
  }
  checkedValue(event: Event): boolean { return (event.target as HTMLInputElement).checked; }
  selectedCategoryId(block: PageBlock): number | null {
    const value = block.props['categoryId'];
    return typeof value === 'number' && Number.isInteger(value) ? value : null;
  }
  setCategoryId(value: unknown): void {
    const id = value === null || value === '' ? null : Number(value);
    this.updateField('categoryId', id !== null && Number.isInteger(id) && id > 0 ? id : null);
  }
  blockSummary(block: PageBlock): string { const p = block.props; const text = p['title'] ?? p['caption'] ?? p['size'] ?? ''; return String(text || block.id); }
  allowBlockDrop(event: DragEvent): void { event.preventDefault(); event.stopPropagation(); (event.currentTarget as HTMLElement | null)?.classList.add('page-builder-drop-active'); if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'; }
  startBlockDrag(event: DragEvent, id: string): void { event.dataTransfer?.setData('text/plain', id); if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'; }
  clearBlockDrop(event: DragEvent): void { (event.currentTarget as HTMLElement | null)?.classList.remove('page-builder-drop-active'); }
  dropBlockBefore(event: DragEvent,index: number): void { event.preventDefault(); event.stopPropagation(); this.clearBlockDrop(event); const id = event.dataTransfer?.getData('text/plain'); if (id) this.moveBlockAcrossTree({ sourceId:id,targetBlockId:null,targetColumnIndex:null,targetIndex:index }); }
  dropBlockToRoot(event: DragEvent): void {
    event.preventDefault();
    (event.currentTarget as HTMLElement | null)?.classList.remove('page-builder-drop-active');
    const id = event.dataTransfer?.getData('text/plain');
    if (!id) return;
    this.moveBlockAcrossTree({ sourceId: id, targetBlockId: null, targetColumnIndex: null });
  }
  moveBlockAcrossTree(move: { sourceId: string; targetBlockId: string | null; targetColumnIndex: number | null; targetIndex?: number }): void {
    if (!this.canMoveBlocks()) return;
    if (!move.sourceId || move.sourceId === move.targetBlockId) return;
    const source = this.findBlock(move.sourceId);
    if (!source) return;
    const target = move.targetBlockId ? this.findBlock(move.targetBlockId) : null;
    if (move.targetBlockId && !target) return;
    if (target && this.containsBlock(source, target.id)) return;
    if (target && target.type !== 'container' && target.type !== 'columns') return;
    if (target && !(this.config()?.nestedBlockTypes ?? this.availableBlockTypes()).includes(source.type)) return;
    if (target && !this.canAddNestedBlock(target, source.type)) return;
    const sourceLocation = this.findBlockLocation(move.sourceId);
    if (!sourceLocation) return;
    const childLimit = this.config()?.maxBlocksPerContainer ?? this.config()?.maxChildren ?? 20;
    const sameList = sourceLocation.parentId === move.targetBlockId && sourceLocation.columnIndex === move.targetColumnIndex;
    if (target?.type === 'container' && !sameList && this.containerBlocks(target).length >= childLimit) return;
    if (target?.type === 'columns' && move.targetColumnIndex !== null && !sameList && this.columnBlocks(this.columnsFor(target)[move.targetColumnIndex] ?? {}).length >= childLimit) return;
    const requestedIndex = move.targetIndex ?? Number.MAX_SAFE_INTEGER;
    const insertIndex = sameList && sourceLocation.index < requestedIndex ? Math.max(0, requestedIndex - 1) : requestedIndex;
    const detached = this.detachBlock(this.blocks(), move.sourceId);
    if (!detached.block) return;
    let next = detached.blocks;
    if (!target) {
      const index = Math.max(0, Math.min(insertIndex, next.length));
      next.splice(index, 0, detached.block);
    } else if (target.type === 'container') {
      next = this.replaceBlockInTree(next, target.id, item => {
        const children = [...this.containerBlocks(item)];
        const index = Math.max(0, Math.min(insertIndex, children.length));
        children.splice(index, 0, detached.block!);
        return { ...item, props: { ...item.props, blocks: children } };
      });
    } else {
      const currentTarget = this.findBlock(target.id, next);
      if (!currentTarget) return;
      const columns = this.columnsFor(currentTarget).map(column => ({ ...column }));
      const columnIndex = move.targetColumnIndex;
      if (columnIndex === null || !columns[columnIndex]) return;
      const children = [...this.columnBlocks(columns[columnIndex])];
      const index = Math.max(0, Math.min(insertIndex, children.length));
      children.splice(index, 0, detached.block);
      columns[columnIndex] = { ...columns[columnIndex], blocks: children };
      next = this.replaceBlockInTree(next, target.id, item => ({ ...item, props: { ...item.props, columns } }));
    }
    this.commitBlocks(next);
    this.selectBlock(detached.block.id);
  }
  private findBlockLocation(id: string, items: PageBlock[] = this.blocks(), parentId: string | null = null, columnIndex: number | null = null): { parentId: string | null; columnIndex: number | null; index: number } | null {
    for (let index = 0; index < items.length; index++) {
      const block = items[index];
      if (block.id === id) return { parentId, columnIndex, index };
      if (block.type === 'container') {
        const found = this.findBlockLocation(id, this.containerBlocks(block), block.id, null);
        if (found) return found;
      }
      if (block.type === 'columns') {
        const columns = this.columnsFor(block);
        for (let childColumnIndex = 0; childColumnIndex < columns.length; childColumnIndex++) {
          const found = this.findBlockLocation(id, this.columnBlocks(columns[childColumnIndex]), block.id, childColumnIndex);
          if (found) return found;
        }
      }
    }
    return null;
  }
  private detachBlock(items: PageBlock[], id: string): { blocks: PageBlock[]; block: PageBlock | null } {
    let found: PageBlock | null = null;
    const next = items.filter(item => { if (item.id === id) { found = item; return false; } return true; }).map(item => {
      const props = { ...item.props };
      if (item.type === 'container') { const result = this.detachBlock(this.containerBlocks(item), id); if (result.block) found = result.block; props['blocks'] = result.blocks; }
      if (item.type === 'columns') { props['columns'] = this.columnsFor(item).map(column => { const result = this.detachBlock(this.columnBlocks(column), id); if (result.block) found = result.block; return { ...column, blocks: result.blocks }; }); }
      return { ...item, props };
    });
    return { blocks: next, block: found };
  }
  private containsBlock(block: PageBlock, id: string): boolean {
    if (block.type === 'container' && this.containerBlocks(block).some(child => child.id === id || this.containsBlock(child,id))) return true;
    return block.type === 'columns' && this.columnsFor(block).some(column => this.columnBlocks(column).some(child => child.id === id || this.containsBlock(child,id)));
  }
  applyCanvasResize(value: { id: string; width?: number; height?: number }): void { const block = this.findBlock(value.id); if (!block || !this.canEditStyles() || !this.canEditLayout()) return; if (value.width !== undefined) this.updateBlockSizing(block,'width',value.width + '%'); if (value.height !== undefined) this.updateBlockSizing(block,'height',value.height + 'px'); }
  openBlockImagePicker(id: string): void { const block = this.findBlock(id); if (block && this.hasImage(block.type)) this.imagePickerBlock.set(block); }
  handleCanvasBlockAction(action: { id: string; action: 'duplicate' | 'delete' }): void {
    if (action.action === 'delete' ? !this.canDeleteBlocks() : !this.canAddBlocks()) return;
    const block = this.findBlock(action.id); if (!block) return;
    if (action.action === 'delete') this.removeBlock(action.id, new Event('click'));
    else this.duplicateBlockInTree(action.id);
  }
  private duplicateBlockInTree(id: string): void {
    const block = this.findBlock(id); if (!block || this.blockCount() + this.blockCount([block]) > (this.config()?.maxBlocks ?? 100)) return;
    const copy = this.cloneBlocks([block])[0]; this.rekeyBlockIds(copy);
    const insert = (items: PageBlock[]): PageBlock[] => {
      const result: PageBlock[] = [];
      for (const item of items) { result.push(item); if (item.id === id) result.push(copy); else {
        const props = { ...item.props };
        if (item.type === 'container') props['blocks'] = insert(this.containerBlocks(item));
        if (item.type === 'columns') props['columns'] = this.columnsFor(item).map(column => ({ ...column, blocks: insert(this.columnBlocks(column)) }));
        result[result.length - 1] = { ...item, props };
      } }
      return result;
    };
    this.commitBlocks(insert(this.blocks())); this.selectBlock(copy.id);
  }
  moveBlock(index: number, direction: number, event: Event): void {
    if (!this.canMoveBlocks()) return;
    event.stopPropagation(); const target = index + direction; if (target < 0 || target >= this.blocks().length) return;
    const next = this.cloneBlocks(this.blocks()); moveItemInArray(next, index, target); this.commitBlocks(next);
  }
  private rekeyBlockIds(block: PageBlock, prefix = 'c'): void {
    block.id = prefix + Math.random().toString(36).slice(2, 13);
    const columns = block.props['columns'];
    if (block.type === 'columns' && Array.isArray(columns)) {
      for (const column of columns as Array<Record<string, unknown>>) {
        const children = column['blocks'];
        if (Array.isArray(children)) for (const child of children as PageBlock[]) this.rekeyBlockIds(child, 'c');
      }
    }
    if (block.type === 'container' && Array.isArray(block.props['blocks'])) {
      for (const child of block.props['blocks'] as PageBlock[]) this.rekeyBlockIds(child, 'c');
    }
  }
  duplicateBlock(block: PageBlock, event: Event): void {
    if (!this.canAddBlocks()) return;
    event.stopPropagation(); if (this.blockCount() + this.blockCount([block]) > (this.config()?.maxBlocks ?? 100)) return;
    const copy = this.cloneBlocks([block])[0]; this.rekeyBlockIds(copy, 'b');
    const index = this.blocks().findIndex(item => item.id === block.id);
    this.commitBlocks([...this.blocks().slice(0, index + 1), copy, ...this.blocks().slice(index + 1)]);
    this.selectBlock(copy.id);
  }
  removeBlock(id: string, event: Event): void {
    if (!this.canDeleteBlocks()) return;
    event.stopPropagation();
    const removed = this.findBlock(id);
    const selectedId = this.selectedBlockId();
    const clearSelection = selectedId === id || (!!removed && !!selectedId && this.containsBlock(removed, selectedId));
    const remove = (items: PageBlock[]): PageBlock[] => items.filter(block => block.id !== id).map(block => {
      const props = { ...block.props };
      if (block.type === 'container') props['blocks'] = remove(this.containerBlocks(block));
      if (block.type === 'columns') props['columns'] = this.columnsFor(block).map(column => ({ ...column, blocks: remove(this.columnBlocks(column)) }));
      return { ...block, props };
    });
    this.commitBlocks(remove(this.blocks()));
    if (clearSelection) { this.selectedBlockId.set(null); this.selectedColumn.set(null); }
  }
  updateVisualBlock(updated: PageBlock): void {
    if (this.isLocked()) { const current = this.findBlock(updated.id); if (!current || current.type !== updated.type) return; updated = { ...current, props: updated.props }; }
    const replace = (items: PageBlock[]): PageBlock[] => items.map(item => {
      if (item.id === updated.id) return updated;
      const props = { ...item.props };
      if (Array.isArray(props['blocks'])) props['blocks'] = replace(props['blocks'] as PageBlock[]);
      if (Array.isArray(props['columns'])) props['columns'] = (props['columns'] as Array<Record<string,unknown>>).map(column => ({ ...column, blocks: Array.isArray(column['blocks']) ? replace(column['blocks'] as PageBlock[]) : [] }));
      return { ...item, props };
    });
    this.commitBlocks(replace(this.blocks()));
  }
  fieldsFor(block: PageBlock): BlockFieldSchema[] {
    let fields = PAGE_BLOCK_REGISTRY[block.type]?.fields ?? [];
    if (this.isLocked()) {
      const editable: Record<string,string[]> = {
        hero: ['title','subtitle','button.label','button.url'],
        image: ['caption','linkUrl'],
        imageText: ['button.label','button.url'],
        cta: ['title','text','button.label','button.url'],
        contactInfo: ['title','address','phones','email','workingHours'],
        contactForm: ['title','description','submitLabel','successMessage'],
        faq: ['title','items'],
        gallery: [],
        features: ['title','items'],
        map: ['title','lat','lng','zoom'],
        videoEmbed: ['title','provider','videoId'],
        productList: ['title','count'],
      };
      fields = (editable[block.type] ?? []).flatMap(key => fields.filter(field => field.key === key));
    }
    return fields.map(field => ({
      ...field,
      options: field.key === 'background' ? this.config()?.palette ?? [] : field.options,
      itemFields: field.itemFields?.filter(item => !this.isLocked() || item.key !== 'icon').map(item => item.key === 'icon' ? { ...item, options: this.config()?.icons ?? item.options } : item),
    }));
  }
  readField(block: PageBlock, path: string): unknown { return path.split('.').reduce<unknown>((value,key) => value && typeof value === 'object' ? (value as Record<string,unknown>)[key] : undefined, block.props); }
  updateField(path: string, value: unknown): void {
    const block = this.selectedBlock(); if (!block) return;
    if (this.isLocked() && !this.fieldsFor(block).some(field => field.key === path)) return;
    if (['columns', 'count', 'zoom'].includes(path) && typeof value === 'string') value = Number(value);
    const props = JSON.parse(JSON.stringify(block.props)) as Record<string, unknown>;
    const keys = path.split('.'); let target = props;
    for (const key of keys.slice(0, -1)) { if (!target[key] || typeof target[key] !== 'object') target[key] = {}; target = target[key] as Record<string, unknown>; }
    target[keys[keys.length - 1]] = value; this.replaceSelected(props);
    if (block.type === 'productList' && path === 'mode') { this.productsForSelection.set([]); this.categoriesForSelection.set([]); this.loadProductPickerData({ ...block, props }); }
  }
  linesField(block:PageBlock,path:string):string { const value=this.readField(block,path); return Array.isArray(value)?value.join('\n'):''; }
  updateLinesField(path:string,value:string):void { this.updateField(path,value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)); }
  repeaterItems(block:PageBlock,path:string):Array<Record<string,unknown>> { const value=this.readField(block,path); return Array.isArray(value)?value.filter(item=>item&&typeof item==='object') as Array<Record<string,unknown>>:[]; }
  updateRepeaterItem(path:string,index:number,key:string,value:string):void { const block=this.selectedBlock();if(!block)return;const items=this.repeaterItems(block,path).map(item=>({...item}));if(!items[index])return;items[index][key]=value;this.updateField(path,items); }
  addRepeaterItem(path:string):void { const block=this.selectedBlock();if(!block)return;const field=PAGE_BLOCK_REGISTRY[block.type]?.fields.find(item=>item.key===path);const item:Record<string,unknown>={};for(const itemField of field?.itemFields??[])item[itemField.key]='';this.updateField(path,[...this.repeaterItems(block,path),item]); }
  removeRepeaterItem(path:string,index:number):void { const block=this.selectedBlock();if(!block)return;this.updateField(path,this.repeaterItems(block,path).filter((_,itemIndex)=>itemIndex!==index)); }
  stringValue(block:PageBlock,key:string):string { const value=this.readField(block,key); return typeof value==='string'?value:''; }
  private replaceSelected(props:Record<string,unknown>):void { const id=this.selectedBlockId(); if(!id)return; this.commitBlocks(this.replaceBlockInTree(this.blocks(), id, block => ({ ...block, props }))); }
  hasImage(type:string):boolean { return ['hero','image','imageText','gallery'].includes(type); }
  imageIds(block:PageBlock):string[] {
    if (block.type === 'gallery') return Array.isArray(block.props['images']) ? (block.props['images'] as Array<Record<string,unknown>>).filter(item => typeof item['mediaId'] === 'string').map(item => String(item['mediaId'])) : [];
    const image=block.props['image']; return image&&typeof image==='object'&&'mediaId' in image?[String((image as Record<string,unknown>)['mediaId'])]:[];
  }
  setBlockImages(block:PageBlock,ids:string[]):void {
    const props=JSON.parse(JSON.stringify(block.props)) as Record<string,unknown>;
    if (block.type === 'gallery') props['images'] = ids.map(mediaId => ({ mediaId, alt: '' }));
    else { const old=props['image'] as Record<string,unknown>|null; props['image']=ids[0]?{mediaId:ids[0],alt:old?.['alt']??''}:null; }
    this.commitBlocks(this.replaceBlockInTree(this.blocks(),block.id,item=>({...item,props})));
  }
  imageAlt(block:PageBlock):string { const image=block.props['image']; return image&&typeof image==='object'?String((image as Record<string,unknown>)['alt']??''):''; }
  setImageAlt(block:PageBlock,value:string):void { const props=JSON.parse(JSON.stringify(block.props)) as Record<string,unknown>; const image=props['image'] as Record<string,unknown>|null; if(image)image['alt']=value; this.commitBlocks(this.replaceBlockInTree(this.blocks(),block.id,item=>({...item,props}))); }
  eventValue(event: Event): string { return (event.target as HTMLInputElement | HTMLSelectElement).value; }
  columnsFor(block: PageBlock): Array<Record<string, unknown>> { const value = block.props['columns']; return Array.isArray(value) ? value.filter(item => item && typeof item === 'object') as Array<Record<string, unknown>> : []; }
  columnBlocks(column: Record<string, unknown>): PageBlock[] { const value = column['blocks']; return Array.isArray(value) ? value.filter(item => item && typeof item === 'object') as PageBlock[] : []; }
  columnHtml(child: PageBlock): string { return typeof child.props['html'] === 'string' ? child.props['html'] as string : ''; }
  columnImageIds(child: PageBlock): string[] { const image = child.props['image']; return image && typeof image === 'object' && typeof (image as Record<string, unknown>)['mediaId'] === 'string' ? [String((image as Record<string, unknown>)['mediaId'])] : []; }
  columnImageAlt(child: PageBlock): string { const image = child.props['image']; return image && typeof image === 'object' ? String((image as Record<string, unknown>)['alt'] ?? '') : ''; }
  columnCtaValue(child: PageBlock, path: string): string {
    const value = path.split('.').reduce<unknown>((current, key) => current && typeof current === 'object' ? (current as Record<string, unknown>)[key] : undefined, child.props);
    return typeof value === 'string' ? value : '';
  }
  private updateColumns(block: PageBlock, columns: Array<Record<string, unknown>>): void { this.commitBlocks(this.replaceBlockInTree(this.blocks(), block.id, item => ({ ...item, props: { ...item.props, columns } }))); }
  private updateColumnChild(block: PageBlock, columnIndex: number, childIndex: number, update: (child: PageBlock) => PageBlock): void {
    const columns = this.columnsFor(block).map(item => ({ ...item }));
    if (!columns[columnIndex]) return;
    const children = this.columnBlocks(columns[columnIndex]).map(child => ({ ...child, props: JSON.parse(JSON.stringify(child.props)) as Record<string, unknown> }));
    if (!children[childIndex]) return;
    children[childIndex] = update(children[childIndex]);
    columns[columnIndex] = { ...columns[columnIndex], blocks: children };
    this.updateColumns(block, columns);
  }
  setColumnChildType(block: PageBlock, columnIndex: number, childIndex: number, type: string): void {
    if (!this.canAddBlocks()) return;
    if (!this.nestedBlockTypes().includes(type) || !this.canAddNestedBlock(block, type)) return;
    const definition = PAGE_BLOCK_REGISTRY[type]; if (!definition) return;
    const child: PageBlock = { id: 'c' + Math.random().toString(36).slice(2, 11), type, props: JSON.parse(JSON.stringify(definition.defaultProps)) as Record<string, unknown> };
    this.updateColumnChild(block, columnIndex, childIndex, () => child);
  }
  updateColumnHtml(block: PageBlock, columnIndex: number, childIndex: number, html: string): void {
    this.updateColumnChild(block, columnIndex, childIndex, child => ({ ...child, props: { ...child.props, html } }));
  }
  setColumnImage(block: PageBlock, columnIndex: number, childIndex: number, ids: string[]): void {
    this.updateColumnChild(block, columnIndex, childIndex, child => ({ ...child, props: { ...child.props, image: ids[0] ? { mediaId: ids[0], alt: '' } : null } }));
  }
  updateColumnImageAlt(block: PageBlock, columnIndex: number, childIndex: number, alt: string): void {
    this.updateColumnChild(block, columnIndex, childIndex, child => {
      const image = child.props['image'] && typeof child.props['image'] === 'object' ? child.props['image'] as Record<string, unknown> : null;
      return image ? { ...child, props: { ...child.props, image: { ...image, alt } } } : child;
    });
  }
  updateColumnCta(block: PageBlock, columnIndex: number, childIndex: number, path: string, value: string): void {
    this.updateColumnChild(block, columnIndex, childIndex, child => {
      const props = { ...child.props };
      const keys = path.split('.');
      let target = props;
      for (const key of keys.slice(0, -1)) {
        const nested = target[key];
        if (!nested || typeof nested !== 'object') target[key] = {};
        target = target[key] as Record<string, unknown>;
      }
      target[keys[keys.length - 1]] = value;
      return { ...child, props };
    });
  }
  removeColumnChild(block: PageBlock, columnIndex: number, childIndex: number): void {
    if (!this.canDeleteBlocks()) return;
    const columns = this.columnsFor(block).map(item => ({ ...item }));
    if (!columns[columnIndex]) return;
    columns[columnIndex] = { ...columns[columnIndex], blocks: this.columnBlocks(columns[columnIndex]).filter((_, index) => index !== childIndex) };
    this.updateColumns(block, columns);
  }
  containerBlocks(block: PageBlock): PageBlock[] { const value = block.props['blocks']; return Array.isArray(value) ? value.filter(item => item && typeof item === 'object') as PageBlock[] : []; }
  nestedFields(block: PageBlock): BlockFieldSchema[] { return this.fieldsFor(block).filter(field => field.kind !== 'repeater' && field.kind !== 'lines'); }
  nestedValue(block: PageBlock, path: string): unknown { return this.readField(block,path); }
  private updateNestedProps(props: Record<string,unknown>, path: string, value: unknown): Record<string,unknown> {
    const next = JSON.parse(JSON.stringify(props)) as Record<string,unknown>;
    const keys = path.split('.'); let target = next;
    for (const key of keys.slice(0,-1)) { if (!target[key] || typeof target[key] !== 'object') target[key] = {}; target = target[key] as Record<string,unknown>; }
    target[keys[keys.length-1]] = value;
    return next;
  }
  updateColumnChildField(block: PageBlock, columnIndex: number, childIndex: number, path: string, value: unknown): void {
    this.updateColumnChild(block,columnIndex,childIndex,child => ({ ...child, props: this.updateNestedProps(child.props,path,value) }));
  }
  updateContainerChildField(block: PageBlock, childIndex: number, path: string, value: unknown): void {
    const children = this.containerBlocks(block).map((child,index) => index === childIndex ? { ...child, props: this.updateNestedProps(child.props,path,value) } : child);
    this.commitBlocks(this.replaceBlockInTree(this.blocks(), block.id, item => ({ ...item, props: { ...item.props, blocks: children } })));
  }
  updateContainerChildImage(block: PageBlock, childIndex: number, ids: string[]): void {
    const children = this.containerBlocks(block).map((child,index) => index === childIndex ? { ...child, props: { ...child.props, image: ids[0] ? { mediaId: ids[0], alt: '' } : null } } : child);
    this.commitBlocks(this.replaceBlockInTree(this.blocks(), block.id, item => ({ ...item, props: { ...item.props, blocks: children } })));
  }
  addContainerChild(block: PageBlock, type: string): void {
    if (!this.canAddBlocks()) return;
    const config = this.config();
    if (!(config?.nestedBlockTypes ?? this.availableBlockTypes()).includes(type) || !this.canAddNestedBlock(block, type) || this.containerBlocks(block).length >= (config?.maxBlocksPerContainer ?? config?.maxChildren ?? 20) || this.blockCount() >= (config?.maxBlocks ?? 100)) return;
    const definition = PAGE_BLOCK_REGISTRY[type];
    if (!definition) return;
    const child: PageBlock = { id: 'c' + Math.random().toString(36).slice(2, 11), type, props: JSON.parse(JSON.stringify(definition.defaultProps)) as Record<string, unknown> };
    const replace = (items: PageBlock[]): PageBlock[] => items.map(item => {
      if (item.id === block.id) return { ...item, props: { ...item.props, blocks: [...this.containerBlocks(item), child] } };
      const props = { ...item.props };
      if (item.type === 'container') props['blocks'] = replace(this.containerBlocks(item));
      if (item.type === 'columns') props['columns'] = this.columnsFor(item).map(column => ({ ...column, blocks: replace(this.columnBlocks(column)) }));
      return { ...item, props };
    });
    this.commitBlocks(replace(this.blocks()));
    this.selectBlock(child.id);
  }
  removeContainerChild(block: PageBlock, index: number): void {
    if (!this.canDeleteBlocks()) return;
    this.commitBlocks(this.replaceBlockInTree(this.blocks(), block.id, item => ({ ...item, props: { ...item.props, blocks: this.containerBlocks(item).filter((_, i) => i !== index) } })));
  }
  setColumnSpan(block: PageBlock, index: number, key: 'span'|'tabletSpan'|'mobileSpan', value: unknown): void {
    if (!this.canEditLayout()) return;
    const parsed = value === '' || value === null ? null : Number(value);
    const maxSpan = this.config()?.maxColumnSpan ?? 12;
    if (parsed !== null && (!Number.isInteger(parsed) || parsed < 1 || parsed > maxSpan)) return;
    const columns = this.columnsFor(block).map((column, i) => i === index ? { ...column, [key]: parsed } : column);
    const values = columns.map(column => column[key] as number | null | undefined);
    if (values.some(value => value !== null && value !== undefined) && values.reduce<number>((sum,value) => sum + (value ?? 0),0) > maxSpan) {
      this.error.set('مجموع عرض ستون‌ها نمی‌تواند از ۱۲ بیشتر باشد.');
      return;
    }
    this.updateColumns(block, columns);
  }
  columnStyleValue(column:Record<string,unknown>,key:'background'|'textColor'|'radius'):string { const style=column['style']; return style && typeof style==='object' ? String((style as Record<string,unknown>)[key] ?? 'none') : 'none'; }
  updateColumnStyle(block: PageBlock,index:number,key:'background'|'textColor'|'radius',value:string):void {
    if (!this.canEditStyles()) return;
    const columns=this.columnsFor(block).map((column,i)=>i===index?{...column,style:{...((column['style']&&typeof column['style']==='object')?column['style'] as Record<string,unknown>:{}),[key]:value||null}}:column);
    this.updateColumns(block,columns);
  }
  addColumn(block: PageBlock): void {
    if (!this.canEditLayout()) return;
    const config = this.config();
    const columns = this.columnsFor(block); if (columns.length >= (config?.maxColumns ?? 4) || this.blockCount() >= (config?.maxBlocks ?? 100)) return;
    const id = 'c' + Math.random().toString(36).slice(2, 11);
    this.updateColumns(block, [...columns, { blocks: [{ id, type: 'richText', props: { html: '<p>محتوای ستون جدید</p>' } }] }]);
  }
  addColumnChild(block: PageBlock, columnIndex: number, type: string): void {
    if (!this.canAddBlocks()) return;
    const config = this.config();
    if (!(config?.nestedBlockTypes ?? this.availableBlockTypes()).includes(type) || !this.canAddNestedBlock(block, type) || this.blockCount() >= (config?.maxBlocks ?? 100)) return;
    const definition = PAGE_BLOCK_REGISTRY[type];
    const columns = this.columnsFor(block).map(column => ({ ...column }));
    if (!definition || !columns[columnIndex]) return;
    const children = this.columnBlocks(columns[columnIndex]);
    if (children.length >= (config?.maxBlocksPerColumn ?? config?.maxBlocksPerContainer ?? config?.maxChildren ?? 20)) return;
    const child: PageBlock = { id: 'c' + Math.random().toString(36).slice(2, 11), type, props: JSON.parse(JSON.stringify(definition.defaultProps)) as Record<string, unknown> };
    columns[columnIndex] = { ...columns[columnIndex], blocks: [...children, child] };
    this.updateColumns(block, columns);
    this.selectBlock(child.id);
  }
  removeColumn(block: PageBlock, index: number): void {
    if (!this.canEditLayout() || !this.canDeleteBlocks()) return;
    const columns = this.columnsFor(block); if (columns.length <= (this.config()?.minColumns ?? 2)) return;
    this.updateColumns(block, columns.filter((_, itemIndex) => itemIndex !== index));
    const selected = this.selectedColumn(); if (selected?.blockId === block.id && selected.index === index) this.selectedColumn.set(null); else if (selected?.blockId === block.id && selected.index > index) this.selectedColumn.set({ ...selected, index: selected.index - 1 });
  }
  enterPreview(): void {
    if (this.previewLoading()) return;
    this.previewMode.set(true);
    this.previewContent.set(null);
    this.previewLoading.set(true);
    this.error.set('');
    this.api.preview(this.requestBody()).subscribe({
      next: page => { this.previewContent.set(page.content); this.previewLoading.set(false); },
      error: error => { this.previewLoading.set(false); this.previewMode.set(false); this.error.set(this.errorText(error, 'پیش‌نمایش صفحه از سرور دریافت نشد.')); },
    });
  }
  exitPreview(): void { this.previewMode.set(false); this.previewContent.set(null); }
  startRootBlockDrag(event: DragEvent, id: string): void { if (!this.canMoveBlocks()) { event.preventDefault(); return; } event.stopPropagation(); event.dataTransfer?.setData('text/plain', id); if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'; }
  private requestBody():SavePageRequest { return {title:this.title().trim(),slug:this.slug().trim()||null,seoTitle:this.seoTitle().trim()||null,seoDescription:this.seoDescription().trim()||null,ogImageMediaId:this.ogImageId(),showInHeader:this.showInHeader(),showInFooter:this.showInFooter(),menuOrder:this.menuOrder(),content:{version:1,settings:this.pageSettings(),blocks:this.blocks().map(block=>({...block,props:this.stripMediaUrls(block.props) as Record<string,unknown>}))}}; }
  private stripMediaUrls(value:unknown):unknown { if(Array.isArray(value))return value.map(item=>this.stripMediaUrls(item)); if(value&&typeof value==='object'){const source=value as Record<string,unknown>;const result:Record<string,unknown>={};for(const [key,item] of Object.entries(source)){if(key==='url'&&'mediaId' in source)continue;result[key]=this.stripMediaUrls(item);}return result;}return value; }
  savePage(silent = false): void {
    if (this.busy() || !this.canManage() || (!this.canEditContent() && !this.canEditSeo()) || (!this.isLocked() && !this.title().trim())) return;
    this.busy.set(true); this.error.set('');
    const id = this.pageId();
    const detail = this.currentDetails();
    const request = this.requestBody();
    if (id && detail && this.isLocked()) {
      if (!this.canEditSeo()) { this.busy.set(false); return; }
      this.api.saveLockedContent(id, { rowVersion: detail.rowVersion, seoTitle: request.seoTitle, seoDescription: request.seoDescription, ogImageMediaId: request.ogImageMediaId, content: detail.content }).subscribe({
        next: updated => {
          this.busy.set(false);
          this.currentDetails.set(updated);
          this.seoTitle.set(updated.seoTitle ?? '');
          this.seoDescription.set(updated.seoDescription ?? '');
          this.ogImageId.set(updated.ogImageMediaId);
          this.dirty.set(false);
          this.notice.set('تنظیمات سئو ذخیره شد.');
          this.error.set('');
        },
        error: error => { this.busy.set(false); this.error.set(this.errorText(error, 'ذخیره تنظیمات سئو انجام نشد.')); },
      });
      return;
    }
    const operation = id && detail ? this.api.edit(id, { ...request, rowVersion: detail.rowVersion }) : this.api.create(request);
    operation.subscribe({
      next: detail => {
        this.busy.set(false); this.pageId.set(detail.id); this.currentDetails.set(detail); this.editing.set(true);
        const unchanged = JSON.stringify(this.requestBody()) === JSON.stringify(request);
        if (unchanged) {
          this.blocks.set(detail.content.blocks); this.dirty.set(false); this.resetHistory();
          this.notice.set(silent ? 'پیش‌نویس به‌صورت خودکار ذخیره شد.' : 'صفحه با موفقیت ذخیره شد.');
        } else {
          this.dirty.set(true); this.notice.set('تغییرات جدیدتر باقی مانده‌اند و دوباره ذخیره می‌شوند.'); this.autoSaveChanges.next();
        }
        this.error.set('');
      },
      error: error => { this.busy.set(false); this.error.set(this.errorText(error, 'ذخیره صفحه انجام نشد.')); },
    });
  }
  publishCurrent():void { const detail=this.currentDetails();if(!detail||this.busy()||this.dirty())return;this.busy.set(true);this.api.publish(detail.id,detail.rowVersion).subscribe({next:updated=>{this.busy.set(false);this.currentDetails.set(updated);this.error.set('');this.notice.set('صفحه منتشر شد.');},error:error=>{this.busy.set(false);this.error.set(this.errorText(error,'انتشار صفحه انجام نشد.'));}}); }
  changeStatus(id:number,publish:boolean):void { if(!this.canManage()||this.busy())return;this.busy.set(true);this.api.getById(id).subscribe({next:detail=>{const operation=publish?this.api.publish(id,detail.rowVersion):this.api.unpublish(id,detail.rowVersion);operation.subscribe({next:updated=>{this.busy.set(false);if(this.editing()&&this.pageId()===id)this.currentDetails.set(updated);this.loadPages();},error:error=>{this.busy.set(false);this.error.set(this.errorText(error,'تغییر وضعیت صفحه انجام نشد.'));}});},error:error=>{this.busy.set(false);this.error.set(this.errorText(error,'دریافت اطلاعات صفحه انجام نشد.'));}}); }
  private errorText(error:unknown,fallback:string):string { if(error instanceof HttpErrorResponse){if(error.status===403)return 'مجوز مشاهده یا مدیریت صفحات را ندارید.';if(error.status===409)return error.error?.detail??'صفحه هم‌زمان تغییر کرده است؛ دوباره دریافت و ویرایش کنید.';const message=error.error?.detail??error.error?.message??error.error?.title;if(typeof message==='string')return message;if(error.status===0)return 'ارتباط با سرور برقرار نشد.';}return fallback; }
}
