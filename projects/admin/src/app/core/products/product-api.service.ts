import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResult, ProductListItem, ProductQuery } from './product.models';

@Injectable({ providedIn: 'root' })
export class ProductApiService {
  private readonly http = inject(HttpClient);

  getPaged(query: ProductQuery): Observable<PagedResult<ProductListItem>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize);

    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }

    if (query.brandId !== undefined) {
      params = params.set('brandId', query.brandId);
    }

    if (query.categoryId !== undefined) {
      params = params.set('categoryId', query.categoryId);
    }

    if (query.isActive !== undefined) {
      params = params.set('isActive', query.isActive);
    }

    return this.http.get<PagedResult<ProductListItem>>('/api/Products', { params });
  }
}
