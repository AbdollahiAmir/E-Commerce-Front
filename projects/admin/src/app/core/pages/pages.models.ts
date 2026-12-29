export type PageStatus = 'draft' | 'published';

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface PageCapabilities {
  canEditContent: boolean;
  canEditSeo: boolean;
  canAddBlocks: boolean;
  canDeleteBlocks: boolean;
  canMoveBlocks: boolean;
  canEditStyles: boolean;
  canEditLayout: boolean;
  canEditSlug: boolean;
  canDelete: boolean;
}

export interface PageListItem {
  id: number;
  kind: 'builder' | 'locked';
  capabilities: PageCapabilities;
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
  width?: string | null;
  height?: string | null;
  minWidth?: string | null;
  minHeight?: string | null;
  maxHeight?: string | null;
  flexBasis?: string | null;
  flexGrow?: number | null;
  flexShrink?: number | null;
  alignSelf?: string | null;
  order?: number | null;
}

export interface PageLayoutSettings {
  direction?: string | null;
  wrap?: string | null;
  justifyContent?: string | null;
  alignItems?: string | null;
  alignContent?: string | null;
  gap?: string | null;
  rowGap?: string | null;
  columnGap?: string | null;
}

export interface PageDeviceOverride {
  hidden?: boolean | null;
  style?: Omit<PageBlockStyle, 'backgroundImage'> | null;
  layout?: PageLayoutSettings | null;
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
