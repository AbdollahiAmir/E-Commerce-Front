import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ChangeOrderStatusRequest,
  EditTrackingCodeRequest,
  MarkPaymentRefundedRequest,
  OrderDetails,
  OrderListItem,
  OrdersQuery,
  PagedOrders,
} from './orders.models';

@Injectable({ providedIn: 'root' })
export class OrdersApiService {
  private readonly http = inject(HttpClient);

  getPaged(query: OrdersQuery): Observable<PagedOrders<OrderListItem>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.userId !== undefined) params = params.set('userId', query.userId);
    if (query.status) params = params.set('status', query.status);
    if (query.refundRequired !== undefined) params = params.set('refundRequired', query.refundRequired);
    if (query.orderId !== undefined) params = params.set('search.orderId', query.orderId);
    if (query.receiverPhone?.trim()) params = params.set('search.receiverPhone', query.receiverPhone.trim());
    if (query.trackingCode?.trim()) params = params.set('search.trackingCode', query.trackingCode.trim());
    if (query.from) params = params.set('search.from', query.from);
    if (query.to) params = params.set('search.to', query.to);
    return this.http.get<PagedOrders<OrderListItem>>('/api/admin/orders', { params });
  }

  getById(id: number): Observable<OrderDetails> {
    return this.http.get<OrderDetails>(`/api/admin/orders/${id}`);
  }

  changeStatus(id: number, request: ChangeOrderStatusRequest): Observable<OrderDetails> {
    return this.http.patch<OrderDetails>(`/api/admin/orders/${id}/status`, request);
  }

  editTrackingCode(id: number, request: EditTrackingCodeRequest): Observable<OrderDetails> {
    return this.http.patch<OrderDetails>(`/api/admin/orders/${id}/tracking-code`, request);
  }

  markRefunded(orderId: number, paymentId: number, request: MarkPaymentRefundedRequest): Observable<OrderDetails> {
    return this.http.post<OrderDetails>(`/api/admin/orders/${orderId}/payments/${paymentId}/refunded`, request);
  }
}
