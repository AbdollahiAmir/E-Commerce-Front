import { PagedResult } from './product.models';

export interface AttributeListItem {
  id: number;
  name: string;
  code: string;
  isColor: boolean;
  isActive: boolean;
  usageCount: number;
}

export interface AttributeDetails {
  id: number;
  name: string;
  code: string;
  isColor: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface CreateAttributeRequest {
  name: string;
  code: string;
  isColor: boolean;
  isActive: false;
}

export interface EditAttributeRequest {
  name?: string;
  isActive?: boolean;
  rowVersion: string;
}

export interface SetAttributeActiveRequest {
  isActive: boolean;
  rowVersion: string;
}

export type PagedAttributes = PagedResult<AttributeListItem>;
