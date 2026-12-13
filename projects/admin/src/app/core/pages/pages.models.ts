export type PageStatus = 'draft' | 'published';

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface PageListItem {
  id: number;
  slug: string;
  title: string;
  status: PageStatus;
  publishedAt: string | null;
  showInHeader: boolean;
  showInFooter: boolean;
  menuOrder: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface PageImageReference {
  mediaId: string;
  alt: string | null;
  url: string | null;
}

export interface PageBlock {
  id: string;
  type: string;
  props: Record<string, unknown>;
}

export interface PageDocument {
  version: 1;
  blocks: PageBlock[];
}

export interface PageDetails extends PageListItem {
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageMediaId: string | null;
  ogImageUrl: string | null;
  content: PageDocument;
  updatedByUserId: number | null;
  updatedByName: string | null;
  rowVersion: string;
}

export interface SavePageRequest {
  title: string;
  slug: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageMediaId: string | null;
  showInHeader: boolean;
  showInFooter: boolean;
  menuOrder: number;
  content: PageDocument;
}

export interface EditPageRequest extends SavePageRequest {
  rowVersion: string;
}

export interface PageConfig {
  reservedSlugs: string[];
  blockTypes: string[];
  allowedClasses: string[];
  palette: string[];
  icons: string[];
  maxBlocks: number;
  maxContentBytes: number;
}

export interface PublicPage {
  slug: string;
  title: string;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageUrl: string | null;
  publishedAt: string | null;
  updatedAt: string;
  content: PageDocument;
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
