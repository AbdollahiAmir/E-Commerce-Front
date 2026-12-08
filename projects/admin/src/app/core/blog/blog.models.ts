export type BlogPostStatus = 'Draft' | 'Published';

export interface PagedBlog<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface BlogPostListItem {
  id: number;
  title: string;
  slug: string;
  summary: string | null;
  status: BlogPostStatus;
  isScheduled: boolean;
  coverMediaId: string | null;
  categoryId: number | null;
  categoryName: string | null;
  authorUserId: number | null;
  authorName: string | null;
  viewCount: number;
  publishedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface BlogPostDetails extends BlogPostListItem {
  content: string;
  coverAlt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  tagNames: string[];
  productIds: number[];
  imageMediaIds: string[];
  rowVersion: string;
}

export interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  postCount: number;
  createdAt: string;
  rowVersion: string;
}

export interface BlogTag {
  id: number;
  name: string;
  slug: string;
  postCount: number;
}

export interface SaveBlogPostRequest {
  title: string;
  slug: string | null;
  summary: string | null;
  content: string;
  coverMediaId: string | null;
  coverAlt: string | null;
  categoryId: number | null;
  tagNames: string[];
  metaTitle: string | null;
  metaDescription: string | null;
}

export interface EditBlogPostRequest extends SaveBlogPostRequest {
  rowVersion: string;
}

export interface PublishBlogPostRequest {
  publishAt: string | null;
}

export interface SaveBlogCategoryRequest {
  name: string;
  slug: string | null;
  description: string | null;
}

export interface EditBlogCategoryRequest extends SaveBlogCategoryRequest {
  rowVersion: string;
}

export interface PublicBlogTag {
  name: string;
  slug: string;
  postCount: number;
}

export interface PublicBlogCategory {
  name: string;
  slug: string;
  description: string | null;
  postCount: number;
}

export interface PublicBlogPostList {
  title: string;
  slug: string;
  summary: string | null;
  coverMediaId: string | null;
  coverAlt: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  tags: PublicBlogTag[];
  authorName: string | null;
  viewCount: number;
  publishedAt: string;
}

export interface PublicBlogProduct {
  id: number;
  name: string;
  slug: string;
  minPrice: number;
  inStock: boolean;
  imageMediaId: string | null;
  imageAlt: string | null;
}

export interface PublicBlogLink {
  title: string;
  slug: string;
}

export interface PublicBlogPost extends PublicBlogPostList {
  content: string;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  commentCount: number;
  previous: PublicBlogLink | null;
  next: PublicBlogLink | null;
  related: PublicBlogPostList[];
  products: PublicBlogProduct[];
  imageMediaIds: string[];
}

export interface PublicBlogComment {
  id: number;
  parentId: number | null;
  authorName: string;
  body: string;
  createdAt: string;
  replies: PublicBlogComment[];
}

export interface BlogCommentCreated {
  id: number;
  status: 'Pending' | 'Approved' | 'Rejected';
}
