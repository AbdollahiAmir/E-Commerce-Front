import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/auth/auth.service';
import { PagesApiService } from '../../core/pages/pages-api.service';
import { PageDetails, PageListItem, SavePageRequest, StaticPageContent, StaticPageKey, StaticPageSlot, SaveStaticPageSlot } from '../../core/pages/pages.models';
import { BlogRichTextEditorComponent } from '../blog/blog-rich-text-editor.component';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';

type SlotDefinition = { key: string; label: string; type: 'text' | 'link' | 'image'; hint?: string };

const STATIC_PAGE_DEFINITIONS: Record<StaticPageKey, { title: string; description: string; slots: SlotDefinition[] }> = {
  home: {
    title: 'صفحه اصلی',
    description: 'فقط متن‌ها، لینک‌ها و تصاویر بخش‌های موجود قابل تغییرند؛ چیدمان و ساختار صفحه ثابت است.',
    slots: [
      { key: 'hero.eyebrow', label: 'متن بالای عنوان اصلی', type: 'text' },
      { key: 'hero.title', label: 'عنوان اصلی', type: 'text' },
      { key: 'hero.subtitle', label: 'توضیحات اصلی', type: 'text' },
      { key: 'hero.primaryLabel', label: 'متن دکمه محصولات', type: 'text' },
      { key: 'hero.primaryLink', label: 'لینک دکمه محصولات', type: 'link' },
      { key: 'hero.secondaryLabel', label: 'متن دکمه مقالات', type: 'text' },
      { key: 'hero.secondaryLink', label: 'لینک دکمه مقالات', type: 'link' },
      { key: 'hero.visualCaption', label: 'متن زیر تصویر شاخص', type: 'text' },
      { key: 'hero.image', label: 'تصویر اصلی صفحه', type: 'image' },
      { key: 'products.eyebrow', label: 'متن کوچک بخش محصولات', type: 'text' },
      { key: 'products.title', label: 'عنوان بخش محصولات', type: 'text' },
      { key: 'products.allLabel', label: 'متن لینک همه محصولات', type: 'text' },
      { key: 'categories.eyebrow', label: 'متن کوچک بخش دسته‌بندی‌ها', type: 'text' },
      { key: 'categories.title', label: 'عنوان بخش دسته‌بندی‌ها', type: 'text' },
      { key: 'categories.allLabel', label: 'متن لینک همه دسته‌بندی‌ها', type: 'text' },
      { key: 'editorial.eyebrow', label: 'متن کوچک بخش مقالات', type: 'text' },
      { key: 'editorial.title', label: 'عنوان بخش مقالات', type: 'text' },
      { key: 'editorial.description', label: 'توضیحات بخش مقالات', type: 'text' },
      { key: 'editorial.buttonLabel', label: 'متن دکمه مقالات', type: 'text' },
      { key: 'editorial.buttonLink', label: 'لینک دکمه مقالات', type: 'link' },
    ],
  },
  products: {
    title: 'صفحه محصولات',
    description: 'عنوان و متن معرفی قابل ویرایش است؛ فیلترها، دسته‌بندی‌ها، مرتب‌سازی و فهرست محصولات ثابت و پویا باقی می‌مانند.',
    slots: [
      { key: 'heading.eyebrow', label: 'متن بالای عنوان', type: 'text' },
      { key: 'heading.title', label: 'عنوان صفحه', type: 'text' },
      { key: 'heading.description', label: 'توضیحات صفحه', type: 'text' },
      { key: 'categories.title', label: 'عنوان بخش دسته‌بندی‌ها', type: 'text' },
      { key: 'categories.description', label: 'توضیحات بخش دسته‌بندی‌ها', type: 'text' },
    ],
  },
  blog: {
    title: 'صفحه مقالات',
    description: 'عنوان و متن معرفی قابل ویرایش است؛ جست‌وجو، فیلترها و فهرست مقالات از سرویس وبلاگ خوانده می‌شوند.',
    slots: [
      { key: 'heading.eyebrow', label: 'متن بالای عنوان', type: 'text' },
      { key: 'heading.title', label: 'عنوان صفحه', type: 'text' },
      { key: 'heading.description', label: 'توضیحات صفحه', type: 'text' },
    ],
  },
};

