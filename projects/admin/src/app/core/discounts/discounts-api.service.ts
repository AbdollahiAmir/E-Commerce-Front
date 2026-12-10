import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CustomerLookup,
  DiscountCategory,
  DiscountProduct,
  DiscountDetails,
  DiscountListItem,
  DiscountUsage,
  EditDiscountRequest,
  PagedDiscounts,
  SaveDiscountRequest,
} from './discounts.models';

@Injectable({ providedIn: 'root' })
export class DiscountsApiService {
  private readonly http = inject(HttpClient);

  getPaged(page: number, pageSize: number, search: string, isActive?: boolean): Observable<PagedDiscounts<DiscountListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search.trim()) params = params.set('search', search.trim());
    if (isActive !== undefined) params = params.set('isActive', isActive);
    return this.http.get<PagedDiscounts<DiscountListItem>>('/api/admin/discounts', { params });
  }

  getById(id: number): Observable<DiscountDetails> {
    return this.http.get<DiscountDetails>(`/api/admin/discounts/${id}`);
  }

  create(request: SaveDiscountRequest): Observable<DiscountDetails> {
    return this.http.post<DiscountDetails>('/api/admin/discounts', request);
  }

  edit(id: number, request: EditDiscountRequest): Observable<DiscountDetails> {
    return this.http.put<DiscountDetails>(`/api/admin/discounts/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/discounts/${id}`);
  }

  getUsages(id: number, page = 1, pageSize = 20): Observable<PagedDiscounts<DiscountUsage>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<PagedDiscounts<DiscountUsage>>(`/api/admin/discounts/${id}/usages`, { params });
  }

  searchCustomers(search: string, page = 1, pageSize = 10): Observable<PagedDiscounts<CustomerLookup>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize).set('search', search.trim());
    return this.http.get<PagedDiscounts<CustomerLookup>>('/api/admin/discounts/lookups/customers', { params });
  }

  searchCategories(search: string): Observable<DiscountCategory[]> {
    const params = new HttpParams().set('search', search.trim());
    return this.http.get<DiscountCategory[]>('/api/admin/discounts/lookups/categories', { params });
  }

  searchBrands(search: string): Observable<DiscountProduct[]> {
    const params = new HttpParams().set('search', search.trim());
    return this.http.get<DiscountProduct[]>('/api/admin/discounts/lookups/brands', { params });
  }

  searchProducts(search: string): Observable<DiscountProduct[]> {
    const params = new HttpParams().set('search', search.trim());
    return this.http.get<DiscountProduct[]>('/api/admin/discounts/lookups/products', { params });
  }
}
