import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { CartApiService } from './cart-api.service';
import { MergeCartResult } from './cart.models';

export interface GuestCartItem {
  variantId: number;
  productId: number;
  productSlug: string;
  productName: string;
  sku: string;
  variantTitle: string | null;
  imageMediaId: string | null;
  unitPrice: number;
  quantity: number;
  maxQuantity: number;
  isDownloadable: boolean;
}

const STORAGE_KEY = 'storefront.guest-cart';
const MAX_ITEMS = 50;
const MAX_QUANTITY = 100;

@Injectable({ providedIn: 'root' })
export class GuestCartService {
  private readonly cartApi = inject(CartApiService);
  readonly items = signal<GuestCartItem[]>(this.read());
  readonly quantityCount = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));

  add(item: GuestCartItem): void {
    const current = this.items();
    const existing = current.find(entry => entry.variantId === item.variantId);
    if (!existing && current.length >= MAX_ITEMS) {
      throw new Error('سبد خرید حداکثر ۵۰ قلم می‌تواند داشته باشد.');
    }
    const limit = Math.max(1, Math.min(item.maxQuantity || MAX_QUANTITY, MAX_QUANTITY, item.isDownloadable ? 1 : MAX_QUANTITY));
    const next = existing
      ? current.map(entry => entry.variantId === item.variantId ? { ...entry, quantity: Math.min(entry.quantity + 1, limit) } : entry)
      : [...current, { ...item, quantity: 1, maxQuantity: limit }];
    this.save(next);
  }

  setQuantity(variantId: number, quantity: number): void {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) return;
    this.save(this.items().map(item => item.variantId === variantId
      ? { ...item, quantity: Math.min(quantity, item.maxQuantity, item.isDownloadable ? 1 : MAX_QUANTITY) }
      : item));
  }

  remove(variantId: number): void {
    this.save(this.items().filter(item => item.variantId !== variantId));
  }

  clear(): void {
    this.items.set([]);
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* Keep the in-memory cart for this session. */ }
  }

  merge(): Observable<MergeCartResult> | null {
    const items = this.items();
    if (!items.length) return null;
    return this.cartApi.merge(items.map(item => ({ variantId: item.variantId, quantity: item.quantity }))).pipe(
      tap(() => this.clear()),
    );
  }

  private read(): GuestCartItem[] {
    try {
      if (typeof localStorage === 'undefined') return [];
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const validItems = parsed.filter((item): item is GuestCartItem =>
        !!item && Number.isInteger(item.variantId) && item.variantId > 0
        && Number.isInteger(item.productId) && item.productId > 0
        && typeof item.productSlug === 'string' && typeof item.productName === 'string'
        && typeof item.sku === 'string'
        && (item.variantTitle === null || typeof item.variantTitle === 'string')
        && (item.imageMediaId === null || typeof item.imageMediaId === 'string')
        && Number.isFinite(item.unitPrice) && item.unitPrice >= 0
        && Number.isInteger(item.quantity) && item.quantity > 0
        && Number.isInteger(item.maxQuantity) && item.maxQuantity > 0
        && typeof item.isDownloadable === 'boolean').slice(0, MAX_ITEMS);
      return validItems.map(item => {
        const maxQuantity = Math.max(1, Math.min(item.maxQuantity, MAX_QUANTITY, item.isDownloadable ? 1 : MAX_QUANTITY));
        return { ...item, maxQuantity, quantity: Math.max(1, Math.min(item.quantity, maxQuantity)) };
      });
    } catch {
      return [];
    }
  }

  private save(items: GuestCartItem[]): void {
    this.items.set(items);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch { /* Keep the in-memory cart for this session. */ }
  }
}
