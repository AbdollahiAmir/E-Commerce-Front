import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedReturns, ReturnDetails, ReturnListItem, ReturnStatus } from '../orders/returns.models';

export interface CreateCustomerReturnRequest {
  reason: string;
  items: { orderItemId: number; quantity: number }[];
}

@Injectable({ providedIn: 'root' })
export class CustomerReturnsApiService {
  private readonly http = inject(HttpClient);

  getPaged(page: number, pageSize: number, status?: ReturnStatus, orderId?: number): Observable<PagedReturns<ReturnListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status) params = params.set('status', status);
    if (orderId !== undefined) params = params.set('orderId', orderId);
    return this.http.get<PagedReturns<ReturnListItem>>('/api/returns', { params });
  }

  getById(id: number): Observable<ReturnDetails> {
    return this.http.get<ReturnDetails>(`/api/returns/${id}`);
  }

  create(orderId: number, request: CreateCustomerReturnRequest): Observable<ReturnDetails> {
    return this.http.post<ReturnDetails>(`/api/orders/${orderId}/returns`, request);
  }

  cancel(id: number): Observable<ReturnDetails> {
    return this.http.post<ReturnDetails>(`/api/returns/${id}/cancel`, {});
  }
}
