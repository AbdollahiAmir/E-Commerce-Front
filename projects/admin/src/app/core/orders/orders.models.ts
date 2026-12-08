export type OrderStatus =
  | 'PendingPayment'
  | 'Paid'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Expired';

export type PaymentStatus = 'Pending' | 'Succeeded' | 'Failed' | 'RefundRequired' | 'Refunded';

export interface PagedOrders<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface OrderListItem {
  id: number;
  userId: number;
  status: OrderStatus;
  total: number;
  receiverName: string;
  itemCount: number;
  refundRequired: boolean;
  createdAt: string;
}

export interface OrderItem {
  id: number;
  variantId: number | null;
  productId: number;
  productName: string;
  sku: string;
  variantTitle: string | null;
  unitPrice: number;
  discountAmount: number;
  quantity: number;
  isDownloadable: boolean;
}

export interface Payment {
  id: number;
  status: PaymentStatus;
  amount: number;
  refId: number | null;
  cardPan: string | null;
  createdAt: string;
  refundedByUserId: number | null;
  refundedByName: string | null;
  refundedAt: string | null;
  refundReference: string | null;
}

export interface OrderStatusHistory {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  changedByUserId: number | null;
  changedByName: string | null;
  note: string | null;
  createdAt: string;
}

export interface OrderDetails {
  id: number;
  userId: number;
  status: OrderStatus;
  isDigitalOnly: boolean;
  itemsTotal: number;
  shippingCost: number;
  total: number;
  discountCode: string | null;
  discountAmount: number;
  receiverName: string;
  receiverPhone: string;
  provinceName: string;
  cityName: string;
  postalCode: string;
  addressLine: string;
  trackingCode: string | null;
  createdAt: string;
  expiresAt: string;
  paidAt: string | null;
  deliveredAt: string | null;
  returnDeadline: string | null;
  items: OrderItem[];
  payments: Payment[];
  history: OrderStatusHistory[];
  rowVersion: string;
}

export interface OrdersQuery {
  page: number;
  pageSize: number;
  status?: OrderStatus;
  refundRequired?: boolean;
  orderId?: number;
  receiverPhone?: string;
  trackingCode?: string;
  from?: string;
  to?: string;
  userId?: number;
}

export interface ChangeOrderStatusRequest {
  status: OrderStatus;
  trackingCode?: string | null;
  note?: string | null;
  rowVersion: string;
}

export interface EditTrackingCodeRequest {
  trackingCode: string;
  rowVersion: string;
}

export interface MarkPaymentRefundedRequest {
  reference: string;
}
