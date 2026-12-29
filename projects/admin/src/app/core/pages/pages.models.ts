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

export type StaticPageKey = 'home' | 'products' | 'blog';
export type StaticSlotType = 'text' | 'link' | 'image';

export interface StaticPageSlot {
  key: string;
  type: StaticSlotType;
  text: string | null;
  url: string | null;
  mediaId: string | null;
  imageUrl: string | null;
  alt: string | null;
}

export interface StaticPageContent {
  pageKey: StaticPageKey;
  slots: StaticPageSlot[];
  updatedAt: string | null;
}

export interface SaveStaticPageSlot {
  key: string;
  type: StaticSlotType;
  text?: string | null;
  url?: string | null;
  mediaId?: string | null;
  alt?: string | null;
}

export interface SaveStaticPageContent {
  slots: SaveStaticPageSlot[];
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
