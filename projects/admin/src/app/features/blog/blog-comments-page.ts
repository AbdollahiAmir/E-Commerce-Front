import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { BlogCommentAdmin, BlogCommentStatus, BlogCommentsApiService } from '../../core/blog/blog-comments-api.service';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
@Component({
  selector: 'app-blog-comments-page',
  imports: [ReactiveFormsModule, HasPermissionDirective],
  template: `
    <section>
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p class="text-sm font-semibold text-indigo-600">مدیریت محتوا</p><h1 class="mt-2 text-2xl font-bold text-slate-900">مدیریت دیدگاه‌ها</h1><p class="mt-2 text-sm leading-7 text-slate-500">نظرهای کاربران را بررسی، تأیید، رد یا حذف کنید.</p></div><button type="button" (click)="loadComments()" [disabled]="isLoading()" class="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold disabled:opacity-40">تازه‌سازی</button></div>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ pageError() }}</div> }
      <section class="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_180px_180px_auto]"><label class="block text-xs font-semibold text-slate-500">جست‌وجوی متن نظر<input formControlName="search"  placeholder="عبارت موردنظر..." class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"></label><label class="block text-xs font-semibold text-slate-500">وضعیت<select formControlName="status" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="all">همه</option><option value="Pending">در انتظار بررسی</option><option value="Approved">تأییدشده</option><option value="Rejected">ردشده</option></select></label><label class="block text-xs font-semibold text-slate-500">شناسه مطلب (اختیاری)<input formControlName="postId" type="number" min="1" step="1" placeholder="مثلاً ۱۲" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"></label><div class="flex items-end gap-2"><button type="submit" [disabled]="isLoading()" class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-50">فیلتر</button><button type="button" (click)="clearFilters()" [disabled]="isLoading()" class="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold disabled:opacity-50">پاک‌کردن</button></div></form></section>
      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div class="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 class="font-bold text-slate-900">دیدگاه‌ها</h2><span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} نظر</span></div>
        @if (isLoading()) { <p class="p-6 text-sm text-slate-500">در حال دریافت دیدگاه‌ها...</p> }
        @else if (comments().length) { <div class="divide-y divide-slate-100">@for (comment of comments(); track comment.id) { <article class="p-5"><div class="flex flex-wrap items-start justify-between gap-3"><div><p class="text-sm font-semibold text-slate-800">{{ comment.authorName || 'کاربر حذف‌شده' }}</p><p class="mt-1 text-xs text-slate-400">{{ formatDate(comment.createdAt) }} · <a class="font-semibold text-indigo-600" [href]="'/blog/' + comment.postSlug" target="_blank" rel="noopener noreferrer">{{ comment.postTitle }}</a></p>@if (comment.moderatedAt) { <p class="mt-1 text-[11px] text-slate-400">{{ comment.status === 'Approved' ? 'تأیید' : 'بررسی' }} توسط {{ comment.moderatedByName || 'کاربر مدیریتی' }} · {{ formatDate(comment.moderatedAt) }}</p> }</div><span [class]="statusClass(comment.status)" class="rounded-full px-3 py-1 text-xs font-semibold">{{ statusLabel(comment.status) }}</span></div><p class="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{{ comment.body }}</p>@if (comment.parentId) { <p class="mt-2 text-[11px] text-slate-400">این نظر پاسخ به دیدگاه #{{ comment.parentId }} است.</p> } @else { <p class="mt-2 text-[11px] text-slate-400">دیدگاه اصلی است؛ با حذف آن، پاسخ‌های مستقیم این دیدگاه نیز حذف می‌شوند.</p> }<div class="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">@if (comment.status !== 'Approved') { <button *appHasPermission="'blog.comments.moderate'" type="button" (click)="moderate(comment, 'approve')" [disabled]="busyId() !== null" class="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 disabled:opacity-40">{{ busyId() === comment.id ? 'در حال انجام...' : 'تأیید' }}</button> } @if (comment.status !== 'Rejected') { <button *appHasPermission="'blog.comments.moderate'" type="button" (click)="moderate(comment, 'reject')" [disabled]="busyId() !== null" class="rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 disabled:opacity-40">{{ busyId() === comment.id ? 'در حال انجام...' : 'رد' }}</button> }@if (deleteConfirmId() === comment.id) { <button *appHasPermission="'blog.comments.moderate'" type="button" (click)="deleteComment(comment)" [disabled]="busyId() !== null" class="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">تأیید حذف</button><button type="button" (click)="deleteConfirmId.set(null)" [disabled]="busyId() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs">انصراف</button> } @else { <button *appHasPermission="'blog.comments.moderate'" type="button" (click)="deleteConfirmId.set(comment.id)" [disabled]="busyId() !== null" class="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 disabled:opacity-40">حذف</button> }</div></article> }</div>
          <div class="flex items-center justify-between border-t border-slate-100 px-5 py-4"><span class="text-xs text-slate-500">صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button></div></div>
        } @else { <p class="p-12 text-center text-sm text-slate-500">دیدگاهی با این فیلترها پیدا نشد.</p> }
      </section>
    </section>
  `,
})
export class BlogCommentsPage {
  private readonly api = inject(BlogCommentsApiService);
  private requestNumber = 0;
  protected readonly filterForm = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl('all', { nonNullable: true }),
    postId: new FormControl('', { nonNullable: true }),
  });
  protected readonly comments = signal<BlogCommentAdmin[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly busyId = signal<number | null>(null);
  protected readonly deleteConfirmId = signal<number | null>(null);

  constructor() { this.loadComments(); }

  protected applyFilters(): void { this.currentPage.set(1); this.loadComments(); }
  protected clearFilters(): void { this.filterForm.reset({ search: '', status: 'all', postId: '' }); this.currentPage.set(1); this.loadComments(); }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.isLoading()) return; this.currentPage.set(page); this.loadComments(); }

  protected loadComments(): void {
    const requestId = ++this.requestNumber;
    const value = this.filterForm.getRawValue();
    this.isLoading.set(true);
    this.pageError.set('');
    const postId = Number(value.postId);
    this.api.getPaged(this.currentPage(), 20, value.status === 'all' ? undefined : value.status as BlogCommentStatus, value.search, Number.isInteger(postId) && postId > 0 ? postId : undefined).subscribe({
      next: (result) => { if (requestId !== this.requestNumber) return; this.comments.set(result.items); this.totalCount.set(result.totalCount); this.totalPages.set(Math.max(1, result.totalPages)); this.isLoading.set(false); },
      error: (error: unknown) => { if (requestId !== this.requestNumber) return; this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت دیدگاه‌ها انجام نشد.')); },
    });
  }

  protected moderate(comment: BlogCommentAdmin, action: 'approve' | 'reject'): void {
    if (this.busyId() !== null) return;
    this.busyId.set(comment.id);
    const request = action === 'approve' ? this.api.approve(comment.id) : this.api.reject(comment.id);
    request.subscribe({
      next: () => { this.busyId.set(null); this.loadComments(); },
      error: (error: unknown) => { this.busyId.set(null); this.pageError.set(this.errorMessage(error, 'تغییر وضعیت دیدگاه انجام نشد.')); },
    });
  }

  protected deleteComment(comment: BlogCommentAdmin): void {
    if (this.busyId() !== null || this.deleteConfirmId() !== comment.id) return;
    this.busyId.set(comment.id);
    this.api.delete(comment.id).subscribe({
      next: () => { this.busyId.set(null); this.deleteConfirmId.set(null); if (this.comments().length === 1 && this.currentPage() > 1) this.currentPage.update((value) => value - 1); this.loadComments(); },
      error: (error: unknown) => { this.busyId.set(null); this.deleteConfirmId.set(null); this.pageError.set(this.errorMessage(error, 'حذف دیدگاه انجام نشد.')); },
    });
  }

  protected statusLabel(status: BlogCommentStatus): string { return status === 'Pending' ? 'در انتظار بررسی' : status === 'Approved' ? 'تأییدشده' : 'ردشده'; }
  protected statusClass(status: BlogCommentStatus): string { return status === 'Approved' ? 'bg-emerald-50 text-emerald-700' : status === 'Rejected' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700'; }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(date); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'شما به مدیریت دیدگاه‌ها دسترسی ندارید.';
      if (error.status === 409) return error.error?.detail ?? 'وضعیت دیدگاه تغییر کرده است؛ فهرست را تازه‌سازی کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
