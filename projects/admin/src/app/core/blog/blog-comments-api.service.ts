import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedBlog } from './blog.models';

export type BlogCommentStatus = 'Pending' | 'Approved' | 'Rejected';

export interface BlogCommentAdmin {
  id: number;
  blogPostId: number;
  postTitle: string;
  postSlug: string;
  parentId: number | null;
  userId: number | null;
  authorName: string | null;
  body: string;
  status: BlogCommentStatus;
  createdAt: string;
  moderatedByUserId: number | null;
  moderatedByName: string | null;
  moderatedAt: string | null;
}

@Injectable({ providedIn: 'root' })
export class BlogCommentsApiService {
  private readonly http = inject(HttpClient);

  getPaged(page: number, pageSize: number, status?: BlogCommentStatus, search = '', postId?: number): Observable<PagedBlog<BlogCommentAdmin>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status) params = params.set('status', status);
    if (search.trim()) params = params.set('search', search.trim());
    if (postId !== undefined) params = params.set('postId', postId);
    return this.http.get<PagedBlog<BlogCommentAdmin>>('/api/admin/blog/comments', { params });
  }

  approve(id: number): Observable<BlogCommentAdmin> {
    return this.http.post<BlogCommentAdmin>(`/api/admin/blog/comments/${id}/approve`, {});
  }

  reject(id: number): Observable<BlogCommentAdmin> {
    return this.http.post<BlogCommentAdmin>(`/api/admin/blog/comments/${id}/reject`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/blog/comments/${id}`);
  }
}
