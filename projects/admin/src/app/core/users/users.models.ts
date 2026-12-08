export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface UserRole {
  id: number;
  name: string;
  displayName: string;
  level: number;
}

export interface UserListItem {
  id: number;
  fullName: string;
  phoneNumber: string;
  isActive: boolean;
  level: number;
  canManage: boolean;
  roles: UserRole[];
  createdAt: string;
}

export interface UserDetails extends UserListItem {
  phoneNumberConfirmed: boolean;
  updatedAt: string | null;
  rowVersion: string;
}

export interface UserQuery {
  page: number;
  pageSize: number;
  search?: string;
  isActive?: boolean;
  roleId?: number;
}

export interface EditUserRequest {
  fullName?: string;
  isActive?: boolean;
  rowVersion: string;
}

export interface EditUserRolesRequest {
  roleIds: number[];
  rowVersion: string;
}

export interface RoleListItem {
  id: number;
  name: string;
  displayName: string;
  description: string | null;
  level: number;
  isSystem: boolean;
  userCount: number;
  permissionCount: number;
  canManage: boolean;
}
