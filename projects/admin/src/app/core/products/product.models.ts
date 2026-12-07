export interface ProductListItem {
  id: number;
  name: string;
  slug: string;
  brandId: number | null;
  brandName: string | null;
  isActive: boolean;
  variantCount: number;
  createdAt: string;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ProductQuery {
  page: number;
  pageSize: number;
  search?: string;
  brandId?: number;
  categoryId?: number;
  isActive?: boolean;
}
