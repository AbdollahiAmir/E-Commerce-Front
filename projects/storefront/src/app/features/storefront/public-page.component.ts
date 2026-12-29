import { HttpErrorResponse } from '@angular/common/http';
import { Component, DOCUMENT, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { PagesApiService } from '../../../../../admin/src/app/core/pages/pages-api.service';
import { UnifiedPublicPage } from '../../../../../admin/src/app/core/pages/pages.models';

@Component({
  selector: 'app-public-page',
  imports: [RouterLink],
  template: `
    <section class="mx-auto w-full max-w-5xl px-4 py-10" dir="rtl">
      @if (loading()) { <p class="py-24 text-center text-sm text-slate-500">در حال دریافت صفحه...</p> }
      @else if (error()) { <div class="py-24 text-center"><h1 class="text-2xl font-bold text-slate-800">صفحه پیدا نشد</h1><p class="mt-3 text-sm text-slate-500">{{ error() }}</p><a routerLink="/" class="mt-6 inline-flex rounded-lg bg-indigo-600 px-5 py-3 text-sm font-bold text-white">بازگشت به خانه</a></div> }
      @else if (page(); as current) {
        @if (current.type === 'CUSTOM') {
          <h1 class="mb-8 text-3xl font-extrabold text-slate-900">{{ current.title }}</h1>
          <article class="prose prose-slate max-w-none leading-8" [innerHTML]="current.content || ''"></article>
        } @else {
          <ng-container>
            @switch (current.systemKey) {
              @case ('home') { <a routerLink="/" class="text-indigo-700">رفتن به صفحه اصلی</a> }
              @case ('products') { <a routerLink="/products" class="text-indigo-700">مشاهده محصولات</a> }
              @case ('blog') { <a routerLink="/blog" class="text-indigo-700">مشاهده مقالات</a> }
              @default { <h1 class="text-3xl font-bold">{{ current.title }}</h1> }
            }
          </ng-container>
        }
      }
    </section>
  `
})
export class PublicPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(PagesApiService);
  private readonly titleService = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  readonly page = signal<UnifiedPublicPage | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      if (!slug) return;
      this.loading.set(true);
      this.error.set('');
      this.api.getPublic(slug).subscribe({
        next: result => {
          this.page.set(result);
          this.loading.set(false);
          this.titleService.setTitle(result.metaTitle || result.title);
          if (result.metaDescription) this.meta.updateTag({ name: 'description', content: result.metaDescription });
          else this.meta.removeTag("name='description'");
          if (result.metaKeywords) this.meta.updateTag({ name: 'keywords', content: result.metaKeywords });
          if (result.ogImageUrl) this.meta.updateTag({ property: 'og:image', content: result.ogImageUrl });
          let canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel=canonical]');
          if (!canonical) { canonical = this.document.createElement('link'); canonical.rel = 'canonical'; this.document.head.appendChild(canonical); }
          canonical.href = new URL('/' + encodeURIComponent(result.slug), this.document.location?.origin ?? 'http://localhost').toString();
        },
        error: error => { this.loading.set(false); this.error.set(error instanceof HttpErrorResponse && error.status === 404 ? 'این صفحه وجود ندارد یا غیرفعال است.' : 'دریافت محتوای صفحه با مشکل روبه‌رو شد.'); }
      });
    });
  }
}
