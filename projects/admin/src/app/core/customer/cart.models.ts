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
  isDownloadable: boolean;
}

export interface CustomerCart {
  items: CustomerCartItem[];
  itemsTotal: number;
  canCheckout: boolean;
  requiresShipping: boolean;
}

export interface SetCartItemRequest {
  quantity: number;
}

export interface MergeCartItemRequest {
  variantId: number;
  quantity: number;
}

export interface MergeCartResult {
  cart: CustomerCart;
  skippedVariantIds: number[];
  reducedVariantIds: number[];
}
