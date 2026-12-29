import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import {
  PageMenuItem,
  PageSlug,
  PagedResult,
  SaveStaticPageContent,
  StaticPageContent,
  UnifiedPage,
  UnifiedPageListItem,
  UnifiedPageRequest,
  UnifiedPublicPage,
} from './pages.models';

@Injectable({ providedIn: 'root' })
export class PagesApiService {
  private readonly http = inject(HttpClient);
  private readonly adminUrl = '/api/admin/pages';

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

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.adminUrl}/${id}`);
  }

  getSystemPage(systemKey: string): Observable<UnifiedPublicPage> {
    return this.http.get<UnifiedPublicPage>(`/api/pages/system/${encodeURIComponent(systemKey)}`);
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

  getStaticPageKeys(): Observable<string[]> {
    return of([]);
  }

  getStaticPage(page: string): Observable<StaticPageContent> {
    return of({ pageKey: page as StaticPageContent['pageKey'], slots: [], updatedAt: null });
  }

  getPublicStaticPage(page: string): Observable<StaticPageContent> {
    return of({ pageKey: page as StaticPageContent['pageKey'], slots: [], updatedAt: null });
  }

  saveStaticPage(page: string, request: SaveStaticPageContent): Observable<StaticPageContent> {
    return of({ pageKey: page as StaticPageContent['pageKey'], slots: request.slots as StaticPageContent['slots'], updatedAt: null });
  }
}