@Component({
  selector: 'app-pages-management-page',
  imports: [FormsModule, BlogRichTextEditorComponent, MediaCenterComponent],
  template: `
    <section class="space-y-6" dir="rtl">
      @if (!editorOpen()) {
        <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p class="text-sm font-semibold text-indigo-600">مدیریت محتوا</p>
            <h1 class="mt-2 text-2xl font-bold text-slate-900">مدیریت صفحات</h1>
            <p class="mt-2 text-sm text-slate-500">محتوای صفحات ثابت و صفحات اختصاصی فروشگاه را مدیریت کنید.</p>
          </div>
          @if (canManage()) {
            <button type="button" (click)="startCreate()" class="h-11 rounded-lg bg-indigo-600 px-5 text-sm font-bold text-white">ایجاد صفحه اختصاصی</button>
          }
        </header>

        @if (error()) { <p role="alert" class="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{{ error() }}</p> }
        <section class="space-y-3">
          <div>
            <h2 class="text-base font-bold text-slate-800">صفحات ثابت فروشگاه</h2>
            <p class="mt-1 text-xs leading-6 text-slate-500">ساختار این صفحات در فرانت‌اند تعریف شده و فقط فیلدهای محتوایی قابل ویرایش هستند.</p>
          </div>
          <div class="grid gap-3 md:grid-cols-3">
            @for (key of staticKeys(); track key) {
              <article class="rounded-xl border border-slate-200 bg-white p-5">
                <span class="text-[10px] font-semibold text-indigo-600">ساختار ثابت · ویرایش محتوا</span>
                <h3 class="mt-2 font-bold text-slate-900">{{ staticTitle(key) }}</h3>
                <p class="mt-1 text-xs text-slate-500" dir="ltr">/{{ key === 'home' ? '' : key }}</p>
                <button type="button" (click)="openInlineStaticEditor(key)" [disabled]="busy() || !canManage()" class="mt-4 h-9 rounded-lg border border-indigo-200 px-4 text-xs font-bold text-indigo-700 disabled:opacity-40">ویرایش محتوا</button>
              </article>
            }
          </div>
        </section>

        <section class="space-y-3">
          <div class="flex items-center justify-between gap-3">
            <div><h2 class="text-base font-bold text-slate-800">صفحات اختصاصی</h2><p class="mt-1 text-xs text-slate-500">محتوای این صفحات با ویرایشگر متن و HTML مدیریت می‌شود.</p></div>
            <button type="button" (click)="loadCustomPages()" [disabled]="loading()" class="h-9 rounded-lg border border-slate-200 px-4 text-xs font-semibold">بروزرسانی</button>
          </div>
          @if (loading()) { <div class="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت صفحات...</div> }
          @else if (pages().length) {
            <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div class="hidden overflow-x-auto md:block">
                <table class="w-full min-w-[680px] text-right">
                  <thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-5 py-3">عنوان</th><th class="px-4 py-3">نشانی</th><th class="px-4 py-3">وضعیت</th><th class="px-5 py-3">عملیات</th></tr></thead>
                  <tbody class="divide-y divide-slate-100">
                    @for (page of pages(); track page.id) {
                      <tr>
                        <td class="px-5 py-4 text-sm font-semibold text-slate-800">{{ page.title }}</td>
                        <td class="px-4 py-4 text-xs text-slate-500" dir="ltr">/{{ page.slug }}</td>
                        <td class="px-4 py-4 text-xs">{{ page.status === 'published' ? 'منتشرشده' : 'پیش‌نویس' }}</td>
                        <td class="px-5 py-4"><div class="flex flex-wrap gap-2">
                          <button type="button" (click)="editCustomPage(page)" [disabled]="busy() || !canManage()" class="rounded-md border border-slate-200 px-3 py-2 text-xs">ویرایش</button>
                          <button type="button" (click)="changeStatus(page)" [disabled]="busy() || !canManage()" class="rounded-md border border-emerald-200 px-3 py-2 text-xs text-emerald-700">{{ page.status === 'published' ? 'لغو انتشار' : 'انتشار' }}</button>
                          <button type="button" (click)="deletePage(page)" [disabled]="busy() || !canManage()" class="rounded-md border border-rose-200 px-3 py-2 text-xs text-rose-700">حذف</button>
                        </div></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <div class="grid gap-3 p-3 md:hidden">
                @for (page of pages(); track page.id) {
                  <article class="rounded-lg border border-slate-200 p-4">
                    <div class="flex items-start justify-between gap-3"><h3 class="font-semibold">{{ page.title }}</h3><span class="text-xs">{{ page.status === 'published' ? 'منتشرشده' : 'پیش‌نویس' }}</span></div>
                    <p class="mt-2 text-xs text-slate-500" dir="ltr">/{{ page.slug }}</p>
                    <div class="mt-3 flex flex-wrap gap-2">
                      <button type="button" (click)="editCustomPage(page)" [disabled]="busy()" class="rounded-md border border-slate-200 px-3 py-2 text-xs">ویرایش</button>
                      <button type="button" (click)="changeStatus(page)" [disabled]="busy()" class="rounded-md border border-emerald-200 px-3 py-2 text-xs">{{ page.status === 'published' ? 'لغو انتشار' : 'انتشار' }}</button>
                      <button type="button" (click)="deletePage(page)" [disabled]="busy()" class="rounded-md border border-rose-200 px-3 py-2 text-xs text-rose-700">حذف</button>
                    </div>
                  </article>
                }
              </div>
            </div>
          } @else { <div class="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">هنوز صفحه اختصاصی ایجاد نشده است.</div> }
        </section>
      } @else {
        <section class="space-y-5" dir="rtl">
          <header class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <button type="button" (click)="closeEditor()" class="flex size-10 items-center justify-center rounded-lg border border-slate-200">→</button>
              <div><p class="text-xs font-semibold text-indigo-600">{{ activeStaticKey() ? 'ویرایش محتوای صفحه ثابت' : 'صفحه اختصاصی' }}</p><h1 class="text-lg font-bold text-slate-900">{{ activeStaticKey() ? staticTitle(activeStaticKey()!) : (title() || 'صفحه جدید') }}</h1></div>
            </div>
            <button type="button" (click)="save()" [disabled]="busy() || !canManage()" class="h-10 rounded-lg bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-40">{{ busy() ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}</button>
          </header>
          @if (error()) { <p role="alert" class="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{{ error() }}</p> }
          @if (notice()) { <p role="status" class="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{{ notice() }}</p> }

          @if (activeStaticKey()) {
            <section class="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
              <p class="mb-5 text-sm leading-7 text-slate-500">{{ staticDescription(activeStaticKey()!) }}</p>
              <div class="grid gap-5 md:grid-cols-2">
                @for (definition of activeDefinitions(); track definition.key) {
                  <div class="min-w-0 rounded-lg border border-slate-100 p-4" [class]="definition.type === 'image' ? 'md:col-span-2' : ''">
                    <label class="mb-2 block text-xs font-bold text-slate-700">{{ definition.label }}</label>
                    @if (definition.type === 'text') {
                      <textarea [ngModel]="slotText(definition.key)" (ngModelChange)="updateSlotText(definition.key, $event)" rows="3" maxlength="2000" class="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm leading-7 outline-none focus:border-indigo-400"></textarea>
                    } @else if (definition.type === 'link') {
                      <input [ngModel]="slotUrl(definition.key)" (ngModelChange)="updateSlotUrl(definition.key, $event)" dir="ltr" maxlength="500" placeholder="https://example.com یا /products" class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-400">
                    } @else {
                      <app-media-center label="تصویر این بخش" [selectedIds]="slotMediaId(definition.key) ? [slotMediaId(definition.key)!] : []" (selectedIdsChange)="updateSlotImage(definition.key, $event)" />
                      <label class="mt-3 block text-xs font-semibold text-slate-600">متن جایگزین تصویر (Alt)<input [ngModel]="slotAlt(definition.key)" (ngModelChange)="updateSlotAlt(definition.key, $event)" maxlength="200" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
                    }
                  </div>
                }
              </div>
            </section>
          } @else {
            <section class="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
              <div class="grid gap-4 sm:grid-cols-2">
                <label class="text-xs font-semibold text-slate-600">عنوان صفحه<input [ngModel]="title()" (ngModelChange)="title.set($event); dirty = true" maxlength="150" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
                <label class="text-xs font-semibold text-slate-600">نشانی (Slug)<input [ngModel]="slug()" (ngModelChange)="slug.set($event); dirty = true" maxlength="100" dir="ltr" placeholder="about-us" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
                <label class="text-xs font-semibold text-slate-600">عنوان سئو<input [ngModel]="seoTitle()" (ngModelChange)="seoTitle.set($event); dirty = true" maxlength="200" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
                <label class="text-xs font-semibold text-slate-600">توضیحات سئو<input [ngModel]="seoDescription()" (ngModelChange)="seoDescription.set($event); dirty = true" maxlength="320" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
                <label class="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" [ngModel]="showInHeader()" (ngModelChange)="showInHeader.set($event); dirty = true" class="size-4 accent-indigo-600"> نمایش در منوی سربرگ</label>
                <label class="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" [ngModel]="showInFooter()" (ngModelChange)="showInFooter.set($event); dirty = true" class="size-4 accent-indigo-600"> نمایش در منوی پابرگ</label>
                <label class="text-xs font-semibold text-slate-600">ترتیب نمایش<input type="number" [ngModel]="menuOrder()" (ngModelChange)="menuOrder.set(+$event); dirty = true" min="0" max="10000" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
              </div>
              <div class="mt-6"><div class="mb-2"><h2 class="text-sm font-bold text-slate-800">محتوای صفحه</h2><p class="mt-1 text-xs leading-6 text-slate-500">می‌توانید از ویرایشگر دیداری استفاده کنید یا HTML را از تب «کد HTML» وارد کنید. ساختار صفحه توسط قالب سایت تأمین می‌شود.</p></div>
                <app-blog-rich-text-editor [value]="html()" (valueChange)="html.set($event); dirty = true" />
              </div>
            </section>
          }
        </section>
      }
    </section>
  `,
})
export class PagesManagementPage implements OnInit {
  private readonly router = inject(Router);
  private readonly api = inject(PagesApiService);
  private readonly auth = inject(AuthService);
  protected readonly canManage = computed(() => this.auth.hasPermission('pages.manage'));
  protected readonly staticKeys = signal<StaticPageKey[]>(['home', 'products', 'blog']);
  protected readonly pages = signal<PageListItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly editorOpen = signal(false);
  protected readonly activeStaticKey = signal<StaticPageKey | null>(null);
  protected readonly activeDefinitions = computed(() => {
    const key = this.activeStaticKey();
    return key ? STATIC_PAGE_DEFINITIONS[key].slots : [];
  });
  protected readonly slotValues = signal<Record<string, SaveStaticPageSlot>>({});
  protected readonly activeStaticContent = signal<StaticPageContent | null>(null);
  protected readonly activePageId = signal<number | null>(null);
  protected readonly activeDetails = signal<PageDetails | null>(null);
  protected readonly title = signal('');
  protected readonly slug = signal('');
  protected readonly seoTitle = signal('');
  protected readonly seoDescription = signal('');
  protected readonly html = signal('');
  protected readonly showInHeader = signal(false);
  protected readonly showInFooter = signal(false);
  protected readonly menuOrder = signal(0);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected dirty = false;

