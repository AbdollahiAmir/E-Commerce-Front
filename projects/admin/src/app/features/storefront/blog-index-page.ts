import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BlogApiService } from '../../core/blog/blog-api.service';
import { PublicBlogCategory, PublicBlogPostList, PublicBlogTag } from '../../core/blog/blog.models';
import { MediaApiService } from '../../core/media/media-api.service';

@Component({
  selector: 'app-blog-index-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section>
      <div class="mb-7 rounded-3xl bg-gradient-to-l from-indigo-800 to-violet-700 p-7 text-white sm:p-10"><p class="text-sm font-semibold text-indigo-200">مجله فروشگاه</p><h1 class="mt-3 text-3xl font-bold">دانش، راهنما و تازه‌ها</h1><p class="mt-3 max-w-2xl text-sm leading-8 text-indigo-100">مطالب آموزشی و خبرهای منتشرشده را بخوانید.</p></div>
      <section class="mb-6 rounded-2xl border border-slate-200 bg-white p-4"><form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><label class="block text-xs font-semibold text-slate-500">جست‌وجو<input formControlName="search" maxlength="200" placeholder="عنوان یا متن مطلب..." class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"></label><label class="block text-xs font-semibold text-slate-500">دسته‌بندی<select formControlName="category" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="">همه دسته‌ها</option>@for (category of categories(); track category.slug) { <option [value]="category.slug">{{ category.name }} ({{ category.postCount }})</option> }</select></label><label class="block text-xs font-semibold text-slate-500">تگ<select formControlName="tag" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="">همه تگ‌ها</option>@for (tag of tags(); track tag.slug) { <option [value]="tag.slug">{{ tag.name }}</option> }</select></label><label class="block text-xs font-semibold text-slate-500">مرتب‌سازی<select formControlName="sort" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="newest">جدیدترین</option><option value="popular">محبوب‌ترین</option></select></label><div class="sm:col-span-2 xl:col-span-4"><button type="submit" [disabled]="isLoading()" class="h-10 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-50">جست‌وجو و فیلتر</button><button type="button" (click)="clearFilters()" [disabled]="isLoading()" class="ms-2 h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold disabled:opacity-50">پاک‌کردن</button></div></form></section>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</div> }
      @if (isLoading()) { <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">@for (n of skeletons; track n) { <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div class="aspect-[16/9] animate-pulse bg-slate-100"></div><div class="space-y-3 p-4"><div class="h-4 w-2/3 animate-pulse rounded bg-slate-100"></div><div class="h-3 w-full animate-pulse rounded bg-slate-100"></div><div class="h-3 w-4/5 animate-pulse rounded bg-slate-100"></div></div></div> }</div> }
      @else if (posts().length) { <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">@for (post of posts(); track post.slug) { <article class="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"><a [routerLink]="['/blog', post.slug]" class="block">@if (post.coverMediaId) { <img [src]="coverUrl(post.coverMediaId)" [alt]="post.coverAlt || post.title" loading="lazy" decoding="async" class="aspect-[16/9] w-full bg-slate-100 object-cover"> } @else { <div class="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-indigo-50 to-slate-100 text-4xl text-indigo-300">▤</div> }<div class="p-5">@if (post.categoryName) { <span class="text-xs font-semibold text-indigo-600">{{ post.categoryName }}</span> }<h2 class="mt-2 line-clamp-2 text-lg font-bold leading-8 text-slate-900 group-hover:text-indigo-700">{{ post.title }}</h2><p class="mt-2 line-clamp-3 text-sm leading-7 text-slate-500">{{ post.summary || 'برای خواندن این مطلب وارد شوید.' }}</p><div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-400"><span>{{ post.authorName || 'تحریریه' }} · {{ formatDate(post.publishedAt) }}</span><span>{{ post.viewCount.toLocaleString('fa-IR') }} بازدید</span></div>@if (post.tags.length) { <div class="mt-3 flex flex-wrap gap-1.5">@for (tag of post.tags; track tag.slug) { <span class="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-500">{{ tag.name }}</span> }</div> }</div></a></article> }</div>
        <div class="mt-7 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3"><span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} مطلب · صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">قبلی</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">بعدی</button></div></div>
      } @else { <div class="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center"><h2 class="font-bold text-slate-900">مطلبی پیدا نشد</h2><p class="mt-2 text-sm text-slate-500">فیلترها را تغییر دهید یا بعداً دوباره سر بزنید.</p></div> }
    </section>
  `,
})
export class BlogIndexPage {
  private readonly api = inject(BlogApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly mediaApi = inject(MediaApiService);
  private requestNumber = 0;
  protected readonly filterForm = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    category: new FormControl('', { nonNullable: true }),
    tag: new FormControl('', { nonNullable: true }),
    sort: new FormControl('newest', { nonNullable: true }),
  });
  protected readonly posts = signal<PublicBlogPostList[]>([]);
  protected readonly categories = signal<PublicBlogCategory[]>([]);
  protected readonly tags = signal<PublicBlogTag[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly skeletons = [1, 2, 3, 4, 5, 6];

  constructor() {
    this.api.getPublicCategories().subscribe({ next: (items) => this.categories.set(items), error: () => this.categories.set([]) });
    this.api.getPublicTags().subscribe({ next: (items) => this.tags.set(items), error: () => this.tags.set([]) });
    this.route.queryParamMap.subscribe((params) => {
      const tag = params.get('tag') ?? '';
      if (tag !== this.filterForm.controls.tag.value) {
        this.filterForm.controls.tag.setValue(tag);
        this.currentPage.set(1);
        this.loadPosts();
      }
    });
    this.loadPosts();
  }

  protected applyFilters(): void { this.currentPage.set(1); this.loadPosts(); }
  protected clearFilters(): void { this.filterForm.reset({ search: '', category: '', tag: '', sort: 'newest' }); this.currentPage.set(1); this.loadPosts(); }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.isLoading()) return; this.currentPage.set(page); this.loadPosts(); }

  private loadPosts(): void {
    const requestId = ++this.requestNumber;
    const value = this.filterForm.getRawValue();
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getPublished(this.currentPage(), 12, { search: value.search, category: value.category, tag: value.tag, sort: value.sort }).subscribe({
      next: (result) => { if (requestId !== this.requestNumber) return; this.posts.set(result.items); this.totalCount.set(result.totalCount); this.totalPages.set(Math.max(1, result.totalPages)); this.isLoading.set(false); },
      error: () => { if (requestId !== this.requestNumber) return; this.isLoading.set(false); this.pageError.set('دریافت مطالب مجله انجام نشد. لطفاً دوباره تلاش کنید.'); },
    });
  }

  protected coverUrl(id: string): string { return this.mediaApi.fileUrl(id, true); }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(date); }
}
