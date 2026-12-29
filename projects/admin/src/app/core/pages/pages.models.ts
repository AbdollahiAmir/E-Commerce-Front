export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface PageSlug {
  slug: string;
  updatedAt: string;
}

export interface PageMenuItem {
  slug: string;
  title: string;
  showInHeader: boolean;
  showInFooter: boolean;
  menuOrder: number;
}

export type UnifiedPageType = 'SYSTEM' | 'CUSTOM';

export interface UnifiedPageListItem {
  id: number;
  slug: string;
  title: string;
  type: UnifiedPageType;
  systemKey: string | null;
  isActive: boolean;
  showInHeader: boolean;
  showInFooter: boolean;
  menuOrder: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface UnifiedPage extends UnifiedPageListItem {
  content: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  ogImageMediaId: string | null;
  ogImageUrl: string | null;
}

export interface UnifiedPageRequest {
  title: string;
  slug: string;
  content: string | null;
  isActive: boolean;
  showInHeader: boolean;
  showInFooter: boolean;
  menuOrder: number;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  ogImageMediaId: string | null;
}

export interface UnifiedPublicPage {
  slug: string;
  title: string;
  type: UnifiedPageType;
  systemKey: string | null;
  content: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  ogImageUrl: string | null;
  updatedAt: string;
}
