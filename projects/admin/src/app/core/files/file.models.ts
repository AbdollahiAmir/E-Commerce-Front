import { PagedResult } from '../products/product.models';

export interface ManagedFile {
  id: string;
  title: string;
  originalFileName: string;
  extension: string;
  size: number;
  createdAt: string;
  isUsed: boolean;
  usageCount: number;
}

export interface ManagedFileDetails {
  id: string;
  rowVersion: string;
  title: string;
  originalFileName: string;
  extension: string;
  contentType: string;
  size: number;
  createdAt: string;
  updatedAt: string | null;
  usages: FileUsage[];
}

export interface FileUsage {
  productFileId: number;
  productId: number;
  productName: string;
}

export interface FileManagerSettings {
  maxUploadBytes: number;
  allowedExtensions: string[];
}

export interface UpdateManagedFileRequest {
  rowVersion: string;
  title: string;
}

export type PagedFiles = PagedResult<ManagedFile>;
