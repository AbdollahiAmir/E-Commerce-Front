import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  FileManagerSettings,
  ManagedFileDetails,
  PagedFiles,
  UpdateManagedFileRequest,
} from './file.models';

@Injectable({ providedIn: 'root' })
export class FileApiService {
  private readonly http = inject(HttpClient);

  getPaged(page: number, pageSize: number, search: string, extension: string, unused: boolean | null): Observable<PagedFiles> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search.trim()) params = params.set('search', search.trim());
    if (extension.trim()) params = params.set('extension', extension.trim().replace(/^\./, ''));
    if (unused !== null) params = params.set('unused', unused);
    return this.http.get<PagedFiles>('/api/files', { params });
  }

  getSettings(): Observable<FileManagerSettings> {
    return this.http.get<FileManagerSettings>('/api/files/settings');
  }

  getById(id: string): Observable<ManagedFileDetails> {
    return this.http.get<ManagedFileDetails>(`/api/files/${encodeURIComponent(id)}`);
  }

  upload(file: File, title: string): Observable<ManagedFileDetails> {
    const body = new FormData();
    body.append('file', file, file.name);
    if (title.trim()) body.append('title', title.trim());
    return this.http.post<ManagedFileDetails>('/api/files', body);
  }

  update(id: string, request: UpdateManagedFileRequest): Observable<ManagedFileDetails> {
    return this.http.patch<ManagedFileDetails>(`/api/files/${encodeURIComponent(id)}`, request);
  }

  download(id: string): Observable<Blob> {
    return this.http.get(`/api/files/${encodeURIComponent(id)}/download`, { responseType: 'blob' });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`/api/files/${encodeURIComponent(id)}`);
  }
}
