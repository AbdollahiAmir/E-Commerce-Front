import { Injectable, signal } from '@angular/core';
import { CustomerCart } from './cart.models';

@Injectable({ providedIn: 'root' })
export class CartBadgeService {
  readonly count = signal(0);

  update(cart: CustomerCart): void {
    this.count.set(cart.items.reduce((sum, item) => sum + item.quantity, 0));
  }
}
