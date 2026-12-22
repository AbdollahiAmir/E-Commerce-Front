import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BlogApiService } from '../../core/blog/blog-api.service';
import { BlogCategory, BlogPostDetails, BlogPostListItem, BlogPostStatus, SaveBlogPostRequest } from '../../core/blog/blog.models';
import { MediaApiService } from '../../core/media/media-api.service';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { JalaliDatePickerComponent } from '../../shared/date-picker/jalali-date-picker.component';
import { BlogRichTextEditorComponent } from './blog-rich-text-editor.component';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
@Component({
  selector: 'app-blog-posts-page',
  imports: [ReactiveFormsModule, MediaCenterComponent, JalaliDatePickerComponent, BlogRichTextEditorComponent, HasPermissionDirective],
  template: `
    <section>
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p class="text-sm font-semibold text-indigo-600">مدیریت محتوا</p><h1 class="mt-2 text-2xl font-bold text-slate-900">مطالب بلاگ</h1><p class="mt-2 text-sm leading-7 text-slate-500">پیش‌نویس‌ها، مطالب منتشرشده و سطل زباله را مدیریت کنید.</p></div><button *appHasPermission="'blog.write'" type="button" (click)="startCreate()" [disabled]="isLoading()" class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-50">نوشتن مطلب جدید</button></div>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ pageError() }}</div> }
      <section class="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><label class="block text-xs font-semibold text-slate-500">جست‌وجو<input formControlName="search"  placeholder="عنوان یا عبارت..." class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"></label><label class="block text-xs font-semibold text-slate-500">وضعیت<select formControlName="status" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="all">همه</option><option value="Draft">پیش‌نویس</option><option value="Published">منتشرشده</option></select></label><label class="block text-xs font-semibold text-slate-500">دسته‌بندی<select formControlName="categoryId" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="all">همه دسته‌ها</option>@for (category of categories(); track category.id) { <option [value]="category.id">{{ category.name }}</option> }</select></label><label class="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-700"><input type="checkbox" formControlName="mine" class="size-4 accent-indigo-600"> فقط مطالب من</label><div class="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-4"><button *appHasPermission="'blog.delete'" type="button" (click)="filterForm.controls.trash.setValue(!filterForm.controls.trash.value); applyFilters()" [attr.aria-pressed]="filterForm.controls.trash.value" [class]="filterForm.controls.trash.value ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-600'" class="h-10 rounded-xl border px-4 text-xs font-semibold">سطل زباله</button><button type="submit" [disabled]="isLoading()" class="h-10 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-50">اعمال فیلتر</button><button type="button" (click)="clearFilters()" [disabled]="isLoading()" class="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold disabled:opacity-50">پاک‌کردن</button></div></form></section>
      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div class="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 class="font-bold text-slate-900">{{ filterForm.controls.trash.value ? 'سطل زباله مطالب' : 'فهرست مطالب' }}</h2><span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} مطلب</span></div>
        @if (isLoading()) { <div class="p-6 text-sm text-slate-500">در حال دریافت مطالب...</div> }
        @else if (posts().length) {
          <div class="hidden overflow-x-auto md:block"><table class="w-full min-w-[900px] text-right"><thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-5 py-4">مطلب</th><th class="px-4 py-4">دسته‌بندی</th><th class="px-4 py-4">نویسنده</th><th class="px-4 py-4">بازدید</th><th class="px-4 py-4">وضعیت</th><th class="px-4 py-4">تاریخ</th><th class="px-5 py-4">عملیات</th></tr></thead><tbody class="divide-y divide-slate-100">@for (post of posts(); track post.id) { <tr><td class="px-5 py-4"><div class="flex items-center gap-3">@if (post.coverMediaId) { <img [src]="coverUrl(post.coverMediaId)" [alt]="post.title" loading="lazy" decoding="async" class="size-12 rounded-lg bg-slate-100 object-cover"> }<div class="min-w-0"><p class="max-w-xs truncate text-sm font-semibold text-slate-800">{{ post.title }}</p><p class="mt-1 text-[11px] text-slate-400" dir="ltr">{{ post.slug }}</p></div></div></td><td class="px-4 py-4 text-sm text-slate-600">{{ post.categoryName || 'بدون دسته' }}</td><td class="px-4 py-4 text-sm text-slate-600">{{ post.authorName || '—' }}</td><td class="px-4 py-4 text-sm text-slate-600">{{ post.viewCount.toLocaleString('fa-IR') }}</td><td class="px-4 py-4"><span [class]="post.deletedAt ? 'bg-rose-50 text-rose-700' : post.status === 'Published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="rounded-full px-3 py-1 text-xs font-semibold">{{ post.deletedAt ? 'حذف‌شده' : statusLabel(post.status, post.isScheduled) }}</span></td><td class="px-4 py-4 text-xs text-slate-500">{{ formatDate(post.isScheduled && post.publishedAt ? post.publishedAt : post.updatedAt || post.createdAt) }}</td><td class="px-5 py-4"><div class="flex flex-wrap gap-2">@if (post.deletedAt) { <button *appHasPermission="'blog.delete'" type="button" (click)="restorePost(post)" [disabled]="actionBusyId() === post.id" class="rounded-lg border border-emerald-200 px-3 py-2 text-xs text-emerald-700 disabled:opacity-40">بازیابی</button><button *appHasPermission="'blog.delete'" type="button" (click)="permanentDeletePost(post)" [disabled]="actionBusyId() !== null" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600 disabled:opacity-40">{{ deleteConfirmId() === post.id ? 'تأیید حذف دائمی' : 'حذف دائمی' }}</button> } @else { <button *appHasPermission="'blog.write'" type="button" (click)="editPost(post)" [disabled]="editorLoadingId() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">{{ editorLoadingId() === post.id ? 'در حال دریافت...' : 'ویرایش' }}</button>@if (post.status === 'Published') { <button *appHasPermission="'blog.publish'" type="button" (click)="togglePublication(post)" [disabled]="actionBusyId() !== null" class="rounded-lg border border-amber-200 px-3 py-2 text-xs text-amber-700 disabled:opacity-40">لغو انتشار</button> } @else { <button *appHasPermission="'blog.publish'" type="button" (click)="togglePublication(post)" [disabled]="actionBusyId() !== null" class="rounded-lg border border-emerald-200 px-3 py-2 text-xs text-emerald-700 disabled:opacity-40">انتشار</button> }<button *appHasPermission="'blog.delete'" type="button" (click)="deletePost(post)" [disabled]="actionBusyId() === post.id" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600 disabled:opacity-40">{{ deleteConfirmId() === post.id ? 'تأیید حذف' : 'حذف' }}</button> }</div></td></tr> }</tbody></table></div>
          <div class="space-y-3 p-4 md:hidden">@for (post of posts(); track post.id) { <article class="rounded-xl border border-slate-100 p-4"><div class="flex items-start justify-between gap-3"><div class="min-w-0"><div class="flex items-center gap-3">@if (post.coverMediaId) { <img [src]="coverUrl(post.coverMediaId)" [alt]="post.title" loading="lazy" decoding="async" class="size-12 rounded-lg bg-slate-100 object-cover"> }<div class="min-w-0"><h3 class="text-sm font-bold text-slate-800">{{ post.title }}</h3><p class="mt-1 truncate text-xs text-slate-400" dir="ltr">{{ post.slug }}</p></div></div></div><span [class]="post.deletedAt ? 'bg-rose-50 text-rose-700' : post.status === 'Published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="shrink-0 rounded-full px-2 py-1 text-[10px]">{{ post.deletedAt ? 'حذف‌شده' : statusLabel(post.status, post.isScheduled) }}</span></div><p class="mt-2 text-xs text-slate-500">{{ post.categoryName || 'بدون دسته' }} · {{ post.authorName || '—' }}</p><div class="mt-3 flex flex-wrap gap-2">@if (post.deletedAt) { <button *appHasPermission="'blog.delete'" type="button" (click)="restorePost(post)" [disabled]="actionBusyId() !== null" class="rounded-lg border border-emerald-200 px-3 py-2 text-xs text-emerald-700">بازیابی</button><button *appHasPermission="'blog.delete'" type="button" (click)="permanentDeletePost(post)" [disabled]="actionBusyId() !== null" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600">{{ deleteConfirmId() === post.id ? 'تأیید حذف دائمی' : 'حذف دائمی' }}</button> } @else { <button *appHasPermission="'blog.write'" type="button" (click)="editPost(post)" [disabled]="editorLoadingId() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs">ویرایش</button>@if (post.status === 'Published') { <button *appHasPermission="'blog.publish'" type="button" (click)="togglePublication(post)" [disabled]="actionBusyId() !== null" class="rounded-lg border border-amber-200 px-3 py-2 text-xs text-amber-700">لغو انتشار</button> } @else { <button *appHasPermission="'blog.publish'" type="button" (click)="togglePublication(post)" [disabled]="actionBusyId() !== null" class="rounded-lg border border-emerald-200 px-3 py-2 text-xs text-emerald-700">انتشار</button> }<button *appHasPermission="'blog.delete'" type="button" (click)="deletePost(post)" [disabled]="actionBusyId() !== null" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600">{{ deleteConfirmId() === post.id ? 'تأیید حذف' : 'حذف' }}</button> }</div></article> }</div>
          <div class="flex items-center justify-between border-t border-slate-100 px-5 py-4"><span class="text-xs text-slate-500">صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button></div></div>
        } @else { <div class="px-5 py-16 text-center"><h3 class="font-bold text-slate-900">مطلبی پیدا نشد</h3><p class="mt-2 text-sm text-slate-500">فیلترها را تغییر دهید یا مطلب جدیدی بنویسید.</p></div> }
      </section>

      @if (showEditor()) {
        <div class="fixed inset-0 z-[80] overflow-y-auto bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="ویرایش مطلب بلاگ"><section class="mx-auto my-4 max-w-4xl rounded-2xl bg-white p-5 shadow-xl sm:p-7">
          <div class="flex items-start justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">مدیریت محتوا</p><h2 class="mt-1 text-xl font-bold text-slate-900">{{ editingPost() ? 'ویرایش مطلب' : 'نوشتن مطلب' }}</h2></div><button type="button" (click)="closeEditor()" [disabled]="saving() || actionBusyId() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">بستن</button></div>
          @if (editorError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm leading-6 text-rose-700">{{ editorError() }}</p> }
          <div class="mt-5 grid grid-cols-3 gap-2">@for (label of ['مشخصات','محتوا','تنظیمات']; track $index) { <button type="button" (click)="editorStep.set($index)" [disabled]="$index > editorStep()" [class.bg-indigo-600]="editorStep()===$index" [class.text-white]="editorStep()===$index" class="rounded-lg bg-slate-100 px-2 py-2 text-xs font-semibold">{{ label }}</button> }</div>
          <form [formGroup]="form" (ngSubmit)="savePost()" class="mt-5 space-y-4">
            @if (editorStep() === 0) {
            <label class="block text-xs font-semibold text-slate-600">عنوان مطلب<input formControlName="title"  class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal"></label>
            <div class="grid gap-3 sm:grid-cols-2"><label class="block text-xs font-semibold text-slate-600">نشانی مطلب (اختیاری)<input formControlName="slug"  dir="ltr" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal"></label><label class="block text-xs font-semibold text-slate-600">دسته‌بندی<select formControlName="categoryId" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal"><option value="">بدون دسته‌بندی</option>@for (category of categories(); track category.id) { <option [value]="category.id">{{ category.name }}</option> }</select></label></div>
            <label class="block text-xs font-semibold text-slate-600">خلاصه<textarea formControlName="summary"  rows="2" class="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal"></textarea></label>
            }
            @if (editorStep() === 1) {
            <section class="rounded-xl border border-slate-200 p-4"><h3 class="text-sm font-bold text-slate-800">تصویر شاخص</h3><app-media-center label="انتخاب تصویر شاخص" [selectedIds]="coverMediaId() ? [coverMediaId()!] : []" (selectedIdsChange)="setCover($event)" /><label class="mt-3 block text-xs font-semibold text-slate-600">متن جایگزین تصویر (Alt)<input formControlName="coverAlt"  class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label></section>
            <section class="space-y-2"><label class="block text-xs font-semibold text-slate-600">متن مقاله</label><app-blog-rich-text-editor [value]="form.controls.content.value" (valueChange)="updateContent($event)" /></section>
            }
            @if (editorStep() === 2) {
            <label class="block text-xs font-semibold text-slate-600">تگ‌ها (با ویرگول جدا کنید)<input formControlName="tagNames"  placeholder="آموزش, راهنما, فروشگاه" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
            <div class="grid gap-3 sm:grid-cols-2"><label class="block text-xs font-semibold text-slate-600">عنوان سئو<input formControlName="metaTitle"  class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label><label class="block text-xs font-semibold text-slate-600">توضیحات سئو<input formControlName="metaDescription"  class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label><p class="text-[11px] leading-5 text-slate-400 sm:col-span-2">اگر این فیلدها را در ویرایش خالی بگذارید، مقدار قبلی حفظ می‌شود؛ این رفتار مطابق قرارداد فعلی سرویس است.</p></div>
            <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4"><div class="flex flex-wrap gap-2"><button *appHasPermission="'blog.write'" type="submit" [disabled]="saving() || actionBusyId() !== null || form.invalid" class="h-10 rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white disabled:opacity-40">{{ saving() ? 'در حال ذخیره...' : 'ذخیره پیش‌نویس' }}</button>@if (editingPost()?.isScheduled && editingPost()?.publishedAt) { <span class="self-center text-xs text-slate-500">زمان انتشار برنامه‌ریزی‌شده: {{ formatDate(editingPost()!.publishedAt!) }}</span> } @if (editingPost() && !editingPost()?.deletedAt) { @if (editingPost()?.status === 'Published') { <button *appHasPermission="'blog.publish'" type="button" (click)="unpublishPost()" [disabled]="actionBusyId() !== null" class="h-10 rounded-xl border border-amber-200 px-4 text-xs font-semibold text-amber-700 disabled:opacity-40">لغو انتشار</button> } @else { <button *appHasPermission="'blog.publish'" type="button" (click)="publishPost()" [disabled]="actionBusyId() !== null" class="h-10 rounded-xl border border-emerald-200 px-4 text-xs font-semibold text-emerald-700 disabled:opacity-40">انتشار فوری</button> } }</div><button type="button" (click)="closeEditor()" [disabled]="saving() || actionBusyId() !== null" class="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold disabled:opacity-40">انصراف</button></div>
            @if (editingPost() && editingPost()?.status !== 'Published') { <div *appHasPermission="'blog.publish'" class="mt-3 rounded-xl bg-slate-50 p-3"><label class="block text-xs font-semibold text-slate-600">زمان‌بندی انتشار (اختیاری)<app-jalali-date-picker class="mt-2 block sm:max-w-xs" [showTime]="true" [value]="publishAt()" (valueChange)="publishAt.set($event)" /></label><button *appHasPermission="'blog.publish'" type="button" (click)="publishPost()" [disabled]="actionBusyId() !== null || !publishAt()" class="mt-2 rounded-lg border border-emerald-200 px-4 py-2 text-xs font-semibold text-emerald-700 disabled:opacity-40">زمان‌بندی انتشار</button></div> }
            }
            <div class="flex justify-between gap-2 border-t border-slate-100 pt-4"><button type="button" (click)="previousEditorStep()" [disabled]="editorStep()===0" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">مرحله قبل</button><button type="button" (click)="nextEditorStep()" [disabled]="editorStep()===2" class="rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold text-white disabled:opacity-40">مرحله بعد</button></div>
          </form>
        </section></div>
      }
    </section>
  `,
})
export class BlogPostsPage {
  private readonly api = inject(BlogApiService);
  private readonly mediaApi = inject(MediaApiService);
  private requestNumber = 0;

