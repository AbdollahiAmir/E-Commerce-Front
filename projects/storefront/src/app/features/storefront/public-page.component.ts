import { HttpErrorResponse } from '@angular/common/http';
import { Component, DOCUMENT, OnInit, Type, inject, signal } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { PagesApiService } from '../../../../../admin/src/app/core/pages/pages-api.service';
import { UnifiedPublicPage } from '../../../../../admin/src/app/core/pages/pages.models';
import { StorefrontEntryPage } from './storefront-entry-page';
import { StoreProductsPage } from './store-products-page';
import { BlogIndexPage } from './blog-index-page';

@Component({
  selector: 'app-public-page',
  imports: [RouterLink, NgComponentOutlet],
  template: `
    @if (loading()) {
      <section class="py-24 text-center text-sm text-slate-500">در حال دریافت صفحه...</section>
    } @else if (error()) {
      <section class="py-24 text-center">
        <h1 class="text-2xl font-bold text-slate-800">صفحه پیدا نشد</h1>
        <p class="mt-3 text-sm text-slate-500">{{ error() }}</p>
        <a routerLink="/" class="mt-6 inline-flex rounded-lg bg-indigo-600 px-5 py-3 text-sm font-bold text-white">بازگشت به خانه</a>
      </section>
    } @else if (page(); as current) {
      @if (current.type === 'CUSTOM') {
        <section class="mx-auto w-full max-w-5xl px-4 py-10" dir="rtl">
          <h1 class="mb-8 text-3xl font-extrabold text-slate-900">{{ current.title }}</h1>
          <article class="prose prose-slate max-w-none leading-8" [innerHTML]="current.content || ''"></article>
        </section>
      } @else {
        @if (systemComponent(current.systemKey); as component) {
          <ng-container *ngComponentOutlet="component"></ng-container>
        } @else {
          <section class="mx-auto w-full max-w-5xl px-4 py-10" dir="rtl"><h1 class="text-3xl font-bold">{{ current.title }}</h1></section>
        }
      }
    }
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
  private readonly systemRegistry: Record<string, Type<unknown>> = { home: StorefrontEntryPage, products: StoreProductsPage, blog: BlogIndexPage };
  systemComponent(key: string | null): Type<unknown> | null { return key ? this.systemRegistry[key] ?? null : null; }
  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      const systemKey = this.route.snapshot.data['systemKey'] as string | undefined;
      this.loading.set(true);
      this.error.set('');
      const request = slug ? this.api.getPublic(slug) : this.api.getSystemPage(systemKey || 'home');
      request.subscribe({
        next: result => {
          this.page.set(result);
          this.loading.set(false);
          this.titleService.setTitle(result.metaTitle || result.title);
          if (result.metaDescription) this.meta.updateTag({ name: 'description', content: result.metaDescription });
          else this.meta.removeTag("name='description'");
          if (result.metaKeywords) this.meta.updateTag({ name: 'keywords', content: result.metaKeywords });
          else this.meta.removeTag("name='keywords'");
          this.meta.updateTag({ property: 'og:title', content: result.metaTitle || result.title });
          if (result.metaDescription) this.meta.updateTag({ property: 'og:description', content: result.metaDescription });
          else this.meta.removeTag("property='og:description'");
          if (result.ogImageUrl) this.meta.updateTag({ property: 'og:image', content: result.ogImageUrl });
          else this.meta.removeTag("property='og:image'");
          let canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel=canonical]');
          if (!canonical) { canonical = this.document.createElement('link'); canonical.rel = 'canonical'; this.document.head.appendChild(canonical); }
          canonical.href = new URL('/' + encodeURIComponent(result.slug), this.document.location?.origin ?? 'http://localhost').toString();
        },
        error: error => { this.loading.set(false); this.error.set(error instanceof HttpErrorResponse && error.status === 404 ? 'این صفحه وجود ندارد یا غیرفعال است.' : 'دریافت محتوای صفحه با مشکل روبه‌رو شد.'); }
      });
    });
  }
}
