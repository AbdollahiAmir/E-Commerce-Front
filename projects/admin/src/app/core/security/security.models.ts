import { PagedResult } from '../users/users.models';

export interface AuditAction {
  key: string;
  displayName: string;
}
export interface AuditChange {
  field: string;
  old: string | null;
  new: string | null;
}
export interface AuditLog {
  id: number;
  occurredAt: string;
  actorUserId: number | null;
  actorName: string | null;
  targetType: 'user' | 'role';
  targetId: number | null;
  targetName: string | null;
  action: string;
  actionDisplay: string;
  summary: string;
  changes: AuditChange[];
  ipAddress: string | null;
}
export interface LoginAttempt {
  id: number;
  occurredAt: string;
  userId: number | null;
  userName: string | null;
  phoneNumber: string;
  outcome: string;
  outcomeDisplay: string;
  isSuccess: boolean;
  ipAddress: string | null;
  userAgent: string | null;
  device: string;
}
export interface ActiveSession {
  sessionId: string;
  userId: number;
  userName: string;
  phoneNumber: string | null;
  startedAt: string;
  lastActiveAt: string;
  expiresAt: string;
  ipAddress: string | null;
  userAgent: string | null;
  device: string;
  isCurrent: boolean;
}
export interface RevokeSessionsResult {
  revokedSessions: number;
}
export type SecurityPaged<T> = PagedResult<T>;
