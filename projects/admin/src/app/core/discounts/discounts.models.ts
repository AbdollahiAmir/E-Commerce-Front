export type DiscountType = 'Percentage' | 'FixedAmount';
export type DiscountAudience = 'AllCustomers' | 'SpecificUsers';
export type DiscountProductScope = 'AllProducts' | 'SelectedProducts';

export interface PagedDiscounts<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface DiscountListItem {
  id: number;
  code: string;
  description: string | null;
  type: DiscountType;
  value: number;
  audience: DiscountAudience;
  productScope: DiscountProductScope;
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
  usedCount: number;
  totalUsageLimit: number | null;
  createdAt: string;
}

export interface DiscountProduct {
  id: number;
  name: string;
}

export interface DiscountCategory extends DiscountProduct {
  parentId: number | null;
  path: string;
}

export interface DiscountUser {
  id: number;
  fullName: string;
  phoneNumber: string | null;
}

export interface DiscountDetails extends DiscountListItem {
  maxDiscountAmount: number | null;
  minItemsTotal: number | null;
  perUserLimit: number | null;
  createdByUserId: number | null;
  createdByName: string | null;
  updatedAt: string | null;
  products: DiscountProduct[];
  categories: DiscountProduct[];
  brands: DiscountProduct[];
  users: DiscountUser[];
  rowVersion: string;
}

export interface DiscountUsage {
  orderId: number;
  userId: number;
  status: string;
  discountAmount: number;
  total: number;
  createdAt: string;
}

export interface CustomerLookup {
  id: number;
  fullName: string;
  phoneNumber: string | null;
}

export interface SaveDiscountRequest {
  code: string;
  description: string | null;
  type: DiscountType;
  value: number;
  maxDiscountAmount: number | null;
  minItemsTotal: number | null;
  startsAt: string | null;
  endsAt: string | null;
  totalUsageLimit: number | null;
  perUserLimit: number | null;
  audience: DiscountAudience;
  productScope: DiscountProductScope;
  userIds: number[];
  productIds: number[];
  categoryIds: number[];
  brandIds: number[];
  isActive: boolean;
}

export interface EditDiscountRequest extends SaveDiscountRequest {
  rowVersion: string;
}
