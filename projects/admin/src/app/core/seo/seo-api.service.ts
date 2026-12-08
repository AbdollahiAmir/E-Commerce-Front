import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedSeo, SaveSeoRequest, SeoDetails, SeoListItem, SeoTarget } from './seo.models';

export interface SaveImageAltRequest {
  altText: string | null;
  rowVersion: string;
}

@Injectable({ providedIn: 'root' })
export class SeoApiService {
  private readonly http = inject(HttpClient);

  getPaged(target: SeoTarget, page: number, pageSize: number, search: string, onlyIncomplete: boolean): Observable<PagedSeo<SeoListItem>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize).set('search', search.trim()).set('onlyIncomplete', onlyIncomplete);
    return this.http.get<PagedSeo<SeoListItem>>(`/api/admin/seo/${target}`, { params });
  }

  getById(target: SeoTarget, id: number): Observable<SeoDetails> {
    return this.http.get<SeoDetails>(`/api/admin/seo/${target}/${id}`);
  }

  update(target: SeoTarget, id: number, request: SaveSeoRequest): Observable<SeoDetails> {
    return this.http.put<SeoDetails>(`/api/admin/seo/${target}/${id}`, request);
  }

  updateProductImageAlt(imageId: number, request: SaveImageAltRequest): Observable<void> {
    return this.http.put<void>(`/api/admin/seo/alt/product-images/${imageId}`, request);
  }

  updateVariantImageAlt(imageId: number, request: SaveImageAltRequest): Observable<void> {
    return this.http.put<void>(`/api/admin/seo/alt/variant-images/${imageId}`, request);
  }

  updateBlogCoverAlt(postId: number, request: SaveImageAltRequest): Observable<void> {
    return this.http.put<void>(`/api/admin/seo/alt/blog-covers/${postId}`, request);
  }
}
