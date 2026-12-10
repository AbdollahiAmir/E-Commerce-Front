import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SecurityPaged, AuditAction, AuditLog, LoginAttempt, ActiveSession, RevokeSessionsResult } from './security.models';

@Injectable({ providedIn: 'root' })
export class SecurityApiService {
  private readonly http = inject(HttpClient);

  getAuditActions(): Observable<AuditAction[]> {
    return this.http.get<AuditAction[]>('/api/admin/security/audit/actions');
  }

  getAuditLogs(query: { page: number; pageSize: number; targetType?: string; targetId?: number; search?: string; action?: string }): Observable<SecurityPaged<AuditLog>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.targetType) params = params.set('targetType', query.targetType);
    if (query.targetId !== undefined) params = params.set('targetId', query.targetId);
    if (query.search?.trim()) params = params.set('search', query.search.trim());
    if (query.action) params = params.set('action', query.action);
    return this.http.get<SecurityPaged<AuditLog>>('/api/admin/security/audit', { params });
  }

  getLoginAttempts(query: { page: number; pageSize: number; userId?: number; phone?: string; outcome?: string }): Observable<SecurityPaged<LoginAttempt>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.userId !== undefined) params = params.set('userId', query.userId);
    if (query.phone?.trim()) params = params.set('phone', query.phone.trim());
    if (query.outcome) params = params.set('outcome', query.outcome);
    return this.http.get<SecurityPaged<LoginAttempt>>('/api/admin/security/login-attempts', { params });
  }

  getSessions(query: { page: number; pageSize: number; userId?: number; search?: string }): Observable<SecurityPaged<ActiveSession>> {
    let params = new HttpParams().set('page', query.page).set('pageSize', query.pageSize);
    if (query.userId !== undefined) params = params.set('userId', query.userId);
    if (query.search?.trim()) params = params.set('search', query.search.trim());
    return this.http.get<SecurityPaged<ActiveSession>>('/api/admin/security/sessions', { params });
  }

  revokeSession(sessionId: string): Observable<void> {
    return this.http.delete<void>(`/api/admin/security/sessions/${encodeURIComponent(sessionId)}`);
  }

  revokeUserSessions(userId: number): Observable<RevokeSessionsResult> {
    return this.http.delete<RevokeSessionsResult>(`/api/admin/security/users/${userId}/sessions`);
  }
}
