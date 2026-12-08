import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  PagedReturns,
  ReceiveReturnRequest,
  RefundReturnRequest,
  ReturnActionRequest,
  ReturnDetails,
  ReturnListItem,
  ReturnStatus,
} from './returns.models';

@Injectable({ providedIn: 'root' })
export class ReturnsApiService {
  private readonly http = inject(HttpClient);

  getPaged(page: number, pageSize: number, status?: ReturnStatus, orderId?: number, userId?: number): Observable<PagedReturns<ReturnListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status) params = params.set('status', status);
    if (orderId !== undefined) params = params.set('orderId', orderId);
    if (userId !== undefined) params = params.set('userId', userId);
    return this.http.get<PagedReturns<ReturnListItem>>('/api/admin/returns', { params });
  }

  getById(id: number): Observable<ReturnDetails> {
    return this.http.get<ReturnDetails>(`/api/admin/returns/${id}`);
  }

  approve(id: number, request: ReturnActionRequest): Observable<ReturnDetails> {
    return this.http.post<ReturnDetails>(`/api/admin/returns/${id}/approve`, request);
  }

  reject(id: number, request: ReturnActionRequest & { note: string }): Observable<ReturnDetails> {
    return this.http.post<ReturnDetails>(`/api/admin/returns/${id}/reject`, request);
  }

  close(id: number, request: ReturnActionRequest & { note: string }): Observable<ReturnDetails> {
    return this.http.post<ReturnDetails>(`/api/admin/returns/${id}/close`, request);
  }

  receive(id: number, request: ReceiveReturnRequest): Observable<ReturnDetails> {
    return this.http.post<ReturnDetails>(`/api/admin/returns/${id}/receive`, request);
  }

  refund(id: number, request: RefundReturnRequest): Observable<ReturnDetails> {
    return this.http.post<ReturnDetails>(`/api/admin/returns/${id}/refund`, request);
  }
}
