import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { OrderDetails, OrderListItem, OrderStatus, OrdersQuery, PagedOrders } from '../orders/orders.models';

export interface CheckoutPreview {
  itemsTotal: number;
  shippingCost: number;
  total: number;
  discountCode: string | null;
  discountAmount: number;
}

export interface CreateCustomerOrderRequest {
  addressId?: number | null;
  expectedTotal: number;
  discountCode: string | null;
}

export interface StartPaymentResult {
  paymentUrl: string | null;
}

@Injectable({ providedIn: 'root' })
export class CustomerOrdersApiService {
  private readonly http = inject(HttpClient);

  getPaged(page: number, pageSize: number, status?: OrderStatus): Observable<PagedOrders<OrderListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status) params = params.set('status', status);
    return this.http.get<PagedOrders<OrderListItem>>('/api/orders', { params });
  }

  getById(id: number): Observable<OrderDetails> {
    return this.http.get<OrderDetails>(`/api/orders/${id}`);
  }

  preview(addressId: number | null, discountCode: string): Observable<CheckoutPreview> {
    let params = new HttpParams();
    if (addressId !== null) params = params.set('addressId', addressId);
    if (discountCode.trim()) params = params.set('discountCode', discountCode.trim());
    return this.http.get<CheckoutPreview>('/api/orders/preview', { params });
  }

  create(request: CreateCustomerOrderRequest): Observable<OrderDetails> {
    return this.http.post<OrderDetails>('/api/orders', request);
  }

  cancel(id: number): Observable<OrderDetails> {
    return this.http.post<OrderDetails>(`/api/orders/${id}/cancel`, {});
  }

  pay(id: number): Observable<StartPaymentResult> {
    return this.http.post<StartPaymentResult>(`/api/orders/${id}/pay`, {});
  }
}
