import { RoleListItem } from './users.models';

export interface PermissionItem {
  key: string;
  displayName: string;
  group: string;
  adminOnly: boolean;
  canGrant: boolean;
}

export interface RoleDetails extends RoleListItem {
  rowVersion: string;
  createdAt: string;
  permissions: string[];
}

export interface CreateRoleRequest {
  name: string;
  displayName: string;
  description: string | null;
  permissions: string[];
}

export interface EditRoleRequest {
  displayName: string;
  description: string | null;
  permissions: string[];
  rowVersion: string;
}
