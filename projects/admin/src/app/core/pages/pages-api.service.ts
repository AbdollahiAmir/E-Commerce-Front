import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  EditPageRequest,
  PageConfig,
  PageDetails,
  PageDocument,
  PageListItem,
  PageMenuItem,
  PageSlug,
  PagedResult,
  PublicPage,
  SavePageRequest,
  StaticPageContent,
  SaveStaticPageContent,
  UnifiedPage,
  UnifiedPageListItem,
  UnifiedPageRequest,
  UnifiedPublicPage,
} from './pages.models';

@Injectable({ providedIn: 'root' })
export class PagesApiService {
  private readonly http = inject(HttpClient);
  private readonly adminUrl = '/api/admin/pages';
  private readonly staticAdminUrl = '/api/admin/static-pages';

  getUnifiedPages(page = 1, pageSize = 100, search = '', type = ''): Observable<PagedResult<UnifiedPageListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search.trim()) params = params.set('search', search.trim());
    if (type) params = params.set('type', type);
    return this.http.get<PagedResult<UnifiedPageListItem>>(this.adminUrl, { params });
  }

  getUnifiedById(id: number): Observable<UnifiedPage> {
    return this.http.get<UnifiedPage>(`${this.adminUrl}/${id}`);
  }

  createUnified(request: UnifiedPageRequest): Observable<UnifiedPage> {
    return this.http.post<UnifiedPage>(this.adminUrl, request);
  }

  editUnified(id: number, request: UnifiedPageRequest): Observable<UnifiedPage> {
    return this.http.put<UnifiedPage>(`${this.adminUrl}/${id}`, request);
  }

  setUnifiedActive(id: number, isActive: boolean): Observable<UnifiedPage> {
    return this.http.patch<UnifiedPage>(`${this.adminUrl}/${id}/active`, { isActive });
  }

  getPaged(page: number, pageSize: number, options: { search?: string; status?: 'draft' | 'published'; kind?: 'builder' | 'locked' } = {}): Observable<PagedResult<PageListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (options.search?.trim()) params = params.set('search', options.search.trim());
    if (options.status) params = params.set('status', options.status);
    if (options.kind) params = params.set('kind', options.kind);
    return this.http.get<PagedResult<PageListItem>>(this.adminUrl, { params });
  }

  getStaticPageKeys(): Observable<string[]> {
    return this.http.get<string[]>(this.staticAdminUrl);
  }

  getStaticPage(page: string): Observable<StaticPageContent> {
    return this.http.get<StaticPageContent>(`${this.staticAdminUrl}/${encodeURIComponent(page)}`);
  }

  saveStaticPage(page: string, request: SaveStaticPageContent): Observable<StaticPageContent> {
    return this.http.put<StaticPageContent>(`${this.staticAdminUrl}/${encodeURIComponent(page)}`, request);
  }

  getPublicStaticPage(page: string): Observable<StaticPageContent> {
    return this.http.get<StaticPageContent>(`/api/static-pages/${encodeURIComponent(page)}`);
  }

  getConfig(): Observable<PageConfig> {
    return this.http.get<PageConfig>(`${this.adminUrl}/config`);
  }

  getById(id: number): Observable<PageDetails> {
    return this.http.get<PageDetails>(`${this.adminUrl}/${id}`);
  }

  create(request: SavePageRequest): Observable<PageDetails> {
    return this.http.post<PageDetails>(this.adminUrl, request);
  }

  edit(id: number, request: EditPageRequest): Observable<PageDetails> {
    return this.http.put<PageDetails>(`${this.adminUrl}/${id}`, request);
  }

  saveLockedContent(id: number, request: { rowVersion: string; seoTitle: string | null; seoDescription: string | null; ogImageMediaId: string | null; content: PageDocument }): Observable<PageDetails> {
    return this.http.put<PageDetails>(`${this.adminUrl}/${id}/content`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.adminUrl}/${id}`);
  }

  publish(id: number, rowVersion: string): Observable<PageDetails> {
    return this.http.post<PageDetails>(`${this.adminUrl}/${id}/publish`, { rowVersion });
  }

  unpublish(id: number, rowVersion: string): Observable<PageDetails> {
    return this.http.post<PageDetails>(`${this.adminUrl}/${id}/unpublish`, { rowVersion });
  }

  preview(request: SavePageRequest): Observable<PublicPage> {
    return this.http.post<PublicPage>(`${this.adminUrl}/preview`, request, { headers: { 'Cache-Control': 'no-store' } });
  }

  getPublic(slug: string): Observable<UnifiedPublicPage> {
    return this.http.get<UnifiedPublicPage>(`/api/pages/${encodeURIComponent(slug)}`);
  }

  getPublishedSlugs(): Observable<PageSlug[]> {
    return this.http.get<PageSlug[]>('/api/pages-info/slugs');
  }

  getMenu(): Observable<PageMenuItem[]> {
    return this.http.get<PageMenuItem[]>('/api/pages-info/menu');
  }

  getPublicConfig(): Observable<PageConfig> {
    return this.http.get<PageConfig>('/api/pages-info/config');
  }
}
