export type SeoTarget = 'Product' | 'Brand' | 'Category' | 'BlogPost' | 'BlogCategory' | 'BlogTag';

export interface PagedSeo<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface SeoListItem {
  id: number;
  name: string;
  slug: string;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  isComplete: boolean;
}

export interface SeoDetails {
  id: number;
  target: number;
  name: string;
  slug: string;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  coverAlt: string | null;
  rowVersion: string | null;
}

export interface SaveSeoRequest {
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  rowVersion: string | null;
}
