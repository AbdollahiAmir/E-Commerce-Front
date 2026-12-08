export type ReturnStatus = 'Requested' | 'Approved' | 'Rejected' | 'Received' | 'Refunded' | 'Cancelled';

export interface PagedReturns<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ReturnListItem {
  id: number;
  orderId: number;
  userId: number;
  status: ReturnStatus;
  itemCount: number;
  refundAmount: number | null;
  createdAt: string;
}

export interface ReturnItem {
  orderItemId: number;
  productName: string;
  sku: string;
  variantTitle: string | null;
  unitPrice: number;
  netValue: number;
  quantity: number;
  restocked: boolean;
}

export interface ReturnDetails {
  id: number;
  orderId: number;
  userId: number;
  status: ReturnStatus;
  reason: string;
  adminNote: string | null;
  itemsValue: number;
  shippingCost: number;
  maxRefundAmount: number | null;
  refundAmount: number | null;
  refundReference: string | null;
  closedByUserId: number | null;
  closedByName: string | null;
  closedAt: string | null;
  reviewedByUserId: number | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  receivedByUserId: number | null;
  receivedByName: string | null;
  receivedAt: string | null;
  refundedByUserId: number | null;
  refundedByName: string | null;
  refundedAt: string | null;
  createdAt: string;
  items: ReturnItem[];
  rowVersion: string;
}

export interface ReturnActionRequest {
  note?: string | null;
  rowVersion: string;
}

export interface ReceiveReturnRequest {
  restockOrderItemIds: number[];
  rowVersion: string;
}

export interface RefundReturnRequest {
  amount: number;
  reference: string;
  rowVersion: string;
}
