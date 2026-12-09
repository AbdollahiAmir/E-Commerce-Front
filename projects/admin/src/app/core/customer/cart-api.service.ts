import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CustomerCart, MergeCartItemRequest, MergeCartResult, SetCartItemRequest } from './cart.models';

@Injectable({ providedIn: 'root' })
export class CartApiService {
  private readonly http = inject(HttpClient);

  getCart(): Observable<CustomerCart> {
    return this.http.get<CustomerCart>('/api/cart');
  }

  setItem(variantId: number, request: SetCartItemRequest): Observable<CustomerCart> {
    return this.http.put<CustomerCart>(`/api/cart/items/${variantId}`, request);
  }

  removeItem(variantId: number): Observable<CustomerCart> {
    return this.http.delete<CustomerCart>(`/api/cart/items/${variantId}`);
  }

  clear(): Observable<void> {
    return this.http.delete<void>('/api/cart');
  }

  merge(items: MergeCartItemRequest[]): Observable<MergeCartResult> {
    return this.http.post<MergeCartResult>('/api/cart/merge', { items });
  }
}
