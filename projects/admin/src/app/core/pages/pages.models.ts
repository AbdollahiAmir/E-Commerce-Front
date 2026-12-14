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
  isSystem: boolean;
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

export interface SpacingBox {
  top?: string | null;
  bottom?: string | null;
  start?: string | null;
  end?: string | null;
}

export interface PageBlockStyle {
  textColor?: string | null;
  background?: string | null;
  backgroundImage?: { mediaId: string; url?: string | null } | null;
  backgroundOverlay?: string | null;
  padding?: SpacingBox | null;
  margin?: SpacingBox | null;
  borderWidth?: string | null;
  borderColor?: string | null;
  borderStyle?: string | null;
  radius?: string | null;
  shadow?: string | null;
  textAlign?: string | null;
  maxWidth?: string | null;
}

export interface PageDeviceOverride {
  hidden?: boolean | null;
  style?: Omit<PageBlockStyle, 'backgroundImage'> | null;
}

export interface PageResponsiveSettings {
  mobile?: PageDeviceOverride | null;
  tablet?: PageDeviceOverride | null;
  desktop?: PageDeviceOverride | null;
}

export interface PageBlock {
  id: string;
  type: string;
  props: Record<string, unknown>;
  style?: PageBlockStyle | null;
  responsive?: PageResponsiveSettings | null;
}

export interface PageSettings {
  contentWidth?: string | null;
  background?: string | null;
}

export interface PageDocument {
  version: 1;
  settings?: PageSettings | null;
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
  styleTokens: Record<string, string[]>;
  minColumns: number;
  maxColumns: number;
  maxBlocksPerColumn: number;
  maxBlocksPerContainer: number;
  layoutBlockTypes: string[];
  nestedBlockTypes: string[];
  maxLayoutDepth: number;
  maxChildren: number;
  maxColumnSpan: number;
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
