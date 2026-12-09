import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BrandOption, PagedResult } from './product.models';
import { CategoryTreeItem } from './catalog.models';

@Injectable({ providedIn: 'root' })
export class ProductLookupService {
  private readonly http = inject(HttpClient);

  getBrands(): Observable<PagedResult<BrandOption>> {
    const params = new HttpParams().set('page', 1).set('pageSize', 100);
    return this.http.get<PagedResult<BrandOption>>('/api/Brands', { params });
  }

  getCategoryTree(): Observable<CategoryTreeItem[]> {
    return this.http.get<CategoryTreeItem[]>('/api/Categories/tree');
  }
}
