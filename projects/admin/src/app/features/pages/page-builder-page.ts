import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PagesApiService } from '../../core/pages/pages-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { PageBlock, PageConfig, PageDetails, PageDocument, PageListItem, PageStatus, SavePageRequest } from '../../core/pages/pages.models';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { BlogRichTextEditorComponent } from '../blog/blog-rich-text-editor.component';

type FieldKind = 'text' | 'textarea' | 'number' | 'checkbox' | 'select' | 'json';
interface InspectorField { key: string; label: string; kind: FieldKind; options?: string[]; }

const BLOCKS: Record<string, { label: string; props: Record<string, unknown> }> = {
  hero: { label: 'بخش آغازین', props: { title: 'عنوان اصلی صفحه', subtitle: '', button: null, image: null, align: 'center' } },
  richText: { label: 'متن غنی', props: { html: '<p>متن خود را وارد کنید.</p>' } },
  image: { label: 'تصویر', props: { image: null, caption: '', linkUrl: '' } },
  imageText: { label: 'تصویر و متن', props: { image: null, imageSide: 'start', html: '<p>متن توضیحی را وارد کنید.</p>', button: null } },
  cta: { label: 'فراخوان اقدام', props: { title: 'برای شروع آماده‌اید؟', text: '', button: { label: 'بیشتر بدانید', url: '/products', variant: 'primary' }, background: 'primary' } },
  contactInfo: { label: 'اطلاعات تماس', props: { title: 'راه‌های ارتباطی', address: '', phones: [], email: '', workingHours: '' } },
  contactForm: { label: 'فرم تماس', props: { title: 'با ما در ارتباط باشید', description: '', submitLabel: 'ارسال پیام', successMessage: 'پیام شما با موفقیت ثبت شد.', showPhone: true, showSubject: true } },
  faq: { label: 'سؤالات متداول', props: { title: 'سؤالات متداول', items: [] } },
  columns: { label: 'ستون‌ها', props: { columns: [{ blocks: [] }, { blocks: [] }] } },
  gallery: { label: 'گالری تصاویر', props: { images: [], columns: 3 } },
  features: { label: 'ویژگی‌ها', props: { title: 'ویژگی‌های ما', columns: 3, items: [] } },
  map: { label: 'نقشه', props: { title: 'موقعیت ما', lat: 35.6892, lng: 51.389, zoom: 14 } },
  videoEmbed: { label: 'ویدیو', props: { title: '', provider: 'aparat', videoId: '' } },
  productList: { label: 'فهرست محصولات', props: { title: 'محصولات منتخب', mode: 'latest', productIds: [], categoryId: null, count: 8 } },
  divider: { label: 'جداکننده', props: { style: 'line' } },
  spacer: { label: 'فاصله', props: { size: 'medium' } },
};

