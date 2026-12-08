import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  EditUserRequest,
  EditUserRolesRequest,
  PagedResult,
  RoleListItem,
  UserDetails,
  UserListItem,
  UserQuery,
} from './users.models';

@Injectable({ providedIn: 'root' })
export class UsersApiService {
  private readonly http = inject(HttpClient);

  getPaged(query: UserQuery): Observable<PagedResult<UserListItem>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize);

    if (query.search?.trim()) params = params.set('search', query.search.trim());
    if (query.isActive !== undefined) params = params.set('isActive', query.isActive);
    if (query.roleId !== undefined) params = params.set('roleId', query.roleId);

    return this.http.get<PagedResult<UserListItem>>('/api/users', { params });
  }

  getById(id: number): Observable<UserDetails> {
    return this.http.get<UserDetails>(`/api/users/${id}`);
  }

  edit(id: number, request: EditUserRequest): Observable<UserDetails> {
    return this.http.patch<UserDetails>(`/api/users/${id}`, request);
  }

  setRoles(id: number, request: EditUserRolesRequest): Observable<UserDetails> {
    return this.http.patch<UserDetails>(`/api/users/${id}/roles`, request);
  }

  getRoles(): Observable<RoleListItem[]> {
    return this.http.get<RoleListItem[]>('/api/roles');
  }
}
