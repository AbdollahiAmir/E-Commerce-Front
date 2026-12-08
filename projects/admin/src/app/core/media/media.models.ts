import { PagedResult } from '../products/product.models';

export interface MediaItem {
  id: string;
  originalFileName: string;
  size: number;
  width: number | null;
  height: number | null;
  createdAt: string;
  isUsed: boolean;
}

export interface MediaUploadResult {
  id: string;
  originalFileName: string;
  contentType: string;
  size: number;
  width: number;
  height: number;
  createdAt: string;
}

export type PagedMedia = PagedResult<MediaItem>;