  ngOnInit(): void {
    this.api.getStaticPageKeys().subscribe({ next: keys => this.staticKeys.set(keys.filter((key): key is StaticPageKey => key === 'home' || key === 'products' || key === 'blog')), error: e => this.error.set(this.errorText(e)) });
    this.loadCustomPages();
  }

  protected staticTitle(key: StaticPageKey): string { return STATIC_PAGE_DEFINITIONS[key].title; }
  protected staticDescription(key: StaticPageKey): string { return STATIC_PAGE_DEFINITIONS[key].description; }

  protected loadCustomPages(): void {
    this.loading.set(true);
    this.api.getPaged(1, 100).subscribe({
      next: result => { this.pages.set(result.items.filter(page => !page.isSystem)); this.loading.set(false); },
      error: e => { this.error.set(this.errorText(e)); this.loading.set(false); },
    });
  }

  protected openInlineStaticEditor(key: StaticPageKey): void {
    if (key === 'home') { void this.router.navigate(['/admin/pages/static/home']); return; }
    this.editStaticPage(key);
  }

  protected editStaticPage(key: StaticPageKey): void {
    this.error.set(''); this.notice.set(''); this.busy.set(true);
    this.api.getStaticPage(key).subscribe({
      next: result => {
        this.activeStaticKey.set(key); this.activeStaticContent.set(result);
        const values: Record<string, SaveStaticPageSlot> = {};
        for (const definition of STATIC_PAGE_DEFINITIONS[key].slots) {
          const saved = result.slots.find(slot => slot.key === definition.key);
          values[definition.key] = saved ? { key: saved.key, type: saved.type, text: saved.text, url: saved.url, mediaId: saved.mediaId, alt: saved.alt } : { key: definition.key, type: definition.type };
        }
        this.slotValues.set(values); this.editorOpen.set(true); this.dirty = false; this.busy.set(false);
      },
      error: e => { this.error.set(this.errorText(e)); this.busy.set(false); },
    });
  }

