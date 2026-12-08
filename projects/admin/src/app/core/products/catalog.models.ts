import { PagedResult } from './product.models';

export interface BrandListItem {
  id: number;
  name: string;
  slug: string;
  logoMediaId: string | null;
  isActive: boolean;
  productCount: number;
}

export interface BrandDetails {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  logoMediaId: string | null;
  logoAlt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface CreateBrandRequest {
  name: string;
  slug: string | null;
  description: string | null;
  logoMediaId: string | null;
  logoAlt: string | null;
  isActive: boolean;
}

export interface EditBrandRequest {
  name?: string;
  slug?: string;
  description?: string;
  logoMediaId?: string | null;
  logoAlt?: string;
  removeLogo?: boolean;
  isActive?: boolean;
  rowVersion: string;
}

export type PagedBrands = PagedResult<BrandListItem>;

export interface CategoryListItem {
  id: number;
  name: string;
  slug: string;
  parentCategoryId: number | null;
  imageMediaId: string | null;
  isActive: boolean;
  childCount: number;
  directProductCount: number;
}

export interface CategoryTreeItem {
  id: number;
  name: string;
  slug: string;
  imageMediaId: string | null;
  isActive: boolean;
  children: CategoryTreeItem[];
}

export interface CategoryBreadcrumbItem {
  id: number;
  name: string;
  slug: string;
}

export interface CategoryDetails {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageMediaId: string | null;
  imageAlt: string | null;
  parentCategoryId: number | null;
  breadcrumb: CategoryBreadcrumbItem[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface CreateCategoryRequest {
  name: string;
  slug: string | null;
  description: string | null;
  imageMediaId: string | null;
  imageAlt: string | null;
  parentCategoryId: number | null;
  isActive: boolean;
}

export interface EditCategoryRequest {
  name?: string;
  slug?: string;
  description?: string;
  imageMediaId?: string | null;
  imageAlt?: string;
  removeImage?: boolean;
  parentCategoryId?: number | null;
  removeParent?: boolean;
  isActive?: boolean;
  rowVersion: string;
}

export type PagedCategories = PagedResult<CategoryListItem>;
