import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface DashboardShortcut {
  key: string;
  title: string;
  group: string;
  kind: 'menu' | 'report';
}

export interface DashboardShortcutSelection {
  maxShortcuts: number;
  items: DashboardShortcut[];
}

@Injectable({ providedIn: 'root' })
export class DashboardShortcutsApiService {
  private readonly http = inject(HttpClient);

  getCatalog(): Observable<DashboardShortcut[]> {
    return this.http.get<DashboardShortcut[]>('/api/me/shortcuts/catalog');
  }

  getSelection(): Observable<DashboardShortcutSelection> {
    return this.http.get<DashboardShortcutSelection>('/api/me/shortcuts');
  }

  save(keys: string[]): Observable<DashboardShortcutSelection> {
    return this.http.put<DashboardShortcutSelection>('/api/me/shortcuts', { keys });
  }
}