@Component({
  selector: 'app-page-builder-page',
  imports: [FormsModule, RouterLink, MediaCenterComponent, BlogRichTextEditorComponent],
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
            <div class="hidden overflow-x-auto md:block"><table class="w-full min-w-[720px] text-right"><thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-5 py-3">عنوان</th><th class="px-4 py-3">نشانی</th><th class="px-4 py-3">وضعیت</th><th class="px-4 py-3">منو</th><th class="px-5 py-3">عملیات</th></tr></thead><tbody class="divide-y divide-slate-100">
              @for (page of pages(); track page.id) { <tr><td class="px-5 py-4 text-sm font-semibold text-slate-800">{{ page.title }}</td><td class="px-4 py-4 text-xs text-slate-500" dir="ltr">/{{ page.slug }}</td><td class="px-4 py-4"><span [class]="page.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="rounded-md px-2.5 py-1 text-xs font-semibold">{{ page.status === 'published' ? 'منتشرشده' : 'پیش‌نویس' }}</span></td><td class="px-4 py-4 text-xs text-slate-500">{{ page.showInHeader ? 'سربرگ' : '' }}{{ page.showInHeader && page.showInFooter ? '، ' : '' }}{{ page.showInFooter ? 'پاورقی' : '' }}{{ !page.showInHeader && !page.showInFooter ? '—' : '' }}</td><td class="px-5 py-4"><div class="flex flex-wrap gap-2"><button type="button" (click)="editPage(page)" [disabled]="busy()" class="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold">ویرایش</button>@if (canManage()) { @if (page.status === 'published') { <button type="button" (click)="changeStatus(page.id, false)" [disabled]="busy()" class="rounded-md border border-amber-200 px-3 py-2 text-xs text-amber-700">لغو انتشار</button> } @else { <button type="button" (click)="changeStatus(page.id, true)" [disabled]="busy()" class="rounded-md border border-emerald-200 px-3 py-2 text-xs text-emerald-700">انتشار</button> } <button type="button" (click)="requestDelete(page)" [disabled]="busy()" class="rounded-md border border-rose-200 px-3 py-2 text-xs text-rose-600">{{ deleteId() === page.id ? 'تأیید حذف' : 'حذف' }}</button> }</div></td></tr> }
            </tbody></table></div>
            <div class="grid gap-3 p-3 md:hidden">@for (page of pages(); track page.id) { <article class="rounded-lg border border-slate-200 p-4"><div class="flex items-start justify-between gap-3"><h3 class="font-semibold text-slate-800">{{ page.title }}</h3><span [class]="page.status === 'published' ? 'text-emerald-700' : 'text-slate-500'" class="shrink-0 text-xs">{{ page.status === 'published' ? 'منتشرشده' : 'پیش‌نویس' }}</span></div><p class="mt-2 text-xs text-slate-500" dir="ltr">/{{ page.slug }}</p><div class="mt-3 flex flex-wrap gap-2"><button type="button" (click)="editPage(page)" class="rounded-md border border-slate-200 px-3 py-2 text-xs">ویرایش</button>@if (canManage()) { <button type="button" (click)="changeStatus(page.id, page.status !== 'published')" class="rounded-md border border-slate-200 px-3 py-2 text-xs">{{ page.status === 'published' ? 'لغو انتشار' : 'انتشار' }}</button><button type="button" (click)="requestDelete(page)" class="rounded-md border border-rose-200 px-3 py-2 text-xs text-rose-600">{{ deleteId() === page.id ? 'تأیید حذف' : 'حذف' }}</button> }</div></article> }</div>
            <footer class="flex items-center justify-between border-t border-slate-100 px-5 py-3"><span class="text-xs text-slate-500">صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage() <= 1 || loading()" class="rounded-md border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">قبلی</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage() >= totalPages() || loading()" class="rounded-md border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">بعدی</button></div></footer>
          } @else { <div class="p-10 text-center"><p class="font-semibold text-slate-700">هنوز صفحه‌ای ساخته نشده است.</p><p class="mt-2 text-sm text-slate-500">با ایجاد صفحه جدید می‌توانید محتوای دلخواه را با بلوک‌ها بچینید.</p></div> }
        </section>
      </section>
    } @else {
      <section class="space-y-5" dir="rtl">
        <header class="flex flex-wrap items-center justify-between gap-3"><div><button type="button" (click)="closeEditor()" class="mb-2 text-xs font-semibold text-indigo-600">← بازگشت به صفحات</button><h1 class="text-2xl font-bold text-slate-900">{{ pageId() ? 'ویرایش صفحه' : 'ایجاد صفحه' }}</h1><p class="mt-1 text-sm text-slate-500">بلوک‌ها را اضافه و مرتب کنید و پیش‌نمایش چیدمان را ببینید.</p></div><div class="flex flex-wrap gap-2">@if (pageId() && currentDetails()?.status === 'published' && canManage()) { <button type="button" (click)="changeStatus(pageId()!, false)" [disabled]="busy()" class="h-10 rounded-lg border border-amber-200 px-4 text-xs font-semibold text-amber-700">لغو انتشار</button> }<button type="button" (click)="savePage()" [disabled]="busy() || !title().trim() || !canManage()" class="h-10 rounded-lg bg-indigo-600 px-5 text-xs font-bold text-white disabled:opacity-40">{{ busy() ? 'در حال ذخیره...' : 'ذخیره پیش‌نویس' }}</button>@if (pageId() && currentDetails()?.status !== 'published' && canManage()) { <button type="button" (click)="publishCurrent()" [disabled]="busy()" class="h-10 rounded-lg border border-emerald-200 px-4 text-xs font-semibold text-emerald-700 disabled:opacity-40">انتشار صفحه</button> }</div></header>
        @if (error()) { <p role="alert" class="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{{ error() }}</p> }
        @if (notice()) { <p role="status" class="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{{ notice() }}</p> }
        @if (config()) { <p class="text-xs text-slate-500">حداکثر {{ config()!.maxBlocks }} بلوک و {{ (config()!.maxContentBytes / 1024).toFixed(0) }} کیلوبایت محتوا مجاز است؛ اعتبارسنجی نهایی با سرور انجام می‌شود.</p> }
        <div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div class="min-w-0 space-y-4">
            <section class="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
              <label class="text-xs font-semibold text-slate-600">عنوان صفحه<input [ngModel]="title()" (ngModelChange)="title.set($event)" maxlength="150" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
              <label class="text-xs font-semibold text-slate-600">نشانی (Slug)<input [ngModel]="slug()" (ngModelChange)="slug.set($event)" maxlength="100" dir="ltr" placeholder="about-us" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
              <label class="text-xs font-semibold text-slate-600">عنوان سئو<input [ngModel]="seoTitle()" (ngModelChange)="seoTitle.set($event)" maxlength="200" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
              <label class="text-xs font-semibold text-slate-600">توضیحات سئو<input [ngModel]="seoDescription()" (ngModelChange)="seoDescription.set($event)" maxlength="320" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
              <div class="sm:col-span-2"><app-media-center label="تصویر شبکه‌های اجتماعی (اختیاری)" [selectedIds]="ogImageId() ? [ogImageId()!] : []" (selectedIdsChange)="ogImageId.set($event[0] ?? null)" /></div>
              <label class="flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" [ngModel]="showInHeader()" (ngModelChange)="showInHeader.set($event)" class="size-4 accent-indigo-600"> نمایش در منوی سربرگ</label>
              <label class="flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" [ngModel]="showInFooter()" (ngModelChange)="showInFooter.set($event)" class="size-4 accent-indigo-600"> نمایش در منوی پاورقی</label>
              <label class="text-xs font-semibold text-slate-600">ترتیب نمایش در منو<input type="number" min="0" max="1000" [ngModel]="menuOrder()" (ngModelChange)="menuOrder.set($event)" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
            </section>
            <section class="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
              <div class="mb-3 flex items-center justify-between"><h2 class="font-bold text-slate-800">چیدمان صفحه</h2><span class="text-xs text-slate-500">{{ blocks().length }} بلوک</span></div>
              @if (blocks().length) { <div class="space-y-3">@for (block of blocks(); track block.id; let i = $index) { <article (click)="selectedBlockId.set(block.id)" [class]="selectedBlockId() === block.id ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-slate-200'" class="cursor-pointer rounded-lg border bg-white p-4 transition"><div class="flex items-center justify-between gap-3"><div class="flex min-w-0 items-center gap-3"><span class="flex size-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-600">{{ i + 1 }}</span><div class="min-w-0"><p class="text-sm font-bold text-slate-800">{{ blockLabel(block.type) }}</p><p class="mt-1 truncate text-xs text-slate-400">{{ blockSummary(block) }}</p></div></div><div class="flex shrink-0 gap-1"><button type="button" (click)="moveBlock(i,-1,$event)" [disabled]="i===0" aria-label="انتقال به بالا" class="size-8 rounded-md border border-slate-200 text-xs disabled:opacity-30">↑</button><button type="button" (click)="moveBlock(i,1,$event)" [disabled]="i===blocks().length-1" aria-label="انتقال به پایین" class="size-8 rounded-md border border-slate-200 text-xs disabled:opacity-30">↓</button><button type="button" (click)="removeBlock(block.id,$event)" aria-label="حذف بلوک" class="size-8 rounded-md border border-rose-200 text-xs text-rose-600">×</button></div></div></article> }</div> } @else { <div class="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">برای شروع، یکی از بلوک‌ها را از فهرست پایین اضافه کنید.</div> }
              <div class="mt-4 border-t border-slate-200 pt-4"><p class="mb-3 text-xs font-bold text-slate-600">افزودن بلوک</p><div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">@for (type of availableBlockTypes(); track type) { <button type="button" (click)="addBlock(type)" class="min-h-10 rounded-md border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50">{{ blockLabel(type) }} <span class="text-indigo-600">+</span></button> }</div></div>
            </section>
          </div>
          <aside class="space-y-4 xl:sticky xl:top-24">
            <section class="rounded-xl border border-slate-200 bg-white p-4">
              <h2 class="mb-4 font-bold text-slate-800">تنظیمات بلوک</h2>
              @if (selectedBlock(); as block) {
                <p class="mb-4 text-sm font-semibold text-indigo-700">{{ blockLabel(block.type) }}</p>
                @if (block.type === 'richText' || block.type === 'imageText') {
                  @if (block.type === 'richText') { <app-blog-rich-text-editor [value]="stringValue(block,'html')" (valueChange)="updateField('html',$event)" /> }
                  @else { <app-blog-rich-text-editor [value]="stringValue(block,'html')" (valueChange)="updateField('html',$event)" /> }
                }
                @for (field of fieldsFor(block); track field.key) {
                  <label class="mb-3 block text-xs font-semibold text-slate-600">{{ field.label }}
                    @if (field.kind === 'textarea') { <textarea [ngModel]="readField(block,field.key)" (ngModelChange)="updateField(field.key,$event)" rows="3" class="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm font-normal"></textarea> }
                    @else if (field.kind === 'number') { <input type="number" [ngModel]="readField(block,field.key)" (ngModelChange)="updateField(field.key,$event)" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"> }
                    @else if (field.kind === 'checkbox') { <input type="checkbox" [ngModel]="readField(block,field.key)" (ngModelChange)="updateField(field.key,$event)" class="ms-2 size-4 accent-indigo-600"> }
                    @else if (field.kind === 'select') { <select [ngModel]="readField(block,field.key)" (ngModelChange)="updateField(field.key,$event)" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal">@for (option of field.options ?? []; track option) { <option [value]="option">{{ option }}</option> }</select> }
                    @else if (field.kind === 'json') { <textarea [ngModel]="jsonField(block,field.key)" (ngModelChange)="updateJsonField(field.key,$event)" rows="5" dir="ltr" class="mt-2 w-full rounded-lg border border-slate-200 p-3 font-mono text-xs font-normal"></textarea> }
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

  ngOnInit(): void {
    this.loadPages();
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
    this.ogImageId.set(null); this.showInHeader.set(false); this.showInFooter.set(false); this.menuOrder.set(0); this.blocks.set([]); this.selectedBlockId.set(null); this.error.set(''); this.notice.set(''); this.editing.set(true);
  }
  editPage(page: PageListItem): void {
    this.busy.set(true); this.error.set('');
    this.api.getById(page.id).subscribe({
      next: detail => { this.busy.set(false); this.pageId.set(detail.id); this.currentDetails.set(detail); this.title.set(detail.title); this.slug.set(detail.slug); this.seoTitle.set(detail.seoTitle ?? ''); this.seoDescription.set(detail.seoDescription ?? ''); this.ogImageId.set(detail.ogImageMediaId); this.showInHeader.set(detail.showInHeader); this.showInFooter.set(detail.showInFooter); this.menuOrder.set(detail.menuOrder); this.blocks.set(detail.content?.blocks ?? []); this.selectedBlockId.set(null); this.editing.set(true); },
      error: error => { this.busy.set(false); this.error.set(this.errorText(error, 'دریافت صفحه انجام نشد.')); },
    });
  }
  closeEditor(): void { if (!this.busy()) { this.editing.set(false); this.loadPages(); } }
  availableBlockTypes(): string[] { const supported = this.config()?.blockTypes ?? Object.keys(BLOCKS); return supported.filter(type => !!BLOCKS[type]); }
  blockLabel(type: string): string { return BLOCKS[type]?.label ?? type; }
  addBlock(type: string): void {
    const definition = BLOCKS[type]; if (!definition || this.blocks().length >= (this.config()?.maxBlocks ?? 100)) return;
    const block: PageBlock = { id: 'b' + Math.random().toString(36).slice(2, 13), type, props: JSON.parse(JSON.stringify(definition.props)) as Record<string, unknown> };
    this.blocks.update(items => [...items, block]); this.selectedBlockId.set(block.id);
  }
  selectedBlock(): PageBlock | null { return this.blocks().find(block => block.id === this.selectedBlockId()) ?? null; }
  blockSummary(block: PageBlock): string { const p = block.props; const text = p['title'] ?? p['caption'] ?? p['size'] ?? ''; return String(text || block.id); }
  moveBlock(index: number, direction: number, event: Event): void { event.stopPropagation(); const next = index + direction; if (next < 0 || next >= this.blocks().length) return; this.blocks.update(items => { const copy = [...items]; [copy[index], copy[next]] = [copy[next], copy[index]]; return copy; }); }
  removeBlock(id: string, event: Event): void { event.stopPropagation(); this.blocks.update(items => items.filter(block => block.id !== id)); if (this.selectedBlockId() === id) this.selectedBlockId.set(null); }
  fieldsFor(block: PageBlock): InspectorField[] {
    const common: Record<string, InspectorField[]> = {
      hero: [{key:'title',label:'عنوان',kind:'text'},{key:'subtitle',label:'زیرعنوان',kind:'textarea'},{key:'align',label:'تراز',kind:'select',options:['start','center','end']},{key:'button.label',label:'متن دکمه',kind:'text'},{key:'button.url',label:'نشانی دکمه',kind:'text'},{key:'button.variant',label:'سبک دکمه',kind:'select',options:['primary','secondary','outline']}],
      richText: [],
      image: [{key:'caption',label:'زیرنویس',kind:'text'},{key:'linkUrl',label:'پیوند تصویر',kind:'text'}],
      imageText: [{key:'imageSide',label:'جایگاه تصویر',kind:'select',options:['start','end']},{key:'button.label',label:'متن دکمه',kind:'text'},{key:'button.url',label:'نشانی دکمه',kind:'text'},{key:'button.variant',label:'سبک دکمه',kind:'select',options:['primary','secondary','outline']}],
      cta: [{key:'title',label:'عنوان',kind:'text'},{key:'text',label:'متن',kind:'textarea'},{key:'button.label',label:'متن دکمه',kind:'text'},{key:'button.url',label:'نشانی دکمه',kind:'text'},{key:'button.variant',label:'سبک دکمه',kind:'select',options:['primary','secondary','outline']},{key:'background',label:'رنگ پس‌زمینه',kind:'select',options:this.config()?.palette ?? []}],
      contactInfo: [{key:'title',label:'عنوان',kind:'text'},{key:'address',label:'نشانی',kind:'textarea'},{key:'phones',label:'شماره‌ها (JSON آرایه)',kind:'json'},{key:'email',label:'ایمیل',kind:'text'},{key:'workingHours',label:'ساعات کاری',kind:'text'}],
      contactForm: [{key:'title',label:'عنوان فرم',kind:'text'},{key:'description',label:'توضیح',kind:'textarea'},{key:'submitLabel',label:'متن دکمه',kind:'text'},{key:'successMessage',label:'پیام موفقیت',kind:'text'},{key:'showPhone',label:'نمایش شماره تماس',kind:'checkbox'},{key:'showSubject',label:'نمایش موضوع',kind:'checkbox'}],
      faq: [{key:'title',label:'عنوان',kind:'text'},{key:'items',label:'سؤالات و پاسخ‌ها (JSON)',kind:'json'}],
      columns: [{key:'columns',label:'ستون‌ها و بلوک‌های داخلی (JSON)',kind:'json'}],
      gallery: [{key:'columns',label:'تعداد ستون',kind:'number'},{key:'images',label:'متن جایگزین تصاویر (JSON)',kind:'json'}],
      features: [{key:'title',label:'عنوان',kind:'text'},{key:'columns',label:'تعداد ستون',kind:'number'},{key:'items',label:'ویژگی‌ها (JSON)',kind:'json'}],
      map: [{key:'title',label:'عنوان',kind:'text'},{key:'lat',label:'عرض جغرافیایی',kind:'number'},{key:'lng',label:'طول جغرافیایی',kind:'number'},{key:'zoom',label:'بزرگ‌نمایی',kind:'number'}],
      videoEmbed: [{key:'title',label:'عنوان',kind:'text'},{key:'provider',label:'سرویس ویدیو',kind:'select',options:['aparat','youtube']},{key:'videoId',label:'شناسه ویدیو',kind:'text'}],
      productList: [{key:'title',label:'عنوان',kind:'text'},{key:'mode',label:'نوع فهرست',kind:'select',options:['latest','featured','category']},{key:'productIds',label:'شناسه محصولات (JSON آرایه)',kind:'json'},{key:'categoryId',label:'شناسه دسته‌بندی',kind:'number'},{key:'count',label:'تعداد',kind:'number'}],
      divider: [{key:'style',label:'سبک جداکننده',kind:'select',options:['line','dotted']}],
      spacer: [{key:'size',label:'اندازه فاصله',kind:'select',options:['small','medium','large']}],
    };
    return common[block.type] ?? [];
  }
  readField(block: PageBlock, path: string): unknown { return path.split('.').reduce<unknown>((value,key) => value && typeof value === 'object' ? (value as Record<string,unknown>)[key] : undefined, block.props); }
  updateField(path: string, value: unknown): void { const block=this.selectedBlock(); if(!block)return; const props=JSON.parse(JSON.stringify(block.props)) as Record<string,unknown>; const keys=path.split('.'); let target=props; for(const key of keys.slice(0,-1)){ if(!target[key] || typeof target[key] !== 'object') target[key]={}; target=target[key] as Record<string,unknown>; } target[keys[keys.length-1]]=value; this.replaceSelected(props); }
  jsonField(block: PageBlock,path:string): string { const value=this.readField(block,path); return JSON.stringify(value ?? [],null,2); }
  updateJsonField(path:string,value:string):void { try{this.updateField(path,JSON.parse(value) as unknown);}catch{/* Keep the last valid value until JSON is corrected. */} }
  stringValue(block:PageBlock,key:string):string { const value=this.readField(block,key); return typeof value==='string'?value:''; }
  private replaceSelected(props:Record<string,unknown>):void { const id=this.selectedBlockId(); if(!id)return; this.blocks.update(items=>items.map(block=>block.id===id?{...block,props}:block)); }
  hasImage(type:string):boolean { return ['hero','image','imageText','gallery'].includes(type); }
  imageIds(block:PageBlock):string[] { const p=block.props; if(block.type==='gallery') return Array.isArray(p['images'])?(p['images'] as Array<Record<string,unknown>>).map(image=>String(image['mediaId']??'')).filter(Boolean):[]; const image=p['image']; return image&&typeof image==='object'&&'mediaId' in image?[String((image as Record<string,unknown>)['mediaId'])]:[]; }
  setBlockImages(block:PageBlock,ids:string[]):void { const props=JSON.parse(JSON.stringify(block.props)) as Record<string,unknown>; if(block.type==='gallery'){props['images']=ids.map(mediaId=>({mediaId,alt:''}));}else{const old=props['image'] as Record<string,unknown>|null; props['image']=ids[0]?{mediaId:ids[0],alt:old?.['alt']??''}:null;} this.blocks.update(items=>items.map(item=>item.id===block.id?{...item,props}:item)); }
  imageAlt(block:PageBlock):string { const image=block.props['image']; return image&&typeof image==='object'?String((image as Record<string,unknown>)['alt']??''):''; }
  setImageAlt(block:PageBlock,value:string):void { const props=JSON.parse(JSON.stringify(block.props)) as Record<string,unknown>; const image=props['image'] as Record<string,unknown>|null; if(image)image['alt']=value; this.blocks.update(items=>items.map(item=>item.id===block.id?{...item,props}:item)); }
  requestDelete(page:PageListItem):void { if(this.deleteId()!==page.id){this.deleteId.set(page.id);return;} this.busy.set(true); this.api.delete(page.id).subscribe({next:()=>{this.busy.set(false);this.deleteId.set(null);this.loadPages();},error:error=>{this.busy.set(false);this.error.set(this.errorText(error,'حذف صفحه انجام نشد.'));}}); }
  private requestBody():SavePageRequest { return {title:this.title().trim(),slug:this.slug().trim()||null,seoTitle:this.seoTitle().trim()||null,seoDescription:this.seoDescription().trim()||null,ogImageMediaId:this.ogImageId(),showInHeader:this.showInHeader(),showInFooter:this.showInFooter(),menuOrder:Number(this.menuOrder())||0,content:{version:1,blocks:this.stripMediaUrls(this.blocks())}}; }
  private stripMediaUrls(value:unknown):any { if(Array.isArray(value))return value.map(item=>this.stripMediaUrls(item)); if(value&&typeof value==='object'){const source=value as Record<string,unknown>;const result:Record<string,unknown>={};for(const [key,item] of Object.entries(source)){if(key==='url'&&'mediaId' in source)continue;result[key]=this.stripMediaUrls(item);}return result;}return value; }
  savePage():void { if(this.busy()||!this.canManage()||!this.title().trim())return;this.busy.set(true);this.error.set('');const id=this.pageId();const request=this.requestBody();const operation=id?this.api.edit(id,{...request,rowVersion:this.currentDetails()!.rowVersion}):this.api.create(request);operation.subscribe({next:detail=>{this.busy.set(false);this.pageId.set(detail.id);this.currentDetails.set(detail);this.editing.set(true);this.blocks.set(detail.content.blocks);this.error.set('');this.notice.set('صفحه با موفقیت ذخیره شد.');},error:error=>{this.busy.set(false);this.error.set(this.errorText(error,'ذخیره صفحه انجام نشد.'));}}); }
  publishCurrent():void { const detail=this.currentDetails();if(!detail||this.busy())return;this.busy.set(true);this.api.publish(detail.id,detail.rowVersion).subscribe({next:updated=>{this.busy.set(false);this.currentDetails.set(updated);this.error.set('');this.notice.set('صفحه منتشر شد.');},error:error=>{this.busy.set(false);this.error.set(this.errorText(error,'انتشار صفحه انجام نشد.'));}}); }
  changeStatus(id:number,publish:boolean):void { if(!this.canManage()||this.busy())return;this.busy.set(true);this.api.getById(id).subscribe({next:detail=>{const operation=publish?this.api.publish(id,detail.rowVersion):this.api.unpublish(id,detail.rowVersion);operation.subscribe({next:updated=>{this.busy.set(false);if(this.editing()&&this.pageId()===id)this.currentDetails.set(updated);this.loadPages();},error:error=>{this.busy.set(false);this.error.set(this.errorText(error,'تغییر وضعیت صفحه انجام نشد.'));}});},error:error=>{this.busy.set(false);this.error.set(this.errorText(error,'دریافت اطلاعات صفحه انجام نشد.'));}}); }
  private errorText(error:unknown,fallback:string):string { if(error instanceof HttpErrorResponse){if(error.status===403)return 'مجوز مشاهده یا مدیریت صفحات را ندارید.';if(error.status===409)return error.error?.detail??'صفحه هم‌زمان تغییر کرده است؛ دوباره دریافت و ویرایش کنید.';const message=error.error?.detail??error.error?.message??error.error?.title;if(typeof message==='string')return message;if(error.status===0)return 'ارتباط با سرور برقرار نشد.';}return fallback; }
}
