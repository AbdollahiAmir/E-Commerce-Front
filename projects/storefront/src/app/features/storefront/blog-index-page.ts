import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BlogApiService } from '../../../../../admin/src/app/core/blog/blog-api.service';
import { PagesApiService } from '../../../../../admin/src/app/core/pages/pages-api.service';
import { StaticPageContent } from '../../../../../admin/src/app/core/pages/pages.models';
import { PublicBlogCategory, PublicBlogPostList, PublicBlogTag } from '../../../../../admin/src/app/core/blog/blog.models';
import { MediaApiService } from '../../../../../admin/src/app/core/media/media-api.service';
import { IconComponent } from '../../../../../admin/src/app/shared/ui/icon.component';

@Component({
  selector: 'app-blog-index-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent],
  template: `
    <section>
      @if (isStaticEditMode()) { <div class="sticky top-0 z-50 mb-4 flex items-center justify-between gap-3 border border-indigo-300 bg-white p-3 text-sm shadow-lg" dir="rtl"><span class="font-semibold text-slate-800">حالت ویرایش درجا · متن‌ها را در محل خود تغییر دهید</span><button type="button" (click)="saveStaticPage()" [disabled]="savingStaticPage()" class="rounded-lg bg-indigo-600 px-4 py-2 font-bold text-white disabled:opacity-50">{{ savingStaticPage() ? 'در حال ذخیره…' : 'ذخیره تغییرات' }}</button></div> }
      <header class="blog-page-heading">
        <div>
          <p class="blog-page-heading__eyebrow"><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="$event.preventDefault(); $event.stopPropagation()" (blur)="updateStaticText('heading.eyebrow', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.eyebrow', 'مجله فروشگاه') }}</span></p>
          <h1><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="$event.preventDefault(); $event.stopPropagation()" (blur)="updateStaticText('heading.title', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.title', 'مقالات') }}</span></h1>
          <p><span [attr.contenteditable]="isStaticEditMode() ? 'true' : null" [attr.spellcheck]="isStaticEditMode() ? 'true' : null" (click)="$event.preventDefault(); $event.stopPropagation()" (blur)="updateStaticText('heading.description', $event)" [class.static-inline-editable]="isStaticEditMode()">{{ staticText('heading.description', 'راهنماها، نکته‌های کاربردی و تازه‌های دنیای محصولات') }}</span></p>
        </div>
        <span class="blog-page-heading__count">{{ totalCount().toLocaleString('fa-IR') }} مطلب</span>
      </header>
      <section id="blog-articles" class="mb-6 border border-[var(--color-border)] bg-[var(--color-card-background)] p-4"><form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><label class="block text-xs font-semibold text-[var(--color-text-muted)]">جست‌وجو<input formControlName="search"  placeholder="عنوان یا متن مطلب..." class="mt-2 h-11 w-full rounded-[4px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-normal text-[var(--color-text)]"></label><label class="block text-xs font-semibold text-slate-500">دسته‌بندی<select formControlName="category" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="">همه دسته‌ها</option>@for (category of categories(); track category.slug) { <option [value]="category.slug">{{ category.name }} ({{ category.postCount }})</option> }</select></label><label class="block text-xs font-semibold text-slate-500">تگ<select formControlName="tag" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="">همه تگ‌ها</option>@for (tag of tags(); track tag.slug) { <option [value]="tag.slug">{{ tag.name }}</option> }</select></label><label class="block text-xs font-semibold text-slate-500">مرتب‌سازی<select formControlName="sort" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="newest">جدیدترین</option><option value="popular">محبوب‌ترین</option></select></label><div class="sm:col-span-2 xl:col-span-4"><button type="submit" [disabled]="isLoading()" class="h-10 rounded-[4px] bg-[var(--color-primary)] px-5 text-sm font-bold text-[var(--color-on-primary)] disabled:opacity-50">جست‌وجو و فیلتر</button><button type="button" (click)="clearFilters()" [disabled]="isLoading()" class="ms-2 h-10 rounded-[4px] border border-[var(--color-border)] px-4 text-sm font-semibold text-[var(--color-text)] disabled:opacity-50">پاک‌کردن</button></div></form></section>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{{ pageError() }}</div> }
      @if (isLoading()) { <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">@for (n of skeletons; track n) { <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div class="aspect-[16/9] animate-pulse bg-slate-100"></div><div class="space-y-3 p-4"><div class="h-4 w-2/3 animate-pulse rounded bg-slate-100"></div><div class="h-3 w-full animate-pulse rounded bg-slate-100"></div><div class="h-3 w-4/5 animate-pulse rounded bg-slate-100"></div></div></div> }</div> }
      @else if (posts().length) { <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">@for (post of posts(); track post.slug) { <article class="group overflow-hidden border border-[var(--color-card-border)] bg-[var(--color-card-background)] transition-colors hover:border-[var(--color-primary)]"><a [routerLink]="['/blog', post.slug]" class="block">@if (post.coverMediaId) { <img [src]="coverUrl(post.coverMediaId)" [alt]="post.coverAlt || post.title" loading="lazy" decoding="async" class="aspect-[16/9] w-full bg-slate-100 object-cover"> } @else { <div class="flex aspect-[16/9] items-center justify-center bg-[var(--color-surface)] text-[var(--color-text-muted)]"><app-icon name="newspaper" size="30" /></div> }<div class="p-5">@if (post.categoryName) { <span class="text-xs font-semibold text-[var(--color-primary)]">{{ post.categoryName }}</span> }<h2 class="mt-2 line-clamp-2 text-lg font-bold leading-8 text-[var(--color-heading)] group-hover:text-[var(--color-primary)]">{{ post.title }}</h2><p class="mt-2 line-clamp-3 text-sm leading-7 text-[var(--color-text-muted)]">{{ post.summary || 'برای خواندن این مطلب وارد شوید.' }}</p><div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-[11px] text-[var(--color-text-muted)]"><span>{{ post.authorName || 'تحریریه' }} · {{ formatDate(post.publishedAt) }}</span><span>{{ post.viewCount.toLocaleString('fa-IR') }} بازدید</span></div>@if (post.tags.length) { <div class="mt-3 flex flex-wrap gap-1.5">@for (tag of post.tags; track tag.slug) { <span class="rounded-[3px] bg-[var(--color-surface)] px-2 py-1 text-[10px] text-[var(--color-text-muted)]">{{ tag.name }}</span> }</div> }</div></a></article> }</div>
        <div class="mt-7 flex items-center justify-between border border-[var(--color-border)] bg-[var(--color-card-background)] px-4 py-3"><span class="text-xs text-[var(--color-text-muted)]">{{ totalCount().toLocaleString('fa-IR') }} مطلب · صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" class="rounded-[4px] border border-[var(--color-border)] px-4 py-2 text-xs text-[var(--color-text)] disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button></div></div>
      } @else { <div class="border border-[var(--color-border)] bg-[var(--color-card-background)] px-5 py-16 text-center"><h2 class="font-bold text-[var(--color-heading)]">مطلبی پیدا نشد</h2><p class="mt-2 text-sm text-[var(--color-text-muted)]">فیلترها را تغییر دهید یا بعداً دوباره سر بزنید.</p></div> }
    </section>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .products-page-heading, .blog-page-heading {
      box-sizing: border-box;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 1.25rem;
      min-width: 0;
      margin: 0 0 1.5rem;
      padding: 1.25rem 1rem 1.4rem;
      border-bottom: 1px solid var(--color-border);
    }
    .products-page-heading > div, .blog-page-heading > div { min-width: 0; }
    .products-page-heading__eyebrow, .blog-page-heading__eyebrow {
      margin: 0 0 .4rem;
      color: var(--color-primary);
      font-size: .7rem;
      font-weight: 700;
      line-height: 1.7;
    }
    .products-page-heading h1, .blog-page-heading h1 {
      margin: 0;
      color: var(--color-heading);
      font-size: clamp(1.4rem, 2.5vw, 1.8rem);
      font-weight: 800;
      line-height: 1.5;
    }
    .products-page-heading > div > p:last-child, .blog-page-heading > div > p:last-child {
      max-width: 46rem;
      margin: .55rem 0 0;
      color: var(--color-text-muted);
      font-size: .82rem;
      line-height: 1.9;
    }
    .products-page-heading__count, .blog-page-heading__count {
      align-self: center;
      flex: 0 0 auto;
      color: var(--color-text-muted);
      font-size: .72rem;
      line-height: 1.8;
      white-space: nowrap;
      padding: .45rem .75rem;
      border: 1px solid var(--color-border);
      background: var(--color-card-background);
    }
    @media (max-width: 520px) {
      .products-page-heading, .blog-page-heading {
        grid-template-columns: minmax(0, 1fr);
        gap: .65rem;
        padding: 1rem .75rem 1.1rem;
      }
      .products-page-heading__count, .blog-page-heading__count {
        justify-self: start;
        align-self: start;
      }
      .products-page-heading > div > p:last-child, .blog-page-heading > div > p:last-child {
        max-width: none;
      }
    }
`],
})
export class BlogIndexPage {
  private readonly editMode = signal(false);
  protected readonly savingStaticPage = signal(false);
  private readonly api = inject(BlogApiService);
  private readonly pagesApi = inject(PagesApiService);
  protected readonly staticPage = signal<StaticPageContent | null>(null);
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
    this.editMode.set(this.route.snapshot.data['staticPageEditor'] === true);
    const staticPageRequest = this.editMode() ? this.pagesApi.getStaticPage('blog') : this.pagesApi.getPublicStaticPage('blog');
    staticPageRequest.subscribe({ next: page => this.staticPage.set(page), error: () => undefined });
    this.api.getPublicCategories().subscribe({ next: (items) => this.categories.set(items), error: () => this.categories.set([]) });
    this.api.getPublicTags().subscribe({ next: (items) => this.tags.set(items), error: () => this.tags.set([]) });
    this.route.queryParamMap.subscribe((params) => {
      this.filterForm.controls.tag.setValue(params.get('tag') ?? '');
      this.currentPage.set(1);
      this.loadPosts();
    });
  }

  protected isStaticEditMode(): boolean { return this.editMode(); }

  protected updateStaticText(key: string, event: Event): void {
    if (!this.editMode()) return;
    const text = (event.target as HTMLElement).innerText;
    const current = this.staticPage();
    if (!current) return;
    const slots = current.slots.map(slot => slot.key === key ? { ...slot, text } : slot);
    if (!slots.some(slot => slot.key === key)) slots.push({ key, type: 'text', text, url: null, mediaId: null, imageUrl: null, alt: null });
    this.staticPage.set({ ...current, slots });
  }

  protected saveStaticPage(): void {
    if (!this.editMode() || this.savingStaticPage()) return;
    const current = this.staticPage();
    if (!current) return;
    this.savingStaticPage.set(true);
    this.pagesApi.saveStaticPage('blog', { slots: current.slots.map(slot => ({ key: slot.key, type: slot.type, text: slot.text, url: slot.url, mediaId: slot.mediaId, alt: slot.alt })) }).subscribe({
      next: saved => { this.staticPage.set(saved); this.savingStaticPage.set(false); },
      error: () => this.savingStaticPage.set(false),
    });
  }

  protected staticText(key: string, fallback: string): string {
    const value = this.staticPage()?.slots.find(slot => slot.key === key)?.text;
    return value?.trim() ? value : fallback;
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
