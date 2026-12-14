import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { StoreBrand, StoreCategory, StoreFilters, StorePagedResult, StoreProduct, StoreProductListItem } from './store.models';

export interface StoreProductFilters {
  search?: string;
  category?: string;
  brand?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  inStock?: boolean;
  sort?: string;
  attributes?: string[];
}

@Injectable({ providedIn: 'root' })
export class StoreApiService {
  private readonly http = inject(HttpClient);

  getProducts(page = 1, pageSize = 24, filters: StoreProductFilters = {}): Observable<StorePagedResult<StoreProductListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.category) params = params.set('category', filters.category);
    if (filters.brand) params = params.set('brand', filters.brand);
    if (filters.minPrice !== null && filters.minPrice !== undefined) params = params.set('minPrice', filters.minPrice);
    if (filters.maxPrice !== null && filters.maxPrice !== undefined) params = params.set('maxPrice', filters.maxPrice);
    if (filters.inStock) params = params.set('inStock', true);
    if (filters.sort) params = params.set('sort', filters.sort);
    for (const attribute of filters.attributes ?? []) params = params.append('attr', attribute);
    return this.http.get<StorePagedResult<StoreProductListItem>>('/api/store/products', { params });
  }

  trackProductView(slug: string): Observable<void> {
    return this.http.post<void>(`/api/store/products/${encodeURIComponent(slug)}/view`, {});
  }

  trackCategoryView(slug: string): Observable<void> {
    return this.http.post<void>(`/api/store/categories/${encodeURIComponent(slug)}/view`, {});
  }

  trackBrandView(slug: string): Observable<void> {
    return this.http.post<void>(`/api/store/brands/${encodeURIComponent(slug)}/view`, {});
  }

  getFilters(category?: string): Observable<StoreFilters> {
    let params = new HttpParams();
    if (category) params = params.set('category', category);
    return this.http.get<StoreFilters>('/api/store/filters', { params });
  }

  getProduct(slug: string): Observable<StoreProduct> {
    return this.http.get<StoreProduct>(`/api/store/products/${encodeURIComponent(slug)}`);
  }

  getBrand(slug: string): Observable<StoreBrand> {
    return this.http.get<StoreBrand>(`/api/store/brands/${encodeURIComponent(slug)}`);
  }

  getCategory(slug: string): Observable<StoreCategory> {
    return this.http.get<StoreCategory>(`/api/store/categories/${encodeURIComponent(slug)}`);
  }

  getCategories(): Observable<StoreCategory[]> {
    return this.http.get<StoreCategory[]>('/api/store/categories');
  }

  getBrands(): Observable<StoreBrand[]> {
    return this.http.get<StoreBrand[]>('/api/store/brands');
  }

  imageUrl(mediaId: string, thumbnail = false): string {
    return `/api/Media/${encodeURIComponent(mediaId)}/file${thumbnail ? '?thumbnail=true' : ''}`;
  }
}
