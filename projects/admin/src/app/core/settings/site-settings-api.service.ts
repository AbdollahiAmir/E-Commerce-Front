import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { signal } from '@angular/core';
import { ThemeService } from '../theme/theme.service';
import {
  EditSettingRequest,
  EditStoreProfileRequest,
  EditSiteAppearanceRequest,
  EditThemePaletteRequest,
  PublicSite,
  SettingItem,
  SiteAppearance,
  StoreProfile,
} from './site-settings.models';

@Injectable({ providedIn: 'root' })
export class SiteSettingsApiService {
  private readonly http = inject(HttpClient);
  private readonly theme = inject(ThemeService);
  readonly publicSite = signal<PublicSite | null>(null);

  getPublicSite(): Observable<PublicSite> {
    return this.http.get<PublicSite>('/api/site').pipe(tap((site) => {
      this.publicSite.set(site);
      this.theme.setPalettes(site.lightColors ?? {}, site.darkColors ?? {});
      this.ensureThemeStylesheet(site.version);
      if (typeof document !== 'undefined') {
        const icon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
        if (icon) icon.href = site.faviconMediaId ? `/api/site/favicon.png?size=32&v=${Date.now()}` : 'data:,';

        // کد تأیید اینماد برای احراز مالکیت دامنه باید در بخش head صفحه قرار بگیرد.
        const verificationMeta = document.querySelector<HTMLMetaElement>('meta[name="enamad"]');
        if (site.enamadVerificationCode) {
          const meta = verificationMeta ?? document.createElement('meta');
          meta.name = 'enamad';
          meta.content = site.enamadVerificationCode;
          if (!verificationMeta) document.head.appendChild(meta);
        } else if (verificationMeta) {
          verificationMeta.remove();
        }
      }
    }));
  }

  private ensureThemeStylesheet(version: string): void {
    if (typeof document === 'undefined') return;
    let link = document.querySelector<HTMLLinkElement>('link[data-site-theme]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.dataset['siteTheme'] = 'true';
      document.head.appendChild(link);
    }
    const href = `/api/site/theme.css?v=${encodeURIComponent(version || '0')}`;
    if (link.href !== new URL(href, document.baseURI).href) link.href = href;
  }

  private refreshPublicSite(): void { this.getPublicSite().subscribe({ error: () => undefined }); }

  getSettings(): Observable<SettingItem[]> {
    return this.http.get<SettingItem[]>('/api/admin/settings');
  }

  editSetting(key: string, request: EditSettingRequest): Observable<SettingItem> {
    return this.http.put<SettingItem>(`/api/admin/settings/${encodeURIComponent(key)}`, request);
  }

  getProfile(): Observable<StoreProfile> {
    return this.http.get<StoreProfile>('/api/admin/site/profile');
  }

  editProfile(request: EditStoreProfileRequest): Observable<StoreProfile> {
    return this.http.put<StoreProfile>('/api/admin/site/profile', request).pipe(tap(() => this.refreshPublicSite()));
  }

  getAppearance(): Observable<SiteAppearance> {
    return this.http.get<SiteAppearance>('/api/admin/site');
  }

  editAppearance(request: EditSiteAppearanceRequest): Observable<SiteAppearance> {
    return this.http.patch<SiteAppearance>('/api/admin/site', request).pipe(tap(() => this.refreshPublicSite()));
  }

  editPalette(mode: 'light' | 'dark', request: EditThemePaletteRequest): Observable<SiteAppearance> {
    return this.http.put<SiteAppearance>(`/api/admin/site/palettes/${mode}`, request).pipe(tap(() => this.refreshPublicSite()));
  }

  mediaFileUrl(mediaId: string): string {
    return `/api/Media/${encodeURIComponent(mediaId)}/file`;
  }
}