  protected startCreate(): void {
    this.activeStaticKey.set(null); this.activePageId.set(null); this.activeDetails.set(null);
    this.title.set(''); this.slug.set(''); this.seoTitle.set(''); this.seoDescription.set(''); this.html.set('');
    this.showInHeader.set(false); this.showInFooter.set(false); this.menuOrder.set(0);
    this.error.set(''); this.notice.set(''); this.editorOpen.set(true); this.dirty = false;
  }

  protected editCustomPage(page: PageListItem): void {
    this.error.set(''); this.notice.set(''); this.busy.set(true);
    this.api.getById(page.id).subscribe({
      next: detail => {
        this.activeStaticKey.set(null); this.activePageId.set(detail.id); this.activeDetails.set(detail);
        this.title.set(detail.title); this.slug.set(detail.slug); this.seoTitle.set(detail.seoTitle ?? ''); this.seoDescription.set(detail.seoDescription ?? '');
        const rich = detail.content.blocks.find(block => block.type === 'richText');
        this.html.set(typeof rich?.props['html'] === 'string' ? rich.props['html'] as string : '');
        this.showInHeader.set(detail.showInHeader); this.showInFooter.set(detail.showInFooter); this.menuOrder.set(detail.menuOrder);
        this.editorOpen.set(true); this.dirty = false; this.busy.set(false);
      },
      error: e => { this.error.set(this.errorText(e)); this.busy.set(false); },
    });
  }

