import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  BrandDetails,
  BrandListItem,
  CategoryDetails,
  CategoryListItem,
  CategoryTreeItem,
  CreateBrandRequest,
  CreateCategoryRequest,
  EditBrandRequest,
  EditCategoryRequest,
  PagedBrands,
  PagedCategories,
} from './catalog.models';

@Injectable({ providedIn: 'root' })
export class CatalogApiService {
  private readonly http = inject(HttpClient);

  getBrands(page: number, pageSize: number, search: string): Observable<PagedBrands> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search.trim()) params = params.set('search', search.trim());
    return this.http.get<PagedBrands>('/api/Brands', { params });
  }

  getBrand(id: number): Observable<BrandDetails> {
    return this.http.get<BrandDetails>(`/api/Brands/${id}`);
  }

  createBrand(request: CreateBrandRequest): Observable<BrandDetails> {
    return this.http.post<BrandDetails>('/api/Brands', request);
  }

  editBrand(id: number, request: EditBrandRequest): Observable<BrandDetails> {
    return this.http.patch<BrandDetails>(`/api/Brands/${id}`, request);
  }

  deleteBrand(id: number): Observable<void> {
    return this.http.delete<void>(`/api/Brands/${id}`);
  }

  getCategories(page: number, pageSize: number, search: string): Observable<PagedCategories> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search.trim()) params = params.set('search', search.trim());
    return this.http.get<PagedCategories>('/api/Categories', { params });
  }

  getCategoryTree(): Observable<CategoryTreeItem[]> {
    return this.http.get<CategoryTreeItem[]>('/api/Categories/tree');
  }

  getCategory(id: number): Observable<CategoryDetails> {
    return this.http.get<CategoryDetails>(`/api/Categories/${id}`);
  }

  createCategory(request: CreateCategoryRequest): Observable<CategoryDetails> {
    return this.http.post<CategoryDetails>('/api/Categories', request);
  }

  editCategory(id: number, request: EditCategoryRequest): Observable<CategoryDetails> {
    return this.http.patch<CategoryDetails>(`/api/Categories/${id}`, request);
  }

  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`/api/Categories/${id}`);
  }

  uploadImage(file: File): Observable<{ id: string }> {
    const body = new FormData();
    body.append('image', file);
    return this.http.post<{ id: string }>('/api/Media', body);
  }

  imageUrl(id: string): string {
    return `/api/Media/${encodeURIComponent(id)}/file`;
  }
}
