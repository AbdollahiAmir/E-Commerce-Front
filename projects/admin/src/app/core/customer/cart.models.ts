export interface CustomerCartItem {
  variantId: number;
  productId: number;
  productName: string;
  sku: string;
  variantTitle: string | null;
  imageMediaId: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  availableQuantity: number;
  isAvailable: boolean;
}

export interface CustomerCart {
  items: CustomerCartItem[];
  itemsTotal: number;
  canCheckout: boolean;
}

export interface SetCartItemRequest {
  quantity: number;
}
