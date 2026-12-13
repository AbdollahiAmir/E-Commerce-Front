import { HttpErrorResponse } from '@angular/common/http';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { OverlayModule } from '@angular/cdk/overlay';
import { DestroyRef, Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, Subject } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { PagesApiService } from '../../core/pages/pages-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { PageBlock, PageConfig, PageDetails, PageListItem, PageStatus, SavePageRequest } from '../../core/pages/pages.models';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { BlogRichTextEditorComponent } from '../blog/blog-rich-text-editor.component';
import { PAGE_BLOCK_REGISTRY, BlockFieldSchema } from './page-blocks.registry';
import { PublicPageBlockComponent } from '../../../../../storefront/src/app/features/storefront/public-page.component';

@Component({
  selector: 'app-page-builder-page',
  imports: [FormsModule, MediaCenterComponent, BlogRichTextEditorComponent, PublicPageBlockComponent, CdkDropList, CdkDrag, CdkDragHandle, OverlayModule],
  template: `
    @if (!editing()) {
      <section class="space-y-6" dir="rtl">
        <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p class="text-sm font-semibold text-indigo-600">مدیریت محتوا</p><h1 class="mt-2 text-2xl font-bold text-slate-900">صفحه‌ساز</h1><p class="mt-2 text-sm text-slate-500">صفحات مستقل فروشگاه را بسازید، ویرایش کنید و منتشر کنید.</p></div>
          @if (canManage()) { <button type="button" (click)="startCreate()" class="h-11 rounded-lg bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700">ایجاد صفحه جدید</button> }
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
              @for (page of pages(); track page.id) { <tr><td class="px-5 py-4 text-sm font-semibold text-slate-800">{{ page.title }}</td><td class="px-4 py-4 text-xs text-slate-500" dir="ltr">/{{ page.slug }}</td><td class="px-4 py-4"><span [class]="page.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="rounded-md px-2.5 py-1 text-xs font-semibold">{{ page.status === 'published' ? 'منتشرشده' : 'پیش‌نویس' }}</span></td><td class="px-5 py-4"><div class="flex flex-wrap gap-2">@if (canManage()) { <button type="button" (click)="editPage(page)" [disabled]="busy()" class="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold">ویرایش</button> }@if (canManage()) { @if (page.status === 'published') { <button type="button" (click)="changeStatus(page.id, false)" [disabled]="busy()" class="rounded-md border border-amber-200 px-3 py-2 text-xs text-amber-700">لغو انتشار</button> } @else { <button type="button" (click)="changeStatus(page.id, true)" [disabled]="busy()" class="rounded-md border border-emerald-200 px-3 py-2 text-xs text-emerald-700">انتشار</button> } <button type="button" (click)="requestDelete(page)" [disabled]="busy()" class="rounded-md border border-rose-200 px-3 py-2 text-xs text-rose-600">{{ deleteId() === page.id ? 'تأیید حذف' : 'حذف' }}</button> }</div></td></tr> }
            </tbody></table></div>
            <div class="grid gap-3 p-3 md:hidden">@for (page of pages(); track page.id) { <article class="rounded-lg border border-slate-200 p-4"><div class="flex items-start justify-between gap-3"><h3 class="font-semibold text-slate-800">{{ page.title }}</h3><span [class]="page.status === 'published' ? 'text-emerald-700' : 'text-slate-500'" class="shrink-0 text-xs">{{ page.status === 'published' ? 'منتشرشده' : 'پیش‌نویس' }}</span></div><p class="mt-2 text-xs text-slate-500" dir="ltr">/{{ page.slug }}</p><div class="mt-3 flex flex-wrap gap-2">@if (canManage()) { <button type="button" (click)="editPage(page)" class="rounded-md border border-slate-200 px-3 py-2 text-xs">ویرایش</button> }@if (canManage()) { <button type="button" (click)="changeStatus(page.id, page.status !== 'published')" class="rounded-md border border-slate-200 px-3 py-2 text-xs">{{ page.status === 'published' ? 'لغو انتشار' : 'انتشار' }}</button><button type="button" (click)="requestDelete(page)" class="rounded-md border border-rose-200 px-3 py-2 text-xs text-rose-600">{{ deleteId() === page.id ? 'تأیید حذف' : 'حذف' }}</button> }</div></article> }</div>
            <footer class="flex items-center justify-between border-t border-slate-100 px-5 py-3"><span class="text-xs text-slate-500">صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage() <= 1 || loading()" class="rounded-md border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">قبلی</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage() >= totalPages() || loading()" class="rounded-md border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">بعدی</button></div></footer>
          } @else { <div class="p-10 text-center"><p class="font-semibold text-slate-700">هنوز صفحه‌ای ساخته نشده است.</p><p class="mt-2 text-sm text-slate-500">با ایجاد صفحه جدید می‌توانید محتوای دلخواه را با بلوک‌ها بچینید.</p></div> }
        </section>
      </section>
    } @else {
      <section class="space-y-5" dir="rtl">
        <header class="flex flex-wrap items-center justify-between gap-3"><div><button type="button" (click)="closeEditor()" class="mb-2 text-xs font-semibold text-indigo-600">← بازگشت به صفحات</button><h1 class="text-2xl font-bold text-slate-900">{{ pageId() ? 'ویرایش صفحه' : 'ایجاد صفحه' }}</h1><p class="mt-1 text-sm text-slate-500">بلوک‌ها را اضافه و مرتب کنید و پیش‌نمایش چیدمان را ببینید.</p></div><div class="flex flex-wrap items-center gap-2">
          <button type="button" (click)="undo()" [disabled]="!canUndo() || busy()" aria-label="واگرد" class="h-10 rounded-lg border border-slate-200 px-3 text-xs font-semibold disabled:opacity-40">واگرد</button>
          <button type="button" (click)="redo()" [disabled]="!canRedo() || busy()" aria-label="از نو" class="h-10 rounded-lg border border-slate-200 px-3 text-xs font-semibold disabled:opacity-40">از نو</button>
          <button type="button" (click)="previewMode.update(value => !value)" class="h-10 rounded-lg border border-slate-200 px-4 text-xs font-semibold">{{ previewMode() ? 'بازگشت به ویرایش' : 'پیش‌نمایش' }}</button>
          @if (previewMode()) {
            <div class="flex items-center gap-1 rounded-lg border border-slate-200 p-1" aria-label="اندازه پیش‌نمایش">
              <button type="button" (click)="previewDevice.set('desktop')" [attr.aria-pressed]="previewDevice() === 'desktop'" class="rounded-md px-2 py-2 text-xs" [class.bg-indigo-50]="previewDevice() === 'desktop'">دسکتاپ</button>
              <button type="button" (click)="previewDevice.set('tablet')" [attr.aria-pressed]="previewDevice() === 'tablet'" class="rounded-md px-2 py-2 text-xs" [class.bg-indigo-50]="previewDevice() === 'tablet'">تبلت</button>
              <button type="button" (click)="previewDevice.set('mobile')" [attr.aria-pressed]="previewDevice() === 'mobile'" class="rounded-md px-2 py-2 text-xs" [class.bg-indigo-50]="previewDevice() === 'mobile'">موبایل</button>
            </div>
          }
          @if (dirty()) { <span role="status" class="text-xs text-amber-700">تغییرات ذخیره‌نشده</span> }@if (pageId() && currentDetails()?.status === 'published' && canManage()) { <button type="button" (click)="changeStatus(pageId()!, false)" [disabled]="busy()" class="h-10 rounded-lg border border-amber-200 px-4 text-xs font-semibold text-amber-700">لغو انتشار</button> }<button type="button" (click)="savePage()" [disabled]="busy() || !title().trim() || !canManage()" class="h-10 rounded-lg bg-indigo-600 px-5 text-xs font-bold text-white disabled:opacity-40">{{ busy() ? 'در حال ذخیره...' : 'ذخیره پیش‌نویس' }}</button>@if (pageId() && currentDetails()?.status !== 'published' && canManage()) { <button type="button" (click)="publishCurrent()" [disabled]="busy() || dirty()" title="برای انتشار، ابتدا تغییرات را ذخیره کنید." class="h-10 rounded-lg border border-emerald-200 px-4 text-xs font-semibold text-emerald-700 disabled:opacity-40">انتشار صفحه</button> }</div></header>
        @if (error()) { <p role="alert" class="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{{ error() }}</p> }
        @if (notice()) { <p role="status" class="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{{ notice() }}</p> }
        @if (config()) { <p class="text-xs text-slate-500">حداکثر {{ config()!.maxBlocks }} بلوک و {{ (config()!.maxContentBytes / 1024).toFixed(0) }} کیلوبایت محتوا مجاز است؛ اعتبارسنجی نهایی با سرور انجام می‌شود.</p> }
        <div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div class="min-w-0 space-y-4">
            <section class="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
              <label class="text-xs font-semibold text-slate-600">عنوان صفحه<input [ngModel]="title()" (ngModelChange)="title.set($event); markDirty()" maxlength="150" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
              <label class="text-xs font-semibold text-slate-600">نشانی (Slug)<input [ngModel]="slug()" (ngModelChange)="slug.set($event); markDirty()" maxlength="100" dir="ltr" placeholder="about-us" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
              <label class="text-xs font-semibold text-slate-600">عنوان سئو<input [ngModel]="seoTitle()" (ngModelChange)="seoTitle.set($event); markDirty()" maxlength="200" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
              <label class="text-xs font-semibold text-slate-600">توضیحات سئو<input [ngModel]="seoDescription()" (ngModelChange)="seoDescription.set($event); markDirty()" maxlength="320" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
              <label class="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" [ngModel]="showInHeader()" (ngModelChange)="showInHeader.set($event); markDirty()" class="size-4 accent-indigo-600"> نمایش در منوی سربرگ</label>
              <label class="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" [ngModel]="showInFooter()" (ngModelChange)="showInFooter.set($event); markDirty()" class="size-4 accent-indigo-600"> نمایش در منوی فوتر</label>
              <label class="text-xs font-semibold text-slate-600">ترتیب نمایش در منو<input type="number" min="0" [ngModel]="menuOrder()" (ngModelChange)="setMenuOrder($event)" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
              <div class="sm:col-span-2"><app-media-center label="تصویر شبکه‌های اجتماعی (اختیاری)" [selectedIds]="ogImageId() ? [ogImageId()!] : []" (selectedIdsChange)="ogImageId.set($event[0] ?? null); markDirty()" /></div>
            </section>
            @if (previewMode()) {
              <section class="overflow-x-auto rounded-xl border border-slate-200 bg-slate-100 p-3 sm:p-5">
                <div class="mx-auto min-h-96 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6" [style.max-width.px]="previewWidth()" [style.width]="'100%'">
                  <h1 class="mb-6 text-3xl font-extrabold text-slate-900">{{ title() }}</h1>
                  <div class="space-y-6">@for (block of blocks(); track block.id) { <app-public-page-block [block]="block" [preview]="true" /> }</div>
                </div>
              </section>
            } @else {
            <section class="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
              <div class="mb-3 flex items-center justify-between"><h2 class="font-bold text-slate-800">چیدمان صفحه</h2><span class="text-xs text-slate-500">{{ blocks().length }} بلوک</span></div>
              @if (blocks().length) { <div cdkDropList [cdkDropListData]="blocks()" (cdkDropListDropped)="dropBlock($event)" class="space-y-3">@for (block of blocks(); track block.id; let i = $index) { <article cdkDrag [cdkDragDisabled]="previewMode()" (click)="selectedBlockId.set(block.id)" [class]="selectedBlockId() === block.id ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-slate-200'" class="cursor-pointer rounded-lg border bg-white p-4 transition"><div class="flex items-center justify-between gap-3"><div class="flex min-w-0 items-center gap-3"><button type="button" cdkDragHandle (click)="$event.stopPropagation()" aria-label="گرفتن و جابه‌جایی بلوک" title="برای جابه‌جایی بکشید" class="flex size-8 shrink-0 cursor-grab items-center justify-center rounded-md border border-slate-200 text-lg text-slate-500 active:cursor-grabbing">⠿</button><span class="flex size-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-600">{{ i + 1 }}</span><div class="min-w-0"><p class="text-sm font-bold text-slate-800">{{ blockLabel(block.type) }}</p><p class="mt-1 truncate text-xs text-slate-400">{{ blockSummary(block) }}</p></div></div><div class="flex shrink-0 gap-1"><button type="button" (click)="moveBlock(i,-1,$event)" [disabled]="i===0" aria-label="انتقال به بالا" class="size-8 rounded-md border border-slate-200 text-xs disabled:opacity-30">↑</button><button type="button" (click)="moveBlock(i,1,$event)" [disabled]="i===blocks().length-1" aria-label="انتقال به پایین" class="size-8 rounded-md border border-slate-200 text-xs disabled:opacity-30">↓</button><button type="button" (click)="duplicateBlock(block,$event)" aria-label="تکثیر بلوک" class="size-8 rounded-md border border-slate-200 text-xs">⧉</button><button type="button" (click)="removeBlock(block.id,$event)" aria-label="حذف بلوک" class="size-8 rounded-md border border-rose-200 text-xs text-rose-600">×</button></div></div></article>
                  @if (i < blocks().length - 1) {
                    <div class="flex justify-center">
                      <button type="button" cdkOverlayOrigin #insertOrigin="cdkOverlayOrigin" (click)="openInsert(i + 1)" aria-label="افزودن بلوک در این جایگاه" class="flex size-7 items-center justify-center rounded-full border border-dashed border-slate-300 text-sm text-slate-500 hover:border-indigo-400 hover:text-indigo-700">+</button>
                      <ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="insertOrigin" [cdkConnectedOverlayOpen]="insertIndex() === i + 1" (overlayOutsideClick)="insertIndex.set(null)">
                        <div class="grid w-64 grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">@for (type of availableBlockTypes(); track type) { <button type="button" (click)="addBlock(type, i + 1)" class="rounded-lg border border-slate-200 px-2 py-3 text-xs font-semibold hover:border-indigo-300 hover:bg-indigo-50">{{ blockLabel(type) }}</button> }</div>
                      </ng-template>
                    </div>
                  }
                } </div> } @else { <div class="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">برای شروع، از دکمه افزودن بلوک استفاده کنید.</div> }
              <div class="mt-4 flex justify-center border-t border-slate-200 pt-4">
                <button type="button" cdkOverlayOrigin #endInsertOrigin="cdkOverlayOrigin" (click)="openInsert(blocks().length)" class="h-10 rounded-lg border border-dashed border-indigo-300 px-5 text-xs font-bold text-indigo-700 hover:bg-indigo-50">افزودن بلوک +</button>
                <ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="endInsertOrigin" [cdkConnectedOverlayOpen]="insertIndex() === blocks().length" (overlayOutsideClick)="insertIndex.set(null)">
                  <div class="grid w-64 grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">@for (type of availableBlockTypes(); track type) { <button type="button" (click)="addBlock(type, blocks().length)" class="rounded-lg border border-slate-200 px-2 py-3 text-xs font-semibold hover:border-indigo-300 hover:bg-indigo-50">{{ blockLabel(type) }}</button> }</div>
                </ng-template>
              </div>
            </section>
            }
          </div>
          <aside class="space-y-4 xl:sticky xl:top-24">
            <section class="rounded-xl border border-slate-200 bg-white p-4">
              <h2 class="mb-4 font-bold text-slate-800">تنظیمات بلوک</h2>
              @if (selectedBlock(); as block) {
                <p class="mb-4 text-sm font-semibold text-indigo-700">{{ blockLabel(block.type) }}</p>
                @if (block.type === 'richText' || block.type === 'imageText') {
                  <app-blog-rich-text-editor [compact]="true" [value]="stringValue(block,'html')" (valueChange)="updateField('html',$event)" />
                }
                @if (block.type === 'columns') {
                  <div class="mb-4 space-y-3">
                    <p class="text-xs leading-6 text-slate-500">هر ستون می‌تواند متن، تصویر یا فراخوان اقدام داشته باشد.</p>
                    @for (column of columnsFor(block); track $index; let columnIndex = $index) {
                      <section class="space-y-3 rounded-lg border border-slate-200 p-3">
                        <div class="flex items-center justify-between"><span class="text-xs font-bold text-slate-700">ستون {{ (columnIndex + 1).toLocaleString('fa-IR') }}</span><button type="button" (click)="removeColumn(block,columnIndex)" [disabled]="columnsFor(block).length <= 2" class="text-xs text-rose-600 disabled:opacity-30">حذف ستون</button></div>
                        <select [value]="columnChildType(column)" (change)="setColumnType(block,columnIndex,eventValue($event))" aria-label="نوع محتوای ستون" class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm">
                          <option value="richText">متن غنی</option><option value="image">تصویر</option><option value="cta">فراخوان اقدام</option>
                        </select>
                        @if (columnChild(column); as child) {
                          @if (child.type === 'richText') { <app-blog-rich-text-editor [compact]="true" [value]="columnHtml(column)" (valueChange)="updateColumnHtml(block,columnIndex,$event)" /> }
                          @else if (child.type === 'image') { <app-media-center label="تصویر ستون" [selectedIds]="columnImageIds(column)" (selectedIdsChange)="setColumnImage(block,columnIndex,$event)" /> }
                          @else {
                            <label class="block text-xs font-semibold text-slate-600">عنوان دکمه<input [value]="columnCtaValue(column,'label')" (input)="updateColumnCta(block,columnIndex,'label',eventValue($event))" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
                            <label class="block text-xs font-semibold text-slate-600">نشانی دکمه<input [value]="columnCtaValue(column,'url')" (input)="updateColumnCta(block,columnIndex,'url',eventValue($event))" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
                          }
                        }
                      </section>
                    }
                    <button type="button" (click)="addColumn(block)" [disabled]="columnsFor(block).length >= 4" class="rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 disabled:opacity-40">افزودن ستون +</button>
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
              } @else { <p class="text-sm leading-7 text-slate-500">برای ویرایش، یک بلوک را از چیدمان انتخاب کنید.</p> }
            </section>
            @if (config()) { <section class="rounded-xl border border-slate-200 bg-white p-4"><h3 class="text-xs font-bold text-slate-700">راهنمای تنظیمات</h3><p class="mt-2 text-xs leading-6 text-slate-500">رنگ‌ها و کلاس‌های مجاز از تنظیمات بک‌اند دریافت می‌شوند. فهرست رنگ‌ها: {{ config()!.palette.join('، ') }}.</p><p class="mt-1 text-xs leading-6 text-slate-500">مقادیر نامعتبر هنگام ذخیره توسط سرور رد می‌شوند.</p></section> }
          </aside>
        </div>
      </section>
    }
  `,
})
export class PageBuilderPage implements OnInit {
  private readonly api = inject(PagesApiService);
  private readonly auth = inject(AuthService);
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
  readonly selectedBlockId = signal<string | null>(null);
  readonly deleteId = signal<number | null>(null);
  readonly busy = signal(false);
  readonly canManage = computed(() => this.auth.hasPermission('pages.manage'));
  readonly previewMode = signal(false);
  readonly previewDevice = signal<'desktop' | 'tablet' | 'mobile'>('desktop');
  readonly insertIndex = signal<number | null>(null);
  readonly dirty = signal(false);
  private readonly history = signal<PageBlock[][]>([]);
  private readonly future = signal<PageBlock[][]>([]);
  readonly canUndo = computed(() => this.history().length > 0);
  readonly canRedo = computed(() => this.future().length > 0);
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
    this.ogImageId.set(null); this.showInHeader.set(false); this.showInFooter.set(false); this.menuOrder.set(0); this.blocks.set([]); this.selectedBlockId.set(null); this.error.set(''); this.notice.set(''); this.dirty.set(false); this.resetHistory(); this.previewMode.set(false); this.editing.set(true);
  }
  editPage(page: PageListItem): void {
    this.busy.set(true); this.error.set('');
    this.api.getById(page.id).subscribe({
      next: detail => { this.busy.set(false); this.pageId.set(detail.id); this.currentDetails.set(detail); this.title.set(detail.title); this.slug.set(detail.slug); this.seoTitle.set(detail.seoTitle ?? ''); this.seoDescription.set(detail.seoDescription ?? ''); this.ogImageId.set(detail.ogImageMediaId); this.showInHeader.set(detail.showInHeader); this.showInFooter.set(detail.showInFooter); this.menuOrder.set(detail.menuOrder); this.blocks.set(detail.content?.blocks ?? []); this.selectedBlockId.set(null); this.dirty.set(false); this.resetHistory(); this.previewMode.set(false); this.editing.set(true); },
      error: error => { this.busy.set(false); this.error.set(this.errorText(error, 'دریافت صفحه انجام نشد.')); },
    });
  }
  closeEditor(): void {
    if (this.busy()) return;
    if (this.dirty() && !window.confirm('تغییرات ذخیره‌نشده دارید. بدون ذخیره از صفحه خارج می‌شوید؟')) return;
    this.editing.set(false); this.loadPages();
  }
  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(event: BeforeUnloadEvent): void {
    if (!this.dirty()) return;
    event.preventDefault();
    event.returnValue = '';
  }
  previewWidth(): number { return this.previewDevice() === 'mobile' ? 390 : this.previewDevice() === 'tablet' ? 768 : 1280; }
  private cloneBlocks(value: PageBlock[]): PageBlock[] { return JSON.parse(JSON.stringify(value)) as PageBlock[]; }
  private resetHistory(): void { this.history.set([]); this.future.set([]); }
  private commitBlocks(next: PageBlock[]): void {
    const current = this.blocks();
    if (JSON.stringify(current) === JSON.stringify(next)) return;
    this.history.update(items => [...items, this.cloneBlocks(current)].slice(-50));
    this.future.set([]);
    this.blocks.set(next);
    this.markDirty();
  }
  setMenuOrder(value: unknown): void { const parsed = Number(value); this.menuOrder.set(Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : 0); this.markDirty(); }
  markDirty(): void {
    this.dirty.set(true);
    this.notice.set('تغییرات ذخیره نشده‌اند.');
    this.autoSaveChanges.next();
  }
  undo(): void {
    const previous = this.history();
    if (!previous.length) return;
    this.future.update(items => [...items, this.cloneBlocks(this.blocks())].slice(-50));
    this.history.set(previous.slice(0, -1));
    this.blocks.set(this.cloneBlocks(previous[previous.length - 1]));
    this.markDirty();
  }
  redo(): void {
    const next = this.future();
    if (!next.length) return;
    this.history.update(items => [...items, this.cloneBlocks(this.blocks())].slice(-50));
    this.future.set(next.slice(0, -1));
    this.blocks.set(this.cloneBlocks(next[next.length - 1]));
    this.markDirty();
  }
  dropBlock(event: CdkDragDrop<PageBlock[]>): void {
    if (event.previousIndex === event.currentIndex) return;
    const next = this.cloneBlocks(this.blocks());
    moveItemInArray(next, event.previousIndex, event.currentIndex);
    this.commitBlocks(next);
  }
  availableBlockTypes(): string[] { const supported = this.config()?.blockTypes ?? Object.keys(PAGE_BLOCK_REGISTRY); return supported.filter(type => !!PAGE_BLOCK_REGISTRY[type]); }
  blockLabel(type: string): string { return PAGE_BLOCK_REGISTRY[type]?.label ?? type; }
  openInsert(index: number): void { this.insertIndex.set(index); }
  addBlock(type: string, index = this.blocks().length): void {
    const definition = PAGE_BLOCK_REGISTRY[type]; if (!definition || this.blocks().length >= (this.config()?.maxBlocks ?? 100)) return;
    const block: PageBlock = { id: 'b' + Math.random().toString(36).slice(2, 13), type, props: JSON.parse(JSON.stringify(definition.defaultProps)) as Record<string, unknown> };
    const next = [...this.blocks()]; next.splice(Math.max(0, Math.min(index, next.length)), 0, block);
    this.commitBlocks(next); this.selectedBlockId.set(block.id); this.insertIndex.set(null);
  }
  selectedBlock(): PageBlock | null { return this.blocks().find(block => block.id === this.selectedBlockId()) ?? null; }
  blockSummary(block: PageBlock): string { const p = block.props; const text = p['title'] ?? p['caption'] ?? p['size'] ?? ''; return String(text || block.id); }
  moveBlock(index: number, direction: number, event: Event): void {
    event.stopPropagation(); const target = index + direction; if (target < 0 || target >= this.blocks().length) return;
    const next = this.cloneBlocks(this.blocks()); moveItemInArray(next, index, target); this.commitBlocks(next);
  }
  duplicateBlock(block:PageBlock,event:Event):void { event.stopPropagation();if(this.blocks().length >= (this.config()?.maxBlocks ?? 100))return;const copy=JSON.parse(JSON.stringify(block)) as PageBlock;copy.id='b'+Math.random().toString(36).slice(2,13);const index=this.blocks().findIndex(item=>item.id===block.id);this.commitBlocks([...this.blocks().slice(0,index+1),copy,...this.blocks().slice(index+1)]);this.selectedBlockId.set(copy.id); }
  removeBlock(id: string, event: Event): void { event.stopPropagation(); this.commitBlocks(this.blocks().filter(block => block.id !== id)); if (this.selectedBlockId() === id) this.selectedBlockId.set(null); }
  fieldsFor(block: PageBlock): BlockFieldSchema[] {
    const fields = PAGE_BLOCK_REGISTRY[block.type]?.fields ?? [];
    return fields.map(field => ({
      ...field,
      options: field.key === 'background' ? this.config()?.palette ?? [] : field.options,
      itemFields: field.itemFields?.map(item => item.key === 'icon' ? { ...item, options: this.config()?.icons ?? item.options } : item),
    }));
  }
  readField(block: PageBlock, path: string): unknown { return path.split('.').reduce<unknown>((value,key) => value && typeof value === 'object' ? (value as Record<string,unknown>)[key] : undefined, block.props); }
  updateField(path: string, value: unknown): void { const block=this.selectedBlock(); if(!block)return; const props=JSON.parse(JSON.stringify(block.props)) as Record<string,unknown>; const keys=path.split('.'); let target=props; for(const key of keys.slice(0,-1)){ if(!target[key] || typeof target[key] !== 'object') target[key]={}; target=target[key] as Record<string,unknown>; } target[keys[keys.length-1]]=value; this.replaceSelected(props); }
  linesField(block:PageBlock,path:string):string { const value=this.readField(block,path); return Array.isArray(value)?value.join('\n'):''; }
  updateLinesField(path:string,value:string):void { this.updateField(path,value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)); }
  repeaterItems(block:PageBlock,path:string):Array<Record<string,unknown>> { const value=this.readField(block,path); return Array.isArray(value)?value.filter(item=>item&&typeof item==='object') as Array<Record<string,unknown>>:[]; }
  updateRepeaterItem(path:string,index:number,key:string,value:string):void { const block=this.selectedBlock();if(!block)return;const items=this.repeaterItems(block,path).map(item=>({...item}));if(!items[index])return;items[index][key]=value;this.updateField(path,items); }
  addRepeaterItem(path:string):void { const block=this.selectedBlock();if(!block)return;const field=PAGE_BLOCK_REGISTRY[block.type]?.fields.find(item=>item.key===path);const item:Record<string,unknown>={};for(const itemField of field?.itemFields??[])item[itemField.key]='';this.updateField(path,[...this.repeaterItems(block,path),item]); }
  removeRepeaterItem(path:string,index:number):void { const block=this.selectedBlock();if(!block)return;this.updateField(path,this.repeaterItems(block,path).filter((_,itemIndex)=>itemIndex!==index)); }
  stringValue(block:PageBlock,key:string):string { const value=this.readField(block,key); return typeof value==='string'?value:''; }
  private replaceSelected(props:Record<string,unknown>):void { const id=this.selectedBlockId(); if(!id)return; this.commitBlocks(this.blocks().map(block=>block.id===id?{...block,props}:block)); }
  hasImage(type:string):boolean { return ['hero','image','imageText','gallery'].includes(type); }
  imageIds(block:PageBlock):string[] {
    if (block.type === 'gallery') return Array.isArray(block.props['images']) ? (block.props['images'] as Array<Record<string,unknown>>).filter(item => typeof item['mediaId'] === 'string').map(item => String(item['mediaId'])) : [];
    const image=block.props['image']; return image&&typeof image==='object'&&'mediaId' in image?[String((image as Record<string,unknown>)['mediaId'])]:[];
  }
  setBlockImages(block:PageBlock,ids:string[]):void {
    const props=JSON.parse(JSON.stringify(block.props)) as Record<string,unknown>;
    if (block.type === 'gallery') props['images'] = ids.map(mediaId => ({ mediaId, alt: '' }));
    else { const old=props['image'] as Record<string,unknown>|null; props['image']=ids[0]?{mediaId:ids[0],alt:old?.['alt']??''}:null; }
    this.commitBlocks(this.blocks().map(item=>item.id===block.id?{...item,props}:item));
  }
  imageAlt(block:PageBlock):string { const image=block.props['image']; return image&&typeof image==='object'?String((image as Record<string,unknown>)['alt']??''):''; }
  setImageAlt(block:PageBlock,value:string):void { const props=JSON.parse(JSON.stringify(block.props)) as Record<string,unknown>; const image=props['image'] as Record<string,unknown>|null; if(image)image['alt']=value; this.commitBlocks(this.blocks().map(item=>item.id===block.id?{...item,props}:item)); }
  eventValue(event: Event): string { return (event.target as HTMLInputElement | HTMLSelectElement).value; }
  columnsFor(block: PageBlock): Array<Record<string, unknown>> { const value = block.props['columns']; return Array.isArray(value) ? value.filter(item => item && typeof item === 'object') as Array<Record<string, unknown>> : []; }
  columnChild(column: Record<string, unknown>): PageBlock | null { const blocks = column['blocks']; return Array.isArray(blocks) && blocks[0] && typeof blocks[0] === 'object' ? blocks[0] as PageBlock : null; }
  columnChildType(column: Record<string, unknown>): string { return this.columnChild(column)?.type ?? 'richText'; }
  columnHtml(column: Record<string, unknown>): string { const child = this.columnChild(column); return typeof child?.props?.['html'] === 'string' ? child.props['html'] as string : ''; }
  columnImageIds(column: Record<string, unknown>): string[] { const image = this.columnChild(column)?.props?.['image']; return image && typeof image === 'object' && typeof (image as Record<string, unknown>)['mediaId'] === 'string' ? [String((image as Record<string, unknown>)['mediaId'])] : []; }
  columnCtaValue(column: Record<string, unknown>, key: string): string { const button = this.columnChild(column)?.props?.['button']; return button && typeof button === 'object' ? String((button as Record<string, unknown>)[key] ?? '') : ''; }
  private updateColumns(block: PageBlock, columns: Array<Record<string, unknown>>): void { const props = { ...block.props, columns }; this.commitBlocks(this.blocks().map(item => item.id === block.id ? { ...item, props } : item)); }
  setColumnType(block: PageBlock, index: number, type: string): void {
    if (!['richText', 'image', 'cta'].includes(type)) return;
    const definition = PAGE_BLOCK_REGISTRY[type]; if (!definition) return;
    const columns = this.columnsFor(block).map(item => ({ ...item })); if (!columns[index]) return;
    const child: PageBlock = { id: 'c' + Math.random().toString(36).slice(2, 11), type, props: JSON.parse(JSON.stringify(definition.defaultProps)) as Record<string, unknown> };
    columns[index] = { ...columns[index], blocks: [child] }; this.updateColumns(block, columns);
  }
  updateColumnHtml(block: PageBlock, index: number, html: string): void {
    const columns = this.columnsFor(block).map(item => ({ ...item })); const child = this.columnChild(columns[index] ?? {});
    if (!child) return; columns[index] = { ...columns[index], blocks: [{ ...child, props: { ...child.props, html } }] }; this.updateColumns(block, columns);
  }
  setColumnImage(block: PageBlock, index: number, ids: string[]): void {
    const columns = this.columnsFor(block).map(item => ({ ...item })); const child = this.columnChild(columns[index] ?? {});
    if (!child) return; columns[index] = { ...columns[index], blocks: [{ ...child, props: { ...child.props, image: ids[0] ? { mediaId: ids[0], alt: '' } : null } }] }; this.updateColumns(block, columns);
  }
  updateColumnCta(block: PageBlock, index: number, key: string, value: string): void {
    const columns = this.columnsFor(block).map(item => ({ ...item })); const child = this.columnChild(columns[index] ?? {});
    if (!child) return; const button = child.props['button'] && typeof child.props['button'] === 'object' ? child.props['button'] as Record<string, unknown> : {};
    columns[index] = { ...columns[index], blocks: [{ ...child, props: { ...child.props, button: { ...button, [key]: value } } }] }; this.updateColumns(block, columns);
  }
  addColumn(block: PageBlock): void {
    const columns = this.columnsFor(block); if (columns.length >= 4) return;
    const id = 'c' + Math.random().toString(36).slice(2, 11);
    this.updateColumns(block, [...columns, { blocks: [{ id, type: 'richText', props: { html: '<p>محتوای ستون جدید</p>' } }] }]);
  }
  removeColumn(block: PageBlock, index: number): void {
    const columns = this.columnsFor(block); if (columns.length <= 2) return;
    this.updateColumns(block, columns.filter((_, itemIndex) => itemIndex !== index));
  }
  requestDelete(page:PageListItem):void { if(this.deleteId()!==page.id){this.deleteId.set(page.id);return;} this.busy.set(true); this.api.delete(page.id).subscribe({next:()=>{this.busy.set(false);this.deleteId.set(null);this.loadPages();},error:error=>{this.busy.set(false);this.error.set(this.errorText(error,'حذف صفحه انجام نشد.'));}}); }
  private requestBody():SavePageRequest { return {title:this.title().trim(),slug:this.slug().trim()||null,seoTitle:this.seoTitle().trim()||null,seoDescription:this.seoDescription().trim()||null,ogImageMediaId:this.ogImageId(),showInHeader:this.showInHeader(),showInFooter:this.showInFooter(),menuOrder:this.menuOrder(),content:{version:1,blocks:this.blocks().map(block=>({...block,props:this.stripMediaUrls(block.props) as Record<string,unknown>}))}}; }
  private stripMediaUrls(value:unknown):unknown { if(Array.isArray(value))return value.map(item=>this.stripMediaUrls(item)); if(value&&typeof value==='object'){const source=value as Record<string,unknown>;const result:Record<string,unknown>={};for(const [key,item] of Object.entries(source)){if(key==='url'&&'mediaId' in source)continue;result[key]=this.stripMediaUrls(item);}return result;}return value; }
  savePage(silent = false): void {
    if (this.busy() || !this.canManage() || !this.title().trim()) return;
    this.busy.set(true); this.error.set('');
    const id = this.pageId(); const request = this.requestBody();
    const operation = id ? this.api.edit(id, { ...request, rowVersion: this.currentDetails()!.rowVersion }) : this.api.create(request);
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
