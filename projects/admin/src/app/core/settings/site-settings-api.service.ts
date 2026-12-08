import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  EditSettingRequest,
  EditSiteAppearanceRequest,
  EditThemePaletteRequest,
  MediaUploadResult,
  PublicSite,
  SettingItem,
  SiteAppearance,
} from './site-settings.models';

@Injectable({ providedIn: 'root' })
export class SiteSettingsApiService {
  private readonly http = inject(HttpClient);

  getPublicSite(): Observable<PublicSite> {\n    return this.http.get<PublicSite>('/api/site');\n  }\n\n  getSettings(): Observable<SettingItem[]> {
    return this.http.get<SettingItem[]>('/api/admin/settings');
  }

  editSetting(key: string, request: EditSettingRequest): Observable<SettingItem> {
    return this.http.put<SettingItem>(`/api/admin/settings/${encodeURIComponent(key)}`, request);
  }

  getAppearance(): Observable<SiteAppearance> {
    return this.http.get<SiteAppearance>('/api/admin/site');
  }

  editAppearance(request: EditSiteAppearanceRequest): Observable<SiteAppearance> {
    return this.http.patch<SiteAppearance>('/api/admin/site', request);
  }

  editPalette(mode: 'light' | 'dark', request: EditThemePaletteRequest): Observable<SiteAppearance> {
    return this.http.put<SiteAppearance>(`/api/admin/site/palettes/${mode}`, request);
  }

  uploadMedia(file: File): Observable<MediaUploadResult> {
    const body = new FormData();
    body.append('image', file);
    return this.http.post<MediaUploadResult>('/api/Media', body);
  }

  mediaFileUrl(mediaId: string): string {
    return `/api/Media/${encodeURIComponent(mediaId)}/file`;
  }
}