  protected readonly filterForm = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl('all', { nonNullable: true }),
    categoryId: new FormControl('all', { nonNullable: true }),
    mine: new FormControl(false, { nonNullable: true }),
    trash: new FormControl(false, { nonNullable: true }),
  });
  protected readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(200)] }),
    slug: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(200)] }),
    summary: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(500)] }),
    content: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(200000)] }),
    coverAlt: new FormControl('', { nonNullable: true }),
    categoryId: new FormControl('', { nonNullable: true }),
    tagNames: new FormControl('', { nonNullable: true }),
    metaTitle: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(200)] }),
    metaDescription: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(320)] }),
  });
  protected readonly posts = signal<BlogPostListItem[]>([]);
  protected readonly categories = signal<BlogCategory[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly showEditor = signal(false);
  protected readonly editorStep = signal(0);
  protected readonly editingPost = signal<BlogPostDetails | null>(null);
  protected readonly editorLoadingId = signal<number | null>(null);
  protected readonly editorError = signal('');
  protected readonly saving = signal(false);
  protected readonly coverMediaId = signal<string | null>(null);
  protected readonly publishAt = signal('');
  protected readonly actionBusyId = signal<number | null>(null);
  protected readonly deleteConfirmId = signal<number | null>(null);
  
  constructor() { this.loadCategories(); this.loadPosts(); }

  private loadCategories(): void {
    this.api.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: (error: unknown) => this.pageError.set(this.errorMessage(error, 'دریافت دسته‌بندی‌های بلاگ انجام نشد.')),
    });
  }

  protected applyFilters(): void { this.currentPage.set(1); this.loadPosts(); }
  protected clearFilters(): void { this.filterForm.reset({ search: '', status: 'all', categoryId: 'all', mine: false, trash: false }); this.currentPage.set(1); this.loadPosts(); }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.isLoading()) return; this.currentPage.set(page); this.loadPosts(); }

  protected loadPosts(): void {
    const requestId = ++this.requestNumber;
    const value = this.filterForm.getRawValue();
    const categoryId = Number(value.categoryId);
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getPaged(this.currentPage(), 20, {
      search: value.search.trim(),
      status: value.status === 'all' ? undefined : value.status as BlogPostStatus,
      categoryId: Number.isInteger(categoryId) && categoryId > 0 ? categoryId : undefined,
      mine: value.mine,
      trash: value.trash,
    }).subscribe({
      next: (result) => { if (requestId !== this.requestNumber) return; this.posts.set(result.items); this.totalCount.set(result.totalCount); this.totalPages.set(Math.max(1, result.totalPages)); this.isLoading.set(false); },
      error: (error: unknown) => { if (requestId !== this.requestNumber) return; this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت مطالب بلاگ انجام نشد.')); },
    });
  }

  protected previousEditorStep(): void { this.editorStep.update(step => Math.max(0, step - 1)); }
  protected nextEditorStep(): void {
    if (this.editorStep() === 0) { this.form.controls.title.markAsTouched(); if (this.form.controls.title.invalid) { this.editorError.set('عنوان مطلب را وارد کنید.'); return; } }
    if (this.editorStep() === 1) { this.form.controls.content.markAsTouched(); if (this.form.controls.content.invalid) { this.editorError.set('متن مقاله را وارد کنید.'); return; } }
    this.editorError.set(''); this.editorStep.update(step => Math.min(2, step + 1));
  }

  protected startCreate(): void {
    this.editorStep.set(0);
    this.editingPost.set(null);
    this.form.reset({ title: '', slug: '', summary: '', content: '', coverAlt: '', categoryId: '', tagNames: '', metaTitle: '', metaDescription: '' });
    this.coverMediaId.set(null);
    this.form.controls.coverAlt.setValidators([Validators.maxLength(200)]);
    this.form.controls.coverAlt.updateValueAndValidity();
    this.publishAt.set('');
    this.editorError.set('');
    this.showEditor.set(true);
  }

  protected editPost(post: BlogPostListItem): void {
    this.editorStep.set(0);
    if (this.editorLoadingId() !== null || this.saving()) return;
    this.editorLoadingId.set(post.id);
    this.api.getById(post.id).subscribe({
      next: (detail) => {
        this.editorLoadingId.set(null);
        this.editingPost.set(detail);
        this.form.reset({ title: detail.title, slug: detail.slug, summary: detail.summary ?? '', content: detail.content, coverAlt: detail.coverAlt ?? '', categoryId: detail.categoryId?.toString() ?? '', tagNames: detail.tagNames.join(', '), metaTitle: detail.metaTitle ?? '', metaDescription: detail.metaDescription ?? '' });
        this.coverMediaId.set(detail.coverMediaId);
                this.form.controls.coverAlt.setValidators(detail.coverMediaId ? [Validators.required, Validators.maxLength(200)] : [Validators.maxLength(200)]);
        this.form.controls.coverAlt.updateValueAndValidity();
        this.publishAt.set('');
        this.editorError.set('');
        this.showEditor.set(true);
      },
      error: (error: unknown) => { this.editorLoadingId.set(null); this.pageError.set(this.errorMessage(error, 'دریافت جزئیات مطلب انجام نشد.')); },
    });
  }

  protected setCover(ids: string[]): void {
    const selected = ids[0] ?? null;
    this.coverMediaId.set(selected);
        this.form.controls.coverAlt.setValidators(selected ? [Validators.required, Validators.maxLength(250)] : [Validators.maxLength(250)]);
    if (!selected) this.form.controls.coverAlt.setValue('');
    this.form.controls.coverAlt.updateValueAndValidity();
  }

  protected updateContent(value: string): void {
    this.form.controls.content.setValue(value);
    this.form.controls.content.markAsDirty();
    this.form.controls.content.updateValueAndValidity();
  }

  protected savePost(): void {
    if (this.saving() || this.form.invalid) return;
    const value = this.form.getRawValue();
    const tags = [...new Set(value.tagNames.split(',').map((tag) => tag.trim()).filter(Boolean))];
    if (tags.length > 10 || tags.some((tag) => tag.length > 40)) {
      this.editorError.set('حداکثر ۱۰ تگ مجاز است و طول هر تگ نباید بیشتر از ۴۰ نویسه باشد.');
      return;
    }
    if (this.coverMediaId() && !value.coverAlt.trim()) {
      this.form.controls.coverAlt.markAsTouched();
      this.editorError.set('برای تصویر شاخص، متن جایگزین الزامی است.');
      return;
    }
    const categoryId = Number(value.categoryId);
    const current = this.editingPost();
    const request: SaveBlogPostRequest = {
      title: value.title.trim(),
      slug: value.slug.trim() || null,
      summary: value.summary.trim() || null,
      content: value.content,
      coverMediaId: this.coverMediaId(),
      coverAlt: this.coverMediaId() ? value.coverAlt.trim() : null,
      categoryId: Number.isInteger(categoryId) && categoryId > 0 ? categoryId : null,
      tagNames: tags,
      metaTitle: value.metaTitle.trim() || current?.metaTitle || null,
      metaDescription: value.metaDescription.trim() || current?.metaDescription || null,
    };
    this.saving.set(true);
    this.editorError.set('');
    const operation = current ? this.api.edit(current.id, { ...request, rowVersion: current.rowVersion }) : this.api.create(request);
    operation.subscribe({
      next: (updated) => { this.saving.set(false); this.editingPost.set(updated); this.showEditor.set(true); this.loadPosts(); },
      error: (error: unknown) => { this.saving.set(false); this.editorError.set(this.errorMessage(error, 'ذخیره مطلب انجام نشد.')); },
    });
  }

  protected publishPost(): void {
    const post = this.editingPost();
    if (!post || this.actionBusyId() !== null) return;
    const publishAt = this.publishAt();
    const scheduled = publishAt ? new Date(publishAt) : null;
    if (scheduled && Number.isNaN(scheduled.getTime())) { this.editorError.set('زمان انتشار معتبر نیست.'); return; }
    this.actionBusyId.set(post.id);
    this.editorError.set('');
    this.api.publish(post.id, { publishAt: scheduled ? scheduled.toISOString() : null }).subscribe({
      next: (updated) => { this.actionBusyId.set(null); this.editingPost.set(updated); this.publishAt.set(''); this.loadPosts(); },
      error: (error: unknown) => { this.actionBusyId.set(null); this.editorError.set(this.errorMessage(error, 'انتشار مطلب انجام نشد.')); },
    });
  }

  protected togglePublication(post: BlogPostListItem): void {
    if (this.actionBusyId() !== null) return;
    this.actionBusyId.set(post.id);
    const request = post.status === 'Published' ? this.api.unpublish(post.id) : this.api.publish(post.id, { publishAt: null });
    request.subscribe({
      next: () => { this.actionBusyId.set(null); this.loadPosts(); },
      error: (error: unknown) => { this.actionBusyId.set(null); this.pageError.set(this.errorMessage(error, 'تغییر وضعیت انتشار مطلب انجام نشد.')); },
    });
  }

  protected unpublishPost(): void {
    const post = this.editingPost();
    if (!post || this.actionBusyId() !== null) return;
    this.actionBusyId.set(post.id);
    this.api.unpublish(post.id).subscribe({
      next: (updated) => { this.actionBusyId.set(null); this.editingPost.set(updated); this.loadPosts(); },
      error: (error: unknown) => { this.actionBusyId.set(null); this.editorError.set(this.errorMessage(error, 'لغو انتشار مطلب انجام نشد.')); },
    });
  }

  protected deletePost(post: BlogPostListItem): void {
    if (this.actionBusyId() !== null) return;
    if (this.deleteConfirmId() !== post.id) { this.deleteConfirmId.set(post.id); return; }
    this.actionBusyId.set(post.id);
    this.api.delete(post.id).subscribe({
      next: () => { this.actionBusyId.set(null); this.deleteConfirmId.set(null); this.loadPosts(); },
      error: (error: unknown) => { this.actionBusyId.set(null); this.deleteConfirmId.set(null); this.pageError.set(this.errorMessage(error, 'حذف مطلب انجام نشد.')); },
    });
  }

  protected restorePost(post: BlogPostListItem): void {
    if (this.actionBusyId() !== null) return;
    this.actionBusyId.set(post.id);
    this.api.restore(post.id).subscribe({
      next: () => { this.actionBusyId.set(null); this.loadPosts(); },
      error: (error: unknown) => { this.actionBusyId.set(null); this.pageError.set(this.errorMessage(error, 'بازیابی مطلب انجام نشد.')); },
    });
  }

  protected permanentDeletePost(post: BlogPostListItem): void {
    if (this.actionBusyId() !== null) return;
    if (this.deleteConfirmId() !== post.id) { this.deleteConfirmId.set(post.id); return; }
    this.actionBusyId.set(post.id);
    this.api.permanentDelete(post.id).subscribe({
      next: () => { this.actionBusyId.set(null); this.deleteConfirmId.set(null); this.loadPosts(); },
      error: (error: unknown) => { this.actionBusyId.set(null); this.deleteConfirmId.set(null); this.pageError.set(this.errorMessage(error, 'حذف دائمی مطلب انجام نشد.')); },
    });
  }

  protected closeEditor(): void { if (!this.saving() && this.actionBusyId() === null) this.showEditor.set(false); }
  protected statusLabel(status: BlogPostStatus, scheduled: boolean): string { return status === 'Draft' ? 'پیش‌نویس' : scheduled ? 'زمان‌بندی‌شده' : 'منتشرشده'; }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date); }
  protected coverUrl(id: string): string { return this.mediaApi.fileUrl(id, true); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'مجوز لازم برای این عملیات را ندارید. نوشتن، انتشار، مدیریت همه مطالب و حذف، مجوزهای جداگانه دارند.';
      if (error.status === 409) return error.error?.detail ?? 'مطلب هم‌زمان تغییر کرده یا در وضعیت فعلی قابل انجام نیست؛ اطلاعات را تازه‌سازی کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
