import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AttributeDetails,
  CreateAttributeRequest,
  EditAttributeRequest,
  PagedAttributes,
  SetAttributeActiveRequest,
} from './attribute.models';

@Injectable({ providedIn: 'root' })
export class AttributeApiService {
  private readonly http = inject(HttpClient);

  getPaged(page: number, pageSize: number, search: string): Observable<PagedAttributes> {
    let params = new HttpParams()
      .set('page', page)
      .set('pageSize', pageSize);

    if (search.trim()) {
      params = params.set('search', search.trim());
    }

    return this.http.get<PagedAttributes>('/api/Attributes', { params });
  }

  getById(id: number): Observable<AttributeDetails> {
    return this.http.get<AttributeDetails>(`/api/Attributes/${id}`);
  }

  create(request: CreateAttributeRequest): Observable<AttributeDetails> {
    return this.http.post<AttributeDetails>('/api/Attributes', request);
  }

  edit(id: number, request: EditAttributeRequest): Observable<AttributeDetails> {
    return this.http.patch<AttributeDetails>(`/api/Attributes/${id}`, request);
  }

  setActive(id: number, request: SetAttributeActiveRequest): Observable<AttributeDetails> {
    return this.http.post<AttributeDetails>(`/api/Attributes/${id}/active`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/Attributes/${id}`);
  }
}
