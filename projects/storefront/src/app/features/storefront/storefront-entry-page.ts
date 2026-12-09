import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, Renderer2, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BlogApiService } from '../../../../../admin/src/app/core/blog/blog-api.service';
import { PublicBlogPostList } from '../../../../../admin/src/app/core/blog/blog.models';
import { MediaApiService } from '../../../../../admin/src/app/core/media/media-api.service';
import { SiteSettingsApiService } from '../../../../../admin/src/app/core/settings/site-settings-api.service';
import { PublicSite } from '../../../../../admin/src/app/core/settings/site-settings.models';

@Component({
  selector: 'app-storefront-entry',
  imports: [RouterLink],
  template: `
    <section>
      @if (isLoading()) {
        <div class="rounded-3xl border border-slate-200 bg-white p-12 text-center"><p class="text-sm text-slate-500">در حال دریافت اطلاعات فروشگاه...</p></div>
      } @else {
        @if (siteError()) {
          <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {{ siteError() }}
            <button type="button" (click)="loadPublicSite()" class="ms-3 font-bold underline">تلاش دوباره</button>
          </div>
        }
        <section class="relative overflow-hidden rounded-3xl bg-gradient-to-l from-indigo-900 via-indigo-800 to-violet-700 p-7 text-white sm:p-12">
          <div class="relative z-10 max-w-2xl">
            @if (site()?.logoMediaId; as logoId) { <img [src]="mediaFileUrl(logoId)" [alt]="site()?.logoAlt ?? 'لوگوی فروشگاه'" class="mb-7 max-h-20 max-w-48 object-contain"> }
            <p class="text-sm font-semibold text-indigo-200">فروشگاه آنلاین</p>
            <h1 class="mt-3 text-3xl leading-relaxed font-bold sm:text-4xl">به فروشگاه خوش آمدید</h1>
            <p class="mt-4 text-sm leading-8 text-indigo-100">محصولات فروشگاه را بررسی کنید یا برای خواندن راهنماها و مطالب تازه، به مجله سر بزنید.</p>
            <div class="mt-7 flex flex-wrap gap-3"><a routerLink="/products" class="rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-800 hover:bg-indigo-50">مشاهده محصولات</a><a routerLink="/blog" class="rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">مطالعه مجله</a></div>
          </div>
          <div class="pointer-events-none absolute -left-12 -top-16 size-72 rounded-full border-[40px] border-white/5"></div><div class="pointer-events-none absolute -bottom-32 right-1/3 size-80 rounded-full bg-violet-400/10 blur-2xl"></div>
        </section>

        <section class="mt-7 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div><h2 class="font-bold text-slate-900">محصول موردنظرتان را پیدا کنید</h2><p class="mt-2 text-sm leading-7 text-slate-500">فهرست محصولات، دسته‌بندی‌ها و برندهای فعال فروشگاه را ببینید.</p></div>
          <a routerLink="/products" class="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700">رفتن به فروشگاه</a>
        </section>

        <section class="mt-10">
          <div class="mb-4 flex items-end justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">از مجله فروشگاه</p><h2 class="mt-1 text-xl font-bold text-slate-900">آخرین مطالب</h2></div><a routerLink="/blog" class="text-xs font-semibold text-indigo-600">همه مطالب ←</a></div>
          @if (blogLoading()) { <div class="grid gap-4 sm:grid-cols-3">@for (n of skeletons; track n) { <div class="h-56 animate-pulse rounded-2xl bg-slate-100"></div> }</div> }
          @else if (latestPosts().length) { <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">@for (post of latestPosts(); track post.slug) { <a [routerLink]="['/blog', post.slug]" class="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:shadow-md">@if (post.coverMediaId) { <img [src]="coverUrl(post.coverMediaId)" [alt]="post.coverAlt || post.title" loading="lazy" decoding="async" class="aspect-[16/9] w-full bg-slate-100 object-cover"> } @else { <div class="flex aspect-[16/9] items-center justify-center bg-slate-100 text-3xl text-slate-300">▤</div> }<div class="p-4">@if (post.categoryName) { <p class="text-[11px] font-semibold text-indigo-600">{{ post.categoryName }}</p> }<h3 class="mt-2 line-clamp-2 font-bold leading-7 text-slate-800">{{ post.title }}</h3><p class="mt-2 line-clamp-2 text-xs leading-6 text-slate-500">{{ post.summary }}</p></div></a> }</div> }
          @else { <div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">هنوز مطلبی منتشر نشده است.</div> }
        </section>
        @if (site()?.enamad; as enamad) {
          <div class="mt-10 flex justify-center border-t border-slate-200 pt-6"><a [href]="enamad.linkUrl" target="_blank" rel="noopener noreferrer" aria-label="اعتبارسنجی نشان اینماد"><img [src]="enamad.imageUrl" alt="نشان اعتماد الکترونیکی" loading="lazy" class="max-h-24 max-w-32 object-contain"></a></div>
        }
      }
    </section>
  `,
})
export class StorefrontEntryPage implements OnInit, OnDestroy {
  private readonly api = inject(SiteSettingsApiService);
  private readonly blogApi = inject(BlogApiService);
  private readonly mediaApi = inject(MediaApiService);
  private readonly renderer = inject(Renderer2);
  private readonly document = inject(DOCUMENT);

