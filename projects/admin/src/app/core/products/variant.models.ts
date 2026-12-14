import { PagedResult } from './product.models';

export interface ProductAttributeOption {
  id: number;
  name: string;
  code: string;
  isColor: boolean;
  isActive: boolean;
  usageCount: number;
}

export interface VariantAttributeInput {
  attributeId: number;
  value: string;
  colorCode?: string | null;
}

export interface VariantAttributeValue extends VariantAttributeInput {
  attributeName: string;
  attributeCode: string;
  isColor: boolean;
}

export interface VariantListItem {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  price: number;
  costPrice?: number | null;
  stockQuantity: number;
  isActive: boolean;
}

export interface ProductVariant extends VariantListItem {
  description: string | null;
  useProductDescription: boolean;
  useProductImages: boolean;
  attributes: VariantAttributeValue[];
  createdAt: string;
  updatedAt: string | null;
  rowVersion: string;
}

export interface CreateVariantRequest {
  productId: number;
  sku?: string | null;
  description: string | null;
  useProductDescription: boolean;
  useProductImages: boolean;
  price: number;
  costPrice?: number | null;
  stockQuantity: number;
  isActive: boolean;
  attributes: VariantAttributeInput[];
}

export interface EditVariantRequest {
  sku?: string;
  description?: string | null;
  useProductDescription?: boolean;
  useProductImages?: boolean;
  price?: number;
  costPrice?: number | null;
  removeCostPrice?: boolean;
  stockQuantity?: number;
  isActive?: boolean;
  attributes?: VariantAttributeInput[];
  rowVersion: string;
}

export type VariantPage = PagedResult<VariantListItem>;


export interface VariantImage {
  id: number;
  variantId: number;
  mediaId: string;
  altText: string | null;
  displayOrder: number;
  isMain: boolean;
  createdAt: string;
  inherited: boolean;
  rowVersion: string | null;
}

export interface AddVariantImageRequest {
  mediaId: string;
  altText?: string | null;
  displayOrder?: number;
  isMain: boolean;
}

export interface EditVariantImageRequest {
  altText?: string | null;
  displayOrder?: number;
  isMain?: boolean;
  rowVersion: string;
}
