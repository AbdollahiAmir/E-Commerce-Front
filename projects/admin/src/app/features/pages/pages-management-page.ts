import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/auth/auth.service';
import { PagesApiService } from '../../core/pages/pages-api.service';
import { UnifiedPage, UnifiedPageListItem, UnifiedPageRequest } from '../../core/pages/pages.models';
import { BlogRichTextEditorComponent } from '../blog/blog-rich-text-editor.component';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';

@Component({
  selector: 'app-pages-management-page',
  imports: [FormsModule, BlogRichTextEditorComponent, MediaCenterComponent],
  template: `
    <section class="space-y-6" dir="rtl">
      <header class="flex flex-wrap items-end justify-between gap-4">
        <div><p class="text-sm font-semibold text-indigo-600">مدیریت محتوا</p><h1 class="mt-2 text-2xl font-bold text-slate-900">مدیریت صفحات</h1><p class="mt-2 text-sm text-slate-500">صفحات سیستمی و سفارشی در یک فهرست مدیریت می‌شوند.</p></div>
        @if (!editing()) { <button type="button" (click)="startCreate()" [disabled]="!canManage()" class="h-10 rounded-lg bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-40">ایجاد صفحه سفارشی</button> }
      </header>
      @if (error()) { <p role="alert" class="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{{ error() }}</p> }
      @if (!editing()) {
        <div class="flex flex-wrap gap-3">
          <input [ngModel]="search()" (ngModelChange)="search.set($event); load()" placeholder="جست‌وجوی عنوان یا نشانی" class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm">
          <select [ngModel]="typeFilter()" (ngModelChange)="typeFilter.set($event); load()" class="h-10 rounded-lg border border-slate-200 px-3 text-sm"><option value="">همه انواع</option><option value="SYSTEM">سیستمی</option><option value="CUSTOM">سفارشی</option></select>
        </div>
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div class="overflow-x-auto"><table class="w-full min-w-[760px] text-right">
            <thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-4 py-3">عنوان</th><th class="px-4 py-3">نشانی</th><th class="px-4 py-3">نوع</th><th class="px-4 py-3">وضعیت</th><th class="px-4 py-3">آخرین تغییر</th><th class="px-4 py-3">عملیات</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
              @for (page of pages(); track page.id) {
                <tr><td class="px-4 py-4 text-sm font-semibold">{{ page.title }}</td><td class="px-4 py-4 text-xs" dir="ltr">/{{ page.slug }}</td><td class="px-4 py-4 text-xs">{{ page.type === 'SYSTEM' ? 'سیستمی' : 'سفارشی' }}</td><td class="px-4 py-4 text-xs">{{ page.isActive ? 'فعال' : 'غیرفعال' }}</td><td class="px-4 py-4 text-xs">{{ page.updatedAt ? formatDate(page.updatedAt) : '—' }}</td><td class="px-4 py-4"><div class="flex gap-2"><button type="button" (click)="edit(page)" class="rounded-md border px-3 py-2 text-xs">ویرایش</button><button type="button" (click)="toggle(page)" class="rounded-md border px-3 py-2 text-xs">{{ page.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی' }}</button>@if (page.type === 'CUSTOM') { <button type="button" (click)="remove(page)" class="rounded-md border border-rose-200 px-3 py-2 text-xs text-rose-700">حذف</button> }</div></td></tr>
              }
            </tbody>
          </table></div>
          @if (!pages().length) { <p class="p-8 text-center text-sm text-slate-500">صفحه‌ای یافت نشد.</p> }
        </div>
      } @else {
        <section class="space-y-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <header class="flex items-center justify-between"><div><p class="text-xs text-indigo-600">{{ current()?.type === 'SYSTEM' ? 'صفحه سیستمی' : 'صفحه سفارشی' }}</p><h2 class="mt-1 text-lg font-bold">{{ current()?.title || 'صفحه جدید' }}</h2></div><button type="button" (click)="cancel()" class="rounded-lg border px-4 py-2 text-sm">بازگشت</button></header>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="text-xs font-semibold">عنوان<input [(ngModel)]="form.title" maxlength="150" class="mt-2 h-10 w-full rounded-lg border px-3 text-sm"></label>
            <label class="text-xs font-semibold">نشانی (Slug)<input [(ngModel)]="form.slug" dir="ltr" maxlength="100" class="mt-2 h-10 w-full rounded-lg border px-3 text-sm"></label>
            @if (current()?.type === 'SYSTEM') { <p class="text-xs font-semibold text-slate-600">کلید سیستمی<input [value]="current()?.systemKey || ''" readonly dir="ltr" class="mt-2 h-10 w-full rounded-lg border bg-slate-50 px-3 text-sm"></p> }
            <label class="text-xs font-semibold">عنوان سئو<input [(ngModel)]="form.metaTitle" maxlength="200" class="mt-2 h-10 w-full rounded-lg border px-3 text-sm"></label>
            <label class="text-xs font-semibold">توضیحات سئو<input [(ngModel)]="form.metaDescription" maxlength="320" class="mt-2 h-10 w-full rounded-lg border px-3 text-sm"></label>
            <label class="text-xs font-semibold sm:col-span-2">کلیدواژه‌های سئو<input [(ngModel)]="form.metaKeywords" maxlength="500" class="mt-2 h-10 w-full rounded-lg border px-3 text-sm"></label>
            <div class="sm:col-span-2"><p class="mb-2 text-xs font-semibold">تصویر شبکه‌های اجتماعی (OG Image)</p><app-media-center label="انتخاب تصویر سئو" [selectedIds]="form.ogImageMediaId ? [form.ogImageMediaId] : []" (selectedIdsChange)="form.ogImageMediaId = $event[0] || null" /></div>
            <label class="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" [(ngModel)]="form.isActive" class="size-4"> صفحه فعال باشد</label>
            <label class="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" [(ngModel)]="form.showInHeader" class="size-4"> نمایش در سربرگ</label>
            <label class="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" [(ngModel)]="form.showInFooter" class="size-4"> نمایش در پابرگ</label>
            <label class="text-xs font-semibold">ترتیب منو<input type="number" [(ngModel)]="form.menuOrder" min="0" max="1000" class="mt-2 h-10 w-full rounded-lg border px-3 text-sm"></label>
          </div>
          @if (current()?.type !== 'SYSTEM') {
            <div><h3 class="mb-2 text-sm font-bold">محتوای صفحه</h3><app-blog-rich-text-editor [value]="form.content || ''" (valueChange)="form.content = $event" /></div>
          } @else { <p class="rounded-lg bg-slate-50 p-4 text-xs leading-6 text-slate-600">محتوای این صفحه در کامپوننت فرانت‌اند پیاده‌سازی می‌شود و از پنل قابل تغییر نیست.</p> }
          <button type="button" (click)="save()" [disabled]="saving() || !canManage()" class="h-10 rounded-lg bg-indigo-600 px-6 text-sm font-bold text-white disabled:opacity-40">{{ saving() ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}</button>
        </section>
      }
    </section>
  `
})
export class PagesManagementPage implements OnInit {
  private readonly api = inject(PagesApiService);
  private readonly auth = inject(AuthService);
  readonly canManage = computed(() => this.auth.hasPermission('pages.manage'));
  readonly pages = signal<UnifiedPageListItem[]>([]);
  readonly current = signal<UnifiedPage | null>(null);
  readonly editing = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly search = signal('');
  readonly typeFilter = signal('');
  form: UnifiedPageRequest = this.emptyForm();
  ngOnInit(): void { this.load(); }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(date); }
  private emptyForm(): UnifiedPageRequest { return { title: '', slug: '', content: '', isActive: true, metaTitle: null, metaDescription: null, metaKeywords: null, ogImageMediaId: null, showInHeader: false, showInFooter: false, menuOrder: 0 }; }
  load(): void { this.api.getUnifiedPages(1, 100, this.search(), this.typeFilter()).subscribe({ next: result => this.pages.set(result.items), error: e => this.fail(e) }); }
  startCreate(): void { this.current.set(null); this.form = this.emptyForm(); this.editing.set(true); this.error.set(''); }
  edit(item: UnifiedPageListItem): void { this.api.getUnifiedById(item.id).subscribe({ next: page => { this.current.set(page); this.form = { title: page.title, slug: page.slug, content: page.content, isActive: page.isActive, metaTitle: page.metaTitle, metaDescription: page.metaDescription, metaKeywords: page.metaKeywords, ogImageMediaId: page.ogImageMediaId, showInHeader: page.showInHeader, showInFooter: page.showInFooter, menuOrder: page.menuOrder }; this.editing.set(true); this.error.set(''); }, error: e => this.fail(e) }); }
  save(): void {
    if (!this.form.title.trim() || !this.form.slug.trim()) { this.error.set('عنوان و نشانی صفحه الزامی است.'); return; }
    this.saving.set(true);
    const request = { ...this.form, content: this.current()?.type === 'SYSTEM' ? null : this.form.content };
    const call = this.current() ? this.api.editUnified(this.current()!.id, request) : this.api.createUnified(request);
    call.subscribe({ next: () => { this.saving.set(false); this.editing.set(false); this.load(); }, error: e => { this.saving.set(false); this.fail(e); } });
  }
  toggle(page: UnifiedPageListItem): void { this.api.setUnifiedActive(page.id, !page.isActive).subscribe({ next: () => this.load(), error: e => this.fail(e) }); }
  remove(page: UnifiedPageListItem): void { if (!confirm('این صفحه حذف شود؟')) return; this.api.delete(page.id).subscribe({ next: () => this.load(), error: e => this.fail(e) }); }
  cancel(): void { this.editing.set(false); this.current.set(null); this.error.set(''); }
  private fail(error: unknown): void { this.error.set(error instanceof HttpErrorResponse ? error.error?.detail || error.error?.message || 'عملیات با خطا روبه‌رو شد.' : 'عملیات با خطا روبه‌رو شد.'); }
}