  protected readonly site = signal<PublicSite | null>(null);
  protected readonly latestPosts = signal<PublicBlogPostList[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly siteError = signal('');
  protected readonly blogLoading = signal(true);
  protected readonly skeletons = [1, 2, 3];
  private themeStylesheet: HTMLLinkElement | null = null;
  private faviconLink: HTMLLinkElement | null = null;

  ngOnInit(): void {
    this.themeStylesheet = this.renderer.createElement('link') as HTMLLinkElement;
    this.renderer.setAttribute(this.themeStylesheet, 'rel', 'stylesheet');
    this.renderer.setAttribute(this.themeStylesheet, 'href', '/api/site/theme.css');
    this.renderer.appendChild(this.document.head, this.themeStylesheet);

    this.loadPublicSite();

    this.blogApi.getPublished(1, 3, { sort: 'newest' }).subscribe({
      next: (result) => { this.latestPosts.set(result.items); this.blogLoading.set(false); },
      error: () => this.blogLoading.set(false),
    });
  }

  protected loadPublicSite(): void {
    this.isLoading.set(true);
    this.siteError.set('');
    this.api.getPublicSite().subscribe({
      next: (site) => {
        this.site.set(site);
        this.isLoading.set(false);
        if (site.faviconMediaId) {
          if (!this.faviconLink) {
            this.faviconLink = this.renderer.createElement('link') as HTMLLinkElement;
            this.renderer.setAttribute(this.faviconLink, 'rel', 'icon');
            this.renderer.setAttribute(this.faviconLink, 'type', 'image/png');
            this.renderer.appendChild(this.document.head, this.faviconLink);
          }
          this.renderer.setAttribute(this.faviconLink, 'href', '/api/site/favicon.png?size=32');
        }
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        const status = error instanceof HttpErrorResponse ? error.status : 0;
        this.siteError.set(status ? `دریافت تنظیمات فروشگاه ناموفق بود (HTTP ${status}).` : 'ارتباط با API فروشگاه برقرار نشد؛ مطمئن شوید بک‌اند در حال اجراست.');
      },
    });
  }

  ngOnDestroy(): void {
    if (this.themeStylesheet) this.renderer.removeChild(this.document.head, this.themeStylesheet);
    if (this.faviconLink) this.renderer.removeChild(this.document.head, this.faviconLink);
  }

  protected mediaFileUrl(mediaId: string): string { return this.api.mediaFileUrl(mediaId); }
  protected coverUrl(mediaId: string): string { return this.mediaApi.fileUrl(mediaId, true); }
}
