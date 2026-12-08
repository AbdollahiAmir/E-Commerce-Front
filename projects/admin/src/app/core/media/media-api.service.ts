import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { MediaUploadResult, PagedMedia } from './media.models';

@Injectable({ providedIn: 'root' })
export class MediaApiService {
  private readonly http = inject(HttpClient);

  getPaged(page: number, pageSize: number, search: string): Observable<PagedMedia> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search.trim()) params = params.set('search', search.trim());
    return this.http.get<PagedMedia>('/api/Media', { params });
  }

  getById(id: string): Observable<MediaUploadResult> {
    return this.http.get<MediaUploadResult>(`/api/Media/${encodeURIComponent(id)}`);
  }

  upload(file: File): Observable<MediaUploadResult> {
    const body = new FormData();
    body.append('image', file);
    return this.http.post<MediaUploadResult>('/api/Media', body);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`/api/Media/${encodeURIComponent(id)}`);
  }

  fileUrl(id: string, thumbnail = false): string {
    const suffix = thumbnail ? '?thumbnail=true' : '';
    return `/api/Media/${encodeURIComponent(id)}/file${suffix}`;
  }
}
