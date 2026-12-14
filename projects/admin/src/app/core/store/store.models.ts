export interface StorePagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface StoreProductListItem {
  id: number;
  name: string;
  slug: string;
  type: string | number;
  brandName: string | null;
  brandSlug: string | null;
  minPrice: number;
  maxPrice: number;
  inStock: boolean;
  imageMediaId: string | null;
  imageAlt: string | null;
  createdAt: string;
}

export interface StoreImage {
  mediaId: string;
  alt: string | null;
  isMain: boolean;
}

export interface StoreVariantAttribute {
  name: string;
  code: string;
  isColor: boolean;
  value: string;
  colorCode: string | null;
}

export interface StoreVariant {
  id: number;
  sku: string;
  price: number;
  inStock: boolean;
  maxQuantity: number;
  isPurchasable: boolean;
  description: string | null;
  useProductImages: boolean;
  attributes: StoreVariantAttribute[];
  images: StoreImage[];
}

export interface StoreProduct {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  type: string | number;
  brand: { id: number; name: string; slug: string } | null;
  categories: Array<{ id: number; name: string; slug: string }>;
  minPrice: number;
  maxPrice: number;
  inStock: boolean;
  isPurchasable: boolean;
  images: StoreImage[];
  variants: StoreVariant[];
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  createdAt: string;
  updatedAt: string | null;
}

export interface StoreCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageMediaId: string | null;
  imageAlt: string | null;
  parentId: number | null;
  productCount: number;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  children: StoreCategory[];
}

export interface StoreBrand {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  logoMediaId: string | null;
  logoAlt: string | null;
  productCount: number;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
}


export interface StoreFilters {
  minPrice: number | null;
  maxPrice: number | null;
  brands: Array<{ name: string; slug: string; count: number }>;
  attributes: Array<{
    code: string;
    name: string;
    isColor: boolean;
    values: Array<{ value: string; colorCode: string | null; count: number }>;
  }>;
}
