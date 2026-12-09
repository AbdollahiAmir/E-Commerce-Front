import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BlogApiService } from '../../../../../admin/src/app/core/blog/blog-api.service';
import { PublicBlogCategory, PublicBlogPostList, PublicBlogTag } from '../../../../../admin/src/app/core/blog/blog.models';
import { MediaApiService } from '../../../../../admin/src/app/core/media/media-api.service';

@Component({
  selector: 'app-blog-index-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section>
      <section class="blog-hero" aria-labelledby="blog-hero-title">
        <div class="blog-hero__copy">
          <p class="blog-hero__eyebrow"><span></span> مقالات فروشگاه</p>
          <h1 id="blog-hero-title">بیشتر بدانید،<br><em>بهتر انتخاب کنید.</em></h1>
          <p class="blog-hero__description">راهنماها، نکته‌های کاربردی و تازه‌های دنیای محصولات را بخوانید و با آگاهی بیشتری انتخاب کنید.</p>
          <div class="blog-hero__actions">
            <a href="#blog-articles" class="blog-hero__button">مطالعه مقالات <span aria-hidden="true">←</span></a>
            <span class="blog-hero__meta">مطالب آموزشی و راهنمای خرید</span>
          </div>
        </div>
        <div class="blog-hero__visual">
          @if (posts()[0]; as featured) {
            <a [routerLink]="['/blog', featured.slug]" class="blog-featured">
              @if (featured.coverMediaId) {
                <img [src]="coverUrl(featured.coverMediaId)" [alt]="featured.coverAlt || featured.title" fetchpriority="high">
              } @else {
                <span class="blog-featured__placeholder" aria-hidden="true">▤</span>
              }
              <span class="blog-featured__caption">
                <span>{{ featured.categoryName || 'پیشنهاد مطالعه' }}</span>
                <strong>{{ featured.title }}</strong>
                <span class="blog-featured__read">خواندن مقاله <b aria-hidden="true">↗</b></span>
              </span>
            </a>
          } @else {
            <div class="blog-hero__placeholder" aria-hidden="true"><span></span><i></i></div>
          }
          <span class="blog-hero__visual-note">دانش بیشتر، انتخاب مطمئن‌تر</span>
        </div>
      </section>
      <section id="blog-articles" class="mb-6 rounded-2xl border border-slate-200 bg-white p-4"><form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><label class="block text-xs font-semibold text-slate-500">جست‌وجو<input formControlName="search"  placeholder="عنوان یا متن مطلب..." class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"></label><label class="block text-xs font-semibold text-slate-500">دسته‌بندی<select formControlName="category" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="">همه دسته‌ها</option>@for (category of categories(); track category.slug) { <option [value]="category.slug">{{ category.name }} ({{ category.postCount }})</option> }</select></label><label class="block text-xs font-semibold text-slate-500">تگ<select formControlName="tag" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="">همه تگ‌ها</option>@for (tag of tags(); track tag.slug) { <option [value]="tag.slug">{{ tag.name }}</option> }</select></label><label class="block text-xs font-semibold text-slate-500">مرتب‌سازی<select formControlName="sort" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="newest">جدیدترین</option><option value="popular">محبوب‌ترین</option></select></label><div class="sm:col-span-2 xl:col-span-4"><button type="submit" [disabled]="isLoading()" class="h-10 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-50">جست‌وجو و فیلتر</button><button type="button" (click)="clearFilters()" [disabled]="isLoading()" class="ms-2 h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold disabled:opacity-50">پاک‌کردن</button></div></form></section>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</div> }
      @if (isLoading()) { <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">@for (n of skeletons; track n) { <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div class="aspect-[16/9] animate-pulse bg-slate-100"></div><div class="space-y-3 p-4"><div class="h-4 w-2/3 animate-pulse rounded bg-slate-100"></div><div class="h-3 w-full animate-pulse rounded bg-slate-100"></div><div class="h-3 w-4/5 animate-pulse rounded bg-slate-100"></div></div></div> }</div> }
      @else if (posts().length) { <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">@for (post of posts(); track post.slug) { <article class="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"><a [routerLink]="['/blog', post.slug]" class="block">@if (post.coverMediaId) { <img [src]="coverUrl(post.coverMediaId)" [alt]="post.coverAlt || post.title" loading="lazy" decoding="async" class="aspect-[16/9] w-full bg-slate-100 object-cover"> } @else { <div class="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-indigo-50 to-slate-100 text-4xl text-indigo-300">▤</div> }<div class="p-5">@if (post.categoryName) { <span class="text-xs font-semibold text-indigo-600">{{ post.categoryName }}</span> }<h2 class="mt-2 line-clamp-2 text-lg font-bold leading-8 text-slate-900 group-hover:text-indigo-700">{{ post.title }}</h2><p class="mt-2 line-clamp-3 text-sm leading-7 text-slate-500">{{ post.summary || 'برای خواندن این مطلب وارد شوید.' }}</p><div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-400"><span>{{ post.authorName || 'تحریریه' }} · {{ formatDate(post.publishedAt) }}</span><span>{{ post.viewCount.toLocaleString('fa-IR') }} بازدید</span></div>@if (post.tags.length) { <div class="mt-3 flex flex-wrap gap-1.5">@for (tag of post.tags; track tag.slug) { <span class="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-500">{{ tag.name }}</span> }</div> }</div></a></article> }</div>
        <div class="mt-7 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3"><span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} مطلب · صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">قبلی</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">بعدی</button></div></div>
      } @else { <div class="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center"><h2 class="font-bold text-slate-900">مطلبی پیدا نشد</h2><p class="mt-2 text-sm text-slate-500">فیلترها را تغییر دهید یا بعداً دوباره سر بزنید.</p></div> }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .blog-hero { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(300px, .95fr); min-height: 390px; overflow: hidden; border: 1px solid var(--color-border); background: var(--color-surface); }
    .blog-hero__copy { align-self: center; padding: clamp(2rem, 5vw, 4.5rem); }
    .blog-hero__eyebrow { display: flex; align-items: center; gap: .6rem; margin: 0 0 .9rem; color: var(--color-primary); font-size: .78rem; font-weight: 700; }
    .blog-hero__eyebrow span { width: 7px; height: 7px; border-radius: 50%; background: var(--color-primary); }
    .blog-hero h1 { margin: 0; color: var(--color-heading); font-size: clamp(2.2rem, 4.5vw, 3.7rem); font-weight: 800; line-height: 1.5; letter-spacing: -.045em; }
    .blog-hero h1 em { color: var(--color-primary); font-style: normal; }
    .blog-hero__description { max-width: 490px; margin: 1rem 0 0; color: var(--color-text-muted); font-size: .95rem; line-height: 2.1; }
    .blog-hero__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; margin-top: 1.7rem; }
    .blog-hero__button { display: inline-flex; min-height: 45px; align-items: center; justify-content: center; gap: .65rem; padding: .7rem 1.15rem; background: var(--color-primary); color: var(--color-on-primary); font-size: .82rem; font-weight: 700; text-decoration: none; transition: background-color .16s ease; }
    .blog-hero__button:hover { background: var(--color-primary-hover); }
    .blog-hero__meta { color: var(--color-text-muted); font-size: .72rem; }
    .blog-hero__visual { position: relative; display: flex; min-height: 320px; align-items: center; justify-content: center; padding: 2rem; background: var(--color-surface-alt); }
    .blog-featured { position: relative; display: block; width: min(100%, 430px); min-height: 280px; overflow: hidden; border: 1px solid var(--color-card-border); background: var(--color-card-background); color: inherit; text-decoration: none; }
    .blog-featured > img, .blog-featured__placeholder { display: grid; width: 100%; height: 300px; place-items: center; object-fit: cover; background: var(--color-card-background); color: var(--color-text-muted); font-size: 3rem; }
    .blog-featured__caption { position: absolute; inset-inline: 0; bottom: 0; display: grid; gap: .45rem; padding: 2.4rem 1.1rem 1rem; background: linear-gradient(0deg, var(--color-card-background), color-mix(in srgb, var(--color-card-background) 88%, transparent)); }
    .blog-featured__caption > span:first-child { color: var(--color-primary); font-size: .68rem; font-weight: 700; }
    .blog-featured__caption strong { color: var(--color-heading); font-size: .92rem; line-height: 1.8; }
    .blog-featured__read { display: flex; align-items: center; gap: .4rem; color: var(--color-text-muted); font-size: .68rem; }
    .blog-featured__read b { color: var(--color-primary); }
    .blog-hero__visual-note { position: absolute; inset-inline-end: 1.2rem; bottom: .8rem; color: var(--color-text-muted); font-size: .65rem; }
    .blog-hero__placeholder { position: relative; display: grid; width: min(100%, 350px); aspect-ratio: 1; place-items: center; overflow: hidden; border: 1px solid var(--color-border); background: var(--color-card-background); }
    .blog-hero__placeholder span, .blog-hero__placeholder i { position: absolute; width: 65%; aspect-ratio: 1; border: 1px solid var(--color-border); transform: rotate(35deg); }
    .blog-hero__placeholder i { width: 45%; transform: rotate(55deg); }
    @media (max-width: 900px) { .blog-hero { grid-template-columns: minmax(0, 1fr) minmax(260px, .8fr); } .blog-hero__copy { padding: 2rem; } }
    @media (max-width: 640px) { .blog-hero { grid-template-columns: minmax(0, 1fr); } .blog-hero__copy { padding: 1.6rem 1.25rem; } .blog-hero h1 { font-size: 2.15rem; } .blog-hero__visual { min-height: 250px; padding: 1.2rem; } .blog-featured { width: min(100%, 360px); } .blog-featured > img, .blog-featured__placeholder { height: 230px; } .blog-hero__visual-note { inset-inline-end: 1rem; bottom: .35rem; } }
    @media (prefers-reduced-motion: reduce) { .blog-hero *, .blog-hero *::before, .blog-hero *::after { transition-duration: .01ms !important; } }
  `],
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
      this.filterForm.controls.tag.setValue(params.get('tag') ?? '');
      this.currentPage.set(1);
      this.loadPosts();
    });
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
      error: () => { if (requestId !== this.requestNumber) return; this.isLoading.set(false); this.pageError.set('دریافت مطالب مقالات انجام نشد. لطفاً دوباره تلاش کنید.'); },
    });
  }

  protected coverUrl(id: string): string { return this.mediaApi.fileUrl(id, true); }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date); }
}
