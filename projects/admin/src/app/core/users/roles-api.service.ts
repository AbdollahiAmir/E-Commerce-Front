import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { RoleListItem } from './users.models';
import {
  CreateRoleRequest,
  EditRoleRequest,
  PermissionItem,
  RoleDetails,
} from './roles.models';

@Injectable({ providedIn: 'root' })
export class RolesApiService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<RoleListItem[]> {
    return this.http.get<RoleListItem[]>('/api/roles');
  }

  getById(id: number): Observable<RoleDetails> {
    return this.http.get<RoleDetails>(`/api/roles/${id}`);
  }

  getPermissions(): Observable<PermissionItem[]> {
    return this.http.get<PermissionItem[]>('/api/permissions');
  }

  create(request: CreateRoleRequest): Observable<RoleDetails> {
    return this.http.post<RoleDetails>('/api/roles', request);
  }

  edit(id: number, request: EditRoleRequest): Observable<RoleDetails> {
    return this.http.patch<RoleDetails>(`/api/roles/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/roles/${id}`);
  }
}
