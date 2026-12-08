import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  BlogCategory,
  BlogPostDetails,
  BlogPostListItem,
  BlogPostStatus,
  BlogTag,
  BlogCommentCreated,
  PublicBlogCategory,
  PublicBlogComment,
  PublicBlogPost,
  PublicBlogPostList,
  PublicBlogTag,
  EditBlogPostRequest,
  EditBlogCategoryRequest,
  SaveBlogCategoryRequest,
  PagedBlog,
  PublishBlogPostRequest,
  SaveBlogPostRequest,
} from './blog.models';

@Injectable({ providedIn: 'root' })
export class BlogApiService {
  private readonly http = inject(HttpClient);

  getPaged(page: number, pageSize: number, options: { search?: string; status?: BlogPostStatus; categoryId?: number; mine?: boolean; trash?: boolean }): Observable<PagedBlog<BlogPostListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (options.search?.trim()) params = params.set('search', options.search.trim());
    if (options.status) params = params.set('status', options.status);
    if (options.categoryId !== undefined) params = params.set('categoryId', options.categoryId);
    if (options.mine) params = params.set('mine', true);
    if (options.trash) params = params.set('trash', true);
    return this.http.get<PagedBlog<BlogPostListItem>>('/api/admin/blog', { params });
  }

  getById(id: number): Observable<BlogPostDetails> {
    return this.http.get<BlogPostDetails>(`/api/admin/blog/${id}`);
  }

  create(request: SaveBlogPostRequest): Observable<BlogPostDetails> {
    return this.http.post<BlogPostDetails>('/api/admin/blog', request);
  }

  edit(id: number, request: EditBlogPostRequest): Observable<BlogPostDetails> {
    return this.http.put<BlogPostDetails>(`/api/admin/blog/${id}`, request);
  }

  publish(id: number, request: PublishBlogPostRequest): Observable<BlogPostDetails> {
    return this.http.post<BlogPostDetails>(`/api/admin/blog/${id}/publish`, request);
  }

  unpublish(id: number): Observable<BlogPostDetails> {
    return this.http.post<BlogPostDetails>(`/api/admin/blog/${id}/unpublish`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/blog/${id}`);
  }

  restore(id: number): Observable<BlogPostDetails> {
    return this.http.post<BlogPostDetails>(`/api/admin/blog/${id}/restore`, {});
  }

  permanentDelete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/blog/${id}/permanent`);
  }

  getCategories(): Observable<BlogCategory[]> {
    return this.http.get<BlogCategory[]>('/api/admin/blog/categories');
  }

  getTags(page = 1, pageSize = 50, search = ''): Observable<PagedBlog<BlogTag>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize).set('search', search.trim());
    return this.http.get<PagedBlog<BlogTag>>('/api/admin/blog/tags', { params });
  }

  createCategory(request: SaveBlogCategoryRequest): Observable<BlogCategory> {
    return this.http.post<BlogCategory>('/api/admin/blog/categories', request);
  }

  editCategory(id: number, request: EditBlogCategoryRequest): Observable<BlogCategory> {
    return this.http.put<BlogCategory>(`/api/admin/blog/categories/${id}`, request);
  }

  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/blog/categories/${id}`);
  }

  deleteTag(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/blog/tags/${id}`);
  }

  getPublished(page: number, pageSize: number, options: { search?: string; category?: string; tag?: string; sort?: string }): Observable<PagedBlog<PublicBlogPostList>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (options.search?.trim()) params = params.set('search', options.search.trim());
    if (options.category) params = params.set('category', options.category);
    if (options.tag) params = params.set('tag', options.tag);
    if (options.sort) params = params.set('sort', options.sort);
    return this.http.get<PagedBlog<PublicBlogPostList>>('/api/blog', { params });
  }

  getPublicCategories(): Observable<PublicBlogCategory[]> {
    return this.http.get<PublicBlogCategory[]>('/api/blog/categories');
  }

  getPublicTags(limit = 30): Observable<PublicBlogTag[]> {
    const params = new HttpParams().set('limit', limit);
    return this.http.get<PublicBlogTag[]>('/api/blog/tags', { params });
  }

  getPublishedBySlug(slug: string): Observable<PublicBlogPost> {
    return this.http.get<PublicBlogPost>(`/api/blog/${encodeURIComponent(slug)}`);
  }

  registerView(slug: string): Observable<void> {
    return this.http.post<void>(`/api/blog/${encodeURIComponent(slug)}/view`, {});
  }

  getPublicComments(slug: string, page = 1, pageSize = 20): Observable<PagedBlog<PublicBlogComment>> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<PagedBlog<PublicBlogComment>>(`/api/blog/${encodeURIComponent(slug)}/comments`, { params });
  }

  createPublicComment(slug: string, body: string, parentId: number | null = null): Observable<BlogCommentCreated> {
    return this.http.post<BlogCommentCreated>(`/api/blog/${encodeURIComponent(slug)}/comments`, { body, parentId });
  }
}
