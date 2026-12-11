export type ProductType = 'Variable' | 'Simple' | 'Downloadable';

export interface ProductListItem {
  id: number;
  name: string;
  slug: string;
  brandId: number | null;
  brandName: string | null;
  isActive: boolean;
  variantCount: number;
  type: ProductType;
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
  type?: ProductType;
}

export interface ProductCategory {
  id: number;
  name: string;
  slug: string;
}

export interface ProductDetails extends ProductListItem {
  description: string | null;
  categories: ProductCategory[];
  updatedAt: string | null;
  type: ProductType;
  defaultVariantId: number | null;
  downloadLimit: number | null;
  downloadExpiryDays: number | null;
  rowVersion: string;
}

export interface ProductCreateRequest {
  name: string;
  slug: string | null;
  description: string | null;
  brandId?: number;
  categoryIds: number[];
  type: ProductType;
  sku?: string | null;
  price?: number | null;
  costPrice?: number | null;
  stockQuantity?: number;
  downloadLimit?: number | null;
  downloadExpiryDays?: number | null;
  isActive: boolean;
}

export interface ProductEditRequest {
  name: string;
  slug?: string;
  description: string;
  brandId?: number;
  removeBrand?: boolean;
  categoryIds: number[];
  downloadLimit?: number | null;
  downloadExpiryDays?: number | null;
  rowVersion: string;
}

export interface BrandOption {
  id: number;
  name: string;
  isActive: boolean;
}

export interface CategoryTreeItem {
  id: number;
  name: string;
  slug: string;
  isActive: boolean;
  children: CategoryTreeItem[];
}

export interface ProductImage {
  id: number;
  productId: number;
  mediaId: string;
  altText: string | null;
  displayOrder: number;
  isMain: boolean;
  createdAt: string;
  rowVersion: string;
}

export interface AddProductImageRequest {
  mediaId: string;
  altText?: string | null;
  displayOrder?: number;
  isMain: boolean;
}

export interface EditProductImageRequest {
  altText?: string;
  displayOrder?: number;
  isMain?: boolean;
  rowVersion: string;
}