  protected closeEditor(): void {
    if (this.dirty && !window.confirm('تغییرات ذخیره‌نشده از بین می‌روند. خارج می‌شوید؟')) return;
    this.editorOpen.set(false); this.activeStaticKey.set(null); this.activePageId.set(null); this.activeDetails.set(null); this.dirty = false;
    this.loadCustomPages();
  }

  hasUnsavedChanges(): boolean { return this.dirty; }

  protected slotText(key: string): string { return this.slotValues()[key]?.text ?? ''; }
  protected slotUrl(key: string): string { return this.slotValues()[key]?.url ?? ''; }
  protected slotMediaId(key: string): string | null { return this.slotValues()[key]?.mediaId ?? null; }
  protected slotAlt(key: string): string { return this.slotValues()[key]?.alt ?? ''; }
  protected updateSlotText(key: string, value: string): void { this.updateSlot(key, { text: value, url: null, mediaId: null }); }
  protected updateSlotUrl(key: string, value: string): void { this.updateSlot(key, { url: value, text: null, mediaId: null }); }
  protected updateSlotImage(key: string, ids: string[]): void { this.updateSlot(key, { mediaId: ids[0] ?? null, text: null, url: null }); }
  protected updateSlotAlt(key: string, value: string): void { this.updateSlot(key, { alt: value }); }
  private updateSlot(key: string, patch: Partial<SaveStaticPageSlot>): void {
    const current = this.slotValues()[key]; if (!current) return;
    this.slotValues.set({ ...this.slotValues(), [key]: { ...current, ...patch } }); this.dirty = true;
  }

