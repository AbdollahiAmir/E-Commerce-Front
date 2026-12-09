import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { catchError, of } from 'rxjs';
import { AuthService } from '../../../../../admin/src/app/core/auth/auth.service';
import { BlogApiService } from '../../../../../admin/src/app/core/blog/blog-api.service';
import { PublicBlogComment, PublicBlogPost } from '../../../../../admin/src/app/core/blog/blog.models';
import { MediaApiService } from '../../../../../admin/src/app/core/media/media-api.service';

import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-blog-detail-page',
  imports: [IconComponent, ReactiveFormsModule, RouterLink],
  template: `
    @if (isLoading()) { <div class="mx-auto max-w-3xl space-y-4"><div class="h-8 w-2/3 animate-pulse rounded bg-slate-100"></div><div class="aspect-[16/9] animate-pulse rounded-2xl bg-slate-100"></div><div class="h-4 animate-pulse rounded bg-slate-100"></div><div class="h-4 w-4/5 animate-pulse rounded bg-slate-100"></div></div> }
    @else if (pageError()) { <div role="alert" class="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm leading-7 text-rose-700">{{ pageError() }}<a routerLink="/blog" class="ms-2 font-bold underline">بازگشت به مقالات</a></div> }
    @else if (post(); as article) {
      <article class="mx-auto max-w-4xl">
        <a routerLink="/blog" class="text-sm font-semibold text-indigo-600"><app-icon name="arrow-left" size="15" /> بازگشت به مقالات</a>
        <header class="mt-5"><div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">@if (article.categoryName) { <span class="rounded-full bg-indigo-50 px-3 py-1 font-semibold text-indigo-700">{{ article.categoryName }}</span> }<span>{{ formatDate(article.publishedAt) }}</span><span>·</span><span>{{ article.viewCount.toLocaleString('fa-IR') }} بازدید</span><span>·</span><span>{{ article.authorName || 'تحریریه' }}</span></div><h1 class="mt-4 text-3xl leading-[1.7] font-bold text-slate-900 sm:text-4xl">{{ article.title }}</h1>@if (article.summary) { <p class="mt-4 text-base leading-9 text-slate-600">{{ article.summary }}</p> }</header>
        @if (article.coverMediaId) { <img [src]="coverUrl(article.coverMediaId)" [alt]="article.coverAlt || article.title" fetchpriority="high" decoding="async" class="mt-7 max-h-[520px] w-full rounded-2xl bg-slate-100 object-cover"> }
        <div class="blog-content mt-8 text-base leading-9 text-slate-700" [innerHTML]="article.content"></div>
        @if (article.tags.length) { <div class="mt-8 flex flex-wrap gap-2 border-t border-slate-200 pt-5">@for (tag of article.tags; track tag.slug) { <a [routerLink]="['/blog']" [queryParams]="{tag: tag.slug}" class="rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"># {{ tag.name }}</a> }</div> }
        @if (article.previous || article.next) { <nav class="mt-8 grid gap-3 sm:grid-cols-2"><div>@if (article.previous) { <a [routerLink]="['/blog', article.previous.slug]" class="block rounded-xl border border-slate-200 bg-white p-4 hover:border-indigo-200"><span class="text-[11px] text-slate-400">مطلب قبلی</span><span class="mt-1 block text-sm font-semibold text-slate-800">{{ article.previous.title }}</span></a> }</div><div>@if (article.next) { <a [routerLink]="['/blog', article.next.slug]" class="block rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-indigo-200"><span class="text-[11px] text-slate-400">مطلب بعدی</span><span class="mt-1 block text-sm font-semibold text-slate-800">{{ article.next.title }}</span></a> }</div></nav> }
        @if (article.related.length) { <section class="mt-10"><h2 class="text-xl font-bold text-slate-900">مطالب مرتبط</h2><div class="mt-4 grid gap-3 sm:grid-cols-2">@for (related of article.related; track related.slug) { <a [routerLink]="['/blog', related.slug]" class="rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-800 hover:border-indigo-200 hover:text-indigo-700">{{ related.title }}</a> }</div></section> }
        <section class="mt-12 border-t border-slate-200 pt-8"><div class="flex items-center justify-between gap-3"><h2 class="text-xl font-bold text-slate-900">دیدگاه‌ها</h2><span class="text-xs text-slate-400">{{ article.commentCount.toLocaleString('fa-IR') }} دیدگاه</span></div>
          @if (commentMessage()) { <p class="mt-4 rounded-xl bg-emerald-50 p-3 text-sm leading-6 text-emerald-700">{{ commentMessage() }}</p> }
          @if (commentError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm leading-6 text-rose-700">{{ commentError() }}</p> }
          @if (isCustomer()) {
            <form (ngSubmit)="submitComment()" class="mt-4 rounded-2xl border border-slate-200 bg-white p-4"><div class="flex items-center justify-between gap-3"><label for="comment-body" class="text-sm font-semibold text-slate-700">{{ replyTo() ? 'پاسخ به دیدگاه' : 'دیدگاه شما' }}</label>@if (replyTo()) { <button type="button" (click)="replyTo.set(null)" class="text-xs text-slate-500">لغو پاسخ</button> }</div><textarea id="comment-body" [formControl]="commentBody"  rows="4" placeholder="نظر خود را بنویسید..." class="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm leading-7 outline-none focus:border-indigo-500"></textarea><div class="mt-3 flex items-center justify-between gap-3"><span class="text-[11px] text-slate-400">نظر شما ممکن است قبل از نمایش نیاز به تأیید داشته باشد.</span><button type="submit" [disabled]="commentBusy() || commentBody.invalid" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-40">{{ commentBusy() ? 'در حال ارسال...' : 'ارسال دیدگاه' }}</button></div></form>
          } @else if (!isAuthenticated()) { <div class="mt-4 rounded-xl bg-slate-100 p-4 text-sm text-slate-600">برای ثبت دیدگاه ابتدا <a routerLink="/login" class="font-bold text-indigo-600 underline">وارد حساب مشتری</a> شوید.</div> }
          @if (commentsLoading()) { <p class="mt-5 text-sm text-slate-500">در حال دریافت دیدگاه‌ها...</p> }
          @else if (comments().length) { <div class="mt-5 space-y-4">@for (comment of comments(); track comment.id) { <article class="rounded-xl border border-slate-200 bg-white p-4"><div class="flex items-center justify-between gap-3"><p class="text-sm font-bold text-slate-800">{{ comment.authorName }}</p><time class="text-[11px] text-slate-400">{{ formatDate(comment.createdAt) }}</time></div><p class="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{{ comment.body }}</p>@if (isCustomer() && comment.parentId === null) { <button type="button" (click)="replyTo.set(comment.id)" class="mt-3 text-xs font-semibold text-indigo-600">پاسخ به این دیدگاه</button> }@if (comment.replies.length) { <div class="mt-4 space-y-3 border-r-2 border-indigo-100 pr-4">@for (reply of comment.replies; track reply.id) { <div><div class="flex items-center justify-between gap-3"><p class="text-xs font-bold text-slate-700">{{ reply.authorName }}</p><time class="text-[10px] text-slate-400">{{ formatDate(reply.createdAt) }}</time></div><p class="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">{{ reply.body }}</p></div> }</div> }</article> }</div><div class="mt-5 flex justify-center"><button type="button" (click)="loadMoreComments()" [disabled]="commentsLoading() || !hasMoreComments()" class="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600 disabled:opacity-40">{{ hasMoreComments() ? 'نمایش دیدگاه‌های بیشتر' : 'همه دیدگاه‌ها نمایش داده شد' }}</button></div> }
          @else { <p class="mt-5 rounded-xl bg-slate-100 p-5 text-center text-sm text-slate-500">هنوز دیدگاهی ثبت نشده است.</p> }
        </section>
      </article>
    }
  `,
})
export class BlogDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(BlogApiService);
  private readonly mediaApi = inject(MediaApiService);
  private readonly auth = inject(AuthService);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private currentSlug = '';
  protected readonly post = signal<PublicBlogPost | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly comments = signal<PublicBlogComment[]>([]);
  protected readonly commentsLoading = signal(false);
  protected readonly commentBusy = signal(false);
  protected readonly commentError = signal('');
  protected readonly commentMessage = signal('');
  protected readonly replyTo = signal<number | null>(null);
  protected readonly commentBody = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  protected readonly currentCommentPage = signal(1);
  protected readonly totalCommentPages = signal(1);
  protected readonly hasMoreComments = computed(() => this.currentCommentPage() < this.totalCommentPages());
  protected readonly isCustomer = computed(() => {
    const roles = this.auth.currentUser()?.roles ?? [];
    return roles.length === 1 && roles[0] === 'Customer';
  });
  protected readonly isAuthenticated = computed(() => this.auth.isAuthenticated);

  constructor() {
    if (this.auth.isAuthenticated && !this.auth.currentUser()) {
      this.auth.loadCurrentUser().pipe(catchError(() => { this.auth.clearSession(); return of(null); })).subscribe();
    }
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      if (slug) this.loadPost(slug);
    });
  }

  private loadPost(slug: string): void {
    this.currentSlug = slug;
    this.isLoading.set(true);
    this.pageError.set('');
    this.comments.set([]);
    this.currentCommentPage.set(1);
    this.api.getPublishedBySlug(slug).subscribe({
      next: (article) => {
        this.post.set(article);
        this.isLoading.set(false);
        this.title.setTitle(article.metaTitle || article.title);
        if (article.metaDescription) this.meta.updateTag({ name: 'description', content: article.metaDescription });
        if (article.noIndex) this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
        this.api.registerView(slug).subscribe({ error: () => undefined });
        this.loadComments();
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.pageError.set(error instanceof HttpErrorResponse && error.status === 404 ? 'این مطلب پیدا نشد یا دیگر منتشر نیست.' : 'دریافت مطلب انجام نشد. دوباره تلاش کنید.');
      },
    });
  }

  protected loadComments(): void {
    if (this.commentsLoading()) return;
    this.commentsLoading.set(true);
    this.api.getPublicComments(this.currentSlug, this.currentCommentPage(), 20).subscribe({
      next: (result) => {
        this.comments.update((current) => [...current, ...result.items]);
        this.totalCommentPages.set(Math.max(1, result.totalPages));
        this.commentsLoading.set(false);
      },
      error: () => { this.commentsLoading.set(false); this.commentError.set('دریافت دیدگاه‌ها انجام نشد.'); },
    });
  }

  protected loadMoreComments(): void {
    if (!this.hasMoreComments() || this.commentsLoading()) return;
    this.currentCommentPage.update((page) => page + 1);
    this.loadComments();
  }

  protected submitComment(): void {
    if (!this.isCustomer() || this.commentBusy() || this.commentBody.invalid) return;
    this.commentBusy.set(true);
    this.commentError.set('');
    this.commentMessage.set('');
    this.api.createPublicComment(this.currentSlug, this.commentBody.value.trim(), this.replyTo()).subscribe({
      next: (result) => {
        this.commentBusy.set(false);
        this.commentBody.setValue('');
        this.replyTo.set(null);
        this.commentMessage.set(result.status === 'Approved' ? 'دیدگاه شما ثبت و منتشر شد.' : 'دیدگاه شما ثبت شد و پس از بررسی نمایش داده می‌شود.');
        this.currentCommentPage.set(1);
        this.comments.set([]);
        this.loadComments();
      },
      error: (error: unknown) => {
        this.commentBusy.set(false);
        this.commentError.set(error instanceof HttpErrorResponse ? error.error?.detail ?? 'ثبت دیدگاه انجام نشد.' : 'ثبت دیدگاه انجام نشد.');
      },
    });
  }

  protected coverUrl(id: string): string { return this.mediaApi.fileUrl(id, true); }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(date); }
}
