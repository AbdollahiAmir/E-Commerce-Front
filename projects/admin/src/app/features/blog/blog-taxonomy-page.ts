import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BlogApiService } from '../../core/blog/blog-api.service';
import { BlogCategory, BlogTag, EditBlogCategoryRequest } from '../../core/blog/blog.models';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
@Component({
  selector: 'app-blog-taxonomy-page',
  imports: [ReactiveFormsModule, HasPermissionDirective],
  template: `
    <section>
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p class="text-sm font-semibold text-indigo-600">مدیریت محتوا</p><h1 class="mt-2 text-2xl font-bold text-slate-900">دسته‌بندی‌ها و تگ‌های بلاگ</h1><p class="mt-2 text-sm leading-7 text-slate-500">دسته‌بندی‌ها را مدیریت کنید و تگ‌های ایجادشده از مطالب را بررسی کنید.</p></div><button *appHasPermission="'blog.categories.manage'" type="button" (click)="startCreate()" [disabled]="activeTab() !== 'categories'" class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-40">دسته‌بندی جدید</button></div>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ pageError() }}</div> }
      <div class="mb-5 flex gap-2"><button type="button" (click)="activeTab.set('categories')" [class]="activeTab() === 'categories' ? 'rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white' : 'rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600'">دسته‌بندی‌ها ({{ categories().length }})</button><button type="button" (click)="activeTab.set('tags')" [class]="activeTab() === 'tags' ? 'rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white' : 'rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600'">تگ‌ها ({{ tagTotalCount() }})</button></div>
      @if (activeTab() === 'categories') {
        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div class="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 class="font-bold text-slate-900">دسته‌بندی‌های بلاگ</h2><button type="button" (click)="loadCategories()" [disabled]="isLoading()" class="text-xs font-semibold text-indigo-600 disabled:opacity-40">تازه‌سازی</button></div>@if (isLoading()) { <p class="p-6 text-sm text-slate-500">در حال دریافت دسته‌بندی‌ها...</p> } @else if (categories().length) { <div class="divide-y divide-slate-100">@for (category of categories(); track category.id) { <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div class="min-w-0"><p class="text-sm font-semibold text-slate-800">{{ category.name }}</p><p class="mt-1 text-xs text-slate-400" dir="ltr">{{ category.slug }}</p><p class="mt-1 text-[11px] text-slate-400">{{ category.postCount }} مطلب</p></div><div class="flex gap-2"><button *appHasPermission="'blog.categories.manage'" type="button" (click)="editCategory(category)" [disabled]="busyId() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">ویرایش</button>@if (deleteConfirmId() === category.id) { <button *appHasPermission="'blog.categories.manage'" type="button" (click)="deleteCategory(category)" [disabled]="busyId() === category.id" class="rounded-lg bg-rose-600 px-3 py-2 text-xs text-white disabled:opacity-40">تأیید</button> } @else { <button *appHasPermission="'blog.categories.manage'" type="button" (click)="deleteConfirmId.set(category.id)" [disabled]="busyId() !== null" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600 disabled:opacity-40">حذف</button> }</div></div> } </div> } @else { <p class="p-10 text-center text-sm text-slate-500">دسته‌بندی‌ای ثبت نشده است.</p> }</section>
      } @else {
        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><div><h2 class="font-bold text-slate-900">تگ‌های بلاگ</h2><p class="mt-1 text-xs text-slate-500">تگ‌ها هنگام ذخیره مطالب به‌صورت خودکار ساخته می‌شوند.</p></div><form [formGroup]="tagFilter" (ngSubmit)="tagPage.set(1); loadTags()" class="flex gap-2"><input formControlName="search" placeholder="جست‌وجوی تگ" class="h-9 w-40 rounded-lg border border-slate-200 px-3 text-xs"><button type="submit" [disabled]="tagLoading()" class="rounded-lg border border-slate-200 px-3 text-xs disabled:opacity-40">جست‌وجو</button></form></div>@if (tagLoading()) { <p class="p-6 text-sm text-slate-500">در حال دریافت تگ‌ها...</p> } @else if (tags().length) { <div class="divide-y divide-slate-100">@for (tag of tags(); track tag.id) { <div class="flex items-center justify-between gap-3 px-5 py-3"><div><p class="text-sm font-semibold text-slate-800">{{ tag.name }}</p><p class="mt-1 text-[11px] text-slate-400" dir="ltr">{{ tag.slug }} · {{ tag.postCount }} مطلب</p></div>@if (tagDeleteConfirmId() === tag.id) { <div class="flex gap-2"><button *appHasPermission="'blog.categories.manage'" type="button" (click)="deleteTag(tag)" [disabled]="busyId() !== null" class="rounded-lg bg-rose-600 px-3 py-2 text-xs text-white disabled:opacity-40">تأیید حذف</button><button type="button" (click)="tagDeleteConfirmId.set(null)" class="rounded-lg border border-slate-200 px-3 py-2 text-xs">انصراف</button></div> } @else { <button *appHasPermission="'blog.categories.manage'" type="button" (click)="tagDeleteConfirmId.set(tag.id)" [disabled]="busyId() !== null" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600 disabled:opacity-40">حذف تگ</button> }</div> }</div><div class="flex items-center justify-between border-t border-slate-100 px-5 py-4"><span class="text-xs text-slate-500">صفحه {{ tagPage() }} از {{ tagTotalPages() }} · {{ tagTotalCount() }} تگ</span><div class="flex gap-2"><button type="button" (click)="changeTagPage(tagPage()-1)" [disabled]="tagPage() <= 1 || tagLoading()" class="rounded-lg border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">قبلی</button><button type="button" (click)="changeTagPage(tagPage()+1)" [disabled]="tagPage() >= tagTotalPages() || tagLoading()" class="rounded-lg border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">بعدی</button></div></div> } @else { <p class="p-10 text-center text-sm text-slate-500">تگی پیدا نشد.</p> }</section>
      }
      @if (showEditor()) { <div class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="ویرایش دسته‌بندی بلاگ"><section class="my-6 w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"><div class="flex items-center justify-between"><h2 class="text-lg font-bold text-slate-900">{{ editingCategory() ? 'ویرایش دسته‌بندی' : 'دسته‌بندی جدید' }}</h2><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-lg border border-slate-200 px-3 py-2 text-sm">بستن</button></div>@if (editorError()) { <p role="alert" class="mt-4 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{{ editorError() }}</p> }<form [formGroup]="form" (ngSubmit)="saveCategory()" class="mt-4 space-y-3"><label class="block text-xs font-semibold text-slate-600">نام دسته‌بندی<input formControlName="name"  class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label><label class="block text-xs font-semibold text-slate-600">Slug اختیاری<input formControlName="slug"  dir="ltr" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label><label class="block text-xs font-semibold text-slate-600">توضیحات<textarea formControlName="description"  rows="3" class="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm font-normal"></textarea></label><div class="flex justify-end gap-2 pt-2"><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs">انصراف</button><button *appHasPermission="'blog.categories.manage'" type="submit" [disabled]="saving() || form.invalid" class="rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold text-white disabled:opacity-40">{{ saving() ? 'در حال ذخیره...' : 'ذخیره' }}</button></div></form></section></div> }
    </section>
  `,
})
export class BlogTaxonomyPage {
  private readonly api = inject(BlogApiService);
  protected readonly activeTab = signal<'categories' | 'tags'>('categories');
  protected readonly categories = signal<BlogCategory[]>([]);
  protected readonly tags = signal<BlogTag[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly tagLoading = signal(false);
  protected readonly pageError = signal('');
  protected readonly showEditor = signal(false);
  protected readonly editingCategory = signal<BlogCategory | null>(null);
  protected readonly saving = signal(false);
  protected readonly editorError = signal('');
  protected readonly busyId = signal<number | null>(null);
  protected readonly deleteConfirmId = signal<number | null>(null);
  protected readonly tagDeleteConfirmId = signal<number | null>(null);
  protected readonly tagPage = signal(1);
  protected readonly tagTotalPages = signal(1);
  protected readonly tagTotalCount = signal(0);
  private tagRequestNumber = 0;
  protected readonly tagFilter = new FormGroup({ search: new FormControl('', { nonNullable: true }) });
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
    slug: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(100)] }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(500)] }),
  });

  constructor() { this.loadCategories(); this.loadTags(); }

  protected loadCategories(): void {
    this.isLoading.set(true);
    this.api.getCategories().subscribe({
      next: (items) => { this.categories.set(items); this.isLoading.set(false); },
      error: (error: unknown) => { this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت دسته‌بندی‌ها انجام نشد.')); },
    });
  }

  protected loadTags(): void {
    const requestId = ++this.tagRequestNumber;
    this.tagLoading.set(true);
    this.pageError.set('');
    this.api.getTags(this.tagPage(), 50, this.tagFilter.controls.search.value).subscribe({
      next: (result) => { if (requestId !== this.tagRequestNumber) return; this.tags.set(result.items); this.tagTotalPages.set(Math.max(1, result.totalPages)); this.tagTotalCount.set(result.totalCount); this.tagLoading.set(false); },
      error: (error: unknown) => { if (requestId !== this.tagRequestNumber) return; this.tagLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت تگ‌ها انجام نشد.')); },
    });
  }

  protected changeTagPage(page: number): void {
    if (page < 1 || page > this.tagTotalPages() || this.tagLoading()) return;
    this.tagPage.set(page);
    this.loadTags();
  }

  protected startCreate(): void {
    this.editingCategory.set(null);
    this.form.reset({ name: '', slug: '', description: '' });
    this.editorError.set('');
    this.showEditor.set(true);
  }

  protected editCategory(category: BlogCategory): void {
    if (this.busyId() !== null) return;
    this.editingCategory.set(category);
    this.form.reset({ name: category.name, slug: category.slug, description: category.description ?? '' });
    this.editorError.set('');
    this.showEditor.set(true);
  }

  protected saveCategory(): void {
    if (this.saving() || this.form.invalid) return;
    const value = this.form.getRawValue();
    const request = { name: value.name.trim(), slug: value.slug.trim() || null, description: value.description.trim() || null };
    this.saving.set(true);
    const current = this.editingCategory();
    const operation = current ? this.api.editCategory(current.id, { ...request, rowVersion: current.rowVersion } as EditBlogCategoryRequest) : this.api.createCategory(request);
    operation.subscribe({
      next: () => { this.saving.set(false); this.showEditor.set(false); this.loadCategories(); },
      error: (error: unknown) => { this.saving.set(false); this.editorError.set(this.errorMessage(error, 'ذخیره دسته‌بندی انجام نشد.')); },
    });
  }

  protected deleteCategory(category: BlogCategory): void {
    if (this.busyId() !== null || this.deleteConfirmId() !== category.id) return;
    this.busyId.set(category.id);
    this.api.deleteCategory(category.id).subscribe({
      next: () => { this.busyId.set(null); this.deleteConfirmId.set(null); this.loadCategories(); },
      error: (error: unknown) => { this.busyId.set(null); this.deleteConfirmId.set(null); this.pageError.set(this.errorMessage(error, 'حذف دسته‌بندی انجام نشد. ممکن است مطلبی به آن وابسته باشد.')); },
    });
  }

  protected deleteTag(tag: BlogTag): void {
    if (this.busyId() !== null || this.tagDeleteConfirmId() !== tag.id) return;
    this.busyId.set(tag.id);
    this.api.deleteTag(tag.id).subscribe({
      next: () => { this.busyId.set(null); this.tagDeleteConfirmId.set(null); this.loadTags(); },
      error: (error: unknown) => { this.busyId.set(null); this.tagDeleteConfirmId.set(null); this.pageError.set(this.errorMessage(error, 'حذف تگ انجام نشد.')); },
    });
  }

  protected closeEditor(): void { if (!this.saving()) this.showEditor.set(false); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'برای مشاهده بلاگ یا مدیریت دسته‌بندی‌ها و تگ‌ها مجوز مربوطه لازم است.';
      if (error.status === 409) return error.error?.detail ?? 'این دسته‌بندی یا تگ هم‌زمان تغییر کرده یا به مطلبی وابسته است.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