  protected save(): void {
    if (!this.canManage() || this.busy()) return;
    this.error.set(''); this.notice.set(''); this.busy.set(true);
    const staticKey = this.activeStaticKey();
    if (staticKey) {
      const slots = Object.values(this.slotValues());
      this.api.saveStaticPage(staticKey, { slots }).subscribe({
        next: result => { this.activeStaticContent.set(result); this.dirty = false; this.notice.set('محتوای صفحه با موفقیت ذخیره شد.'); this.busy.set(false); },
        error: e => { this.error.set(this.errorText(e)); this.busy.set(false); },
      });
      return;
    }
    const detail = this.activeDetails();
    const blocks = this.html().trim() ? [{ id: detail?.content.blocks.find(block => block.type === 'richText')?.id ?? 'page-content', type: 'richText', props: { html: this.html() } }] : [];
    const request: SavePageRequest = {
      title: this.title().trim(), slug: this.slug().trim() || null,
      seoTitle: this.seoTitle().trim() || null, seoDescription: this.seoDescription().trim() || null,
      ogImageMediaId: detail?.ogImageMediaId ?? null, showInHeader: this.showInHeader(), showInFooter: this.showInFooter(),
      menuOrder: Math.max(0, Math.trunc(this.menuOrder() || 0)),
      content: { version: 1, settings: detail?.content.settings ?? null, blocks },
    };
    const operation = detail ? this.api.edit(detail.id, { ...request, rowVersion: detail.rowVersion }) : this.api.create(request);
    operation.subscribe({
      next: saved => { this.activeDetails.set(saved); this.activePageId.set(saved.id); this.dirty = false; this.notice.set('صفحه با موفقیت ذخیره شد.'); this.busy.set(false); this.loadCustomPages(); },
      error: e => { this.error.set(this.errorText(e)); this.busy.set(false); },
    });
  }

  protected changeStatus(page: PageListItem): void {
    if (this.busy()) return;
    const detail = this.api.getById(page.id);
    this.busy.set(true);
    detail.subscribe({
      next: item => {
        const action = item.status === 'published' ? this.api.unpublish(item.id, item.rowVersion) : this.api.publish(item.id, item.rowVersion);
        action.subscribe({ next: () => { this.busy.set(false); this.loadCustomPages(); }, error: e => { this.error.set(this.errorText(e)); this.busy.set(false); } });
      },
      error: e => { this.error.set(this.errorText(e)); this.busy.set(false); },
    });
  }

  protected deletePage(page: PageListItem): void {
    if (this.busy() || !window.confirm(`صفحه «${page.title}» حذف شود؟`)) return;
    this.busy.set(true);
    this.api.delete(page.id).subscribe({ next: () => { this.busy.set(false); this.loadCustomPages(); }, error: e => { this.error.set(this.errorText(e)); this.busy.set(false); } });
  }

  private errorText(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { message?: string; title?: string; errors?: Record<string, string[]> } | null;
      const validation = body?.errors ? Object.values(body.errors).flat().join(' ') : '';
      return validation || body?.message || body?.title || (error.status ? `خطا در ارتباط با سرور (HTTP ${error.status}).` : 'ارتباط با سرور برقرار نشد.');
    }
    return 'عملیات انجام نشد. دوباره تلاش کنید.';
  }
}
