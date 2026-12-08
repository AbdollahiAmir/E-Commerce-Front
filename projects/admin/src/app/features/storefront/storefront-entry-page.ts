import { DOCUMENT } from '@angular/common';
import { Component, OnDestroy, OnInit, Renderer2, inject, signal } from '@angular/core';
import { SiteSettingsApiService } from '../../core/settings/site-settings-api.service';
import { PublicSite } from '../../core/settings/site-settings.models';

@Component({
  selector: 'app-storefront-entry',
  template: `
    <main dir="rtl" class="flex min-h-screen items-center justify-center px-4 py-12" [style.background-color]="'var(--color-background, #f8fafc)'" [style.color]="'var(--color-text, #1c2024)'">
      <section class="w-full max-w-2xl rounded-3xl border p-8 text-center shadow-sm sm:p-12" [style.background-color]="'var(--color-surface, #ffffff)'" [style.border-color]="'var(--color-border, #e2e8f0)'">
        @if (isLoading()) {
          <div class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">…</div>
          <p class="mt-5 text-sm" [style.color]="'var(--color-text-muted, #64748b)'">در حال دریافت اطلاعات فروشگاه...</p>
        } @else {
          @if (site()?.logoMediaId; as logoId) {
            <img [src]="mediaFileUrl(logoId)" [alt]="site()?.logoAlt ?? 'لوگوی فروشگاه'" class="mx-auto max-h-24 max-w-56 object-contain">
          } @else {
            <div class="mx-auto flex size-14 items-center justify-center rounded-2xl text-2xl font-bold" [style.background-color]="'var(--color-primary, #2563eb)'" [style.color]="'var(--color-on-primary, #ffffff)'">ف</div>
          }
          <h1 class="mt-7 text-2xl font-bold" [style.color]="'var(--color-heading, var(--color-text, #111827))'">به فروشگاه خوش آمدید</h1>
          <p class="mt-3 text-sm leading-8" [style.color]="'var(--color-text-muted, #64748b)'">فروشگاه در حال آماده‌سازی است. به‌زودی محصولات و خدمات این مجموعه در دسترس شما قرار می‌گیرد.</p>
          @if (site()?.enamad; as enamad) {
            <div class="mt-8 flex justify-center border-t pt-6" [style.border-color]="'var(--color-divider, #e5e7eb)'">
              <a [href]="enamad.linkUrl" target="_blank" rel="noopener noreferrer" aria-label="اعتبارسنجی نشان اینماد">
                <img [src]="enamad.imageUrl" alt="نشان اعتماد الکترونیکی" class="max-h-24 max-w-32 object-contain">
              </a>
            </div>
          }
        }
      </section>
    </main>
  `,
})
export class StorefrontEntryPage implements OnInit, OnDestroy {
  private readonly api = inject(SiteSettingsApiService);
  private readonly renderer = inject(Renderer2);
  private readonly document = inject(DOCUMENT);

  protected readonly site = signal<PublicSite | null>(null);
  protected readonly isLoading = signal(true);
  private themeStylesheet: HTMLLinkElement | null = null;
  private faviconLink: HTMLLinkElement | null = null;

  ngOnInit(): void {
    this.themeStylesheet = this.renderer.createElement('link') as HTMLLinkElement;
    this.renderer.setAttribute(this.themeStylesheet, 'rel', 'stylesheet');
    this.renderer.setAttribute(this.themeStylesheet, 'href', '/api/site/theme.css');
    this.renderer.appendChild(this.document.head, this.themeStylesheet);

    this.api.getPublicSite().subscribe({
      next: (site) => {
        this.site.set(site);
        this.isLoading.set(false);
        if (site.faviconMediaId) {
          this.faviconLink = this.renderer.createElement('link') as HTMLLinkElement;
          this.renderer.setAttribute(this.faviconLink, 'rel', 'icon');
          this.renderer.setAttribute(this.faviconLink, 'type', 'image/png');
          this.renderer.setAttribute(this.faviconLink, 'href', '/api/site/favicon.png?size=32');
          this.renderer.appendChild(this.document.head, this.faviconLink);
        }
      },
      error: () => this.isLoading.set(false),
    });
  }

  ngOnDestroy(): void {
    if (this.themeStylesheet) this.renderer.removeChild(this.document.head, this.themeStylesheet);
    if (this.faviconLink) this.renderer.removeChild(this.document.head, this.faviconLink);
  }

  protected mediaFileUrl(mediaId: string): string {
    return this.api.mediaFileUrl(mediaId);
  }
}
