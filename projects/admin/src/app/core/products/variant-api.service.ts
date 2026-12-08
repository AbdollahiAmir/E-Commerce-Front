import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResult } from './product.models';
import {
  CreateVariantRequest,
  EditVariantRequest,
  ProductAttributeOption,
  ProductVariant,
  VariantListItem,
} from './variant.models';

@Injectable({ providedIn: 'root' })
export class VariantApiService {
  private readonly http = inject(HttpClient);

  getForProduct(productId: number): Observable<PagedResult<VariantListItem>> {
    const params = new HttpParams()
      .set('page', 1)
      .set('pageSize', 100)
      .set('productId', productId);
    return this.http.get<PagedResult<VariantListItem>>('/api/Variants', { params });
  }

  getById(id: number): Observable<ProductVariant> {
    return this.http.get<ProductVariant>(`/api/Variants/${id}`);
  }

  create(request: CreateVariantRequest): Observable<ProductVariant> {
    return this.http.post<ProductVariant>('/api/Variants', request);
  }

  edit(id: number, request: EditVariantRequest): Observable<ProductVariant> {
    return this.http.patch<ProductVariant>(`/api/Variants/${id}`, request);
  }

  adjustStock(id: number, delta: number): Observable<ProductVariant> {
    return this.http.post<ProductVariant>(`/api/Variants/${id}/stock`, { delta });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/Variants/${id}`);
  }

  getAttributes(): Observable<PagedResult<ProductAttributeOption>> {
    const params = new HttpParams().set('page', 1).set('pageSize', 100);
    return this.http.get<PagedResult<ProductAttributeOption>>('/api/Attributes', { params });
  }
}
