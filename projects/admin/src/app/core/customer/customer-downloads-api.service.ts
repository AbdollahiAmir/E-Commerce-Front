import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface PurchasedFile {
  fileId: number;
  title: string;
  size: number | null;
  remainingDownloads: number | null;
}
export interface PurchasedDownload {
  orderId: number;
  orderItemId: number;
  productId: number;
  productName: string;
  expiresAt: string | null;
  isExpired: boolean;
  files: PurchasedFile[];
}
export interface DownloadLink {
  url: string;
  isExternal: boolean;
}

@Injectable({ providedIn: 'root' })
export class CustomerDownloadsApiService {
  private readonly http = inject(HttpClient);

  getMine(): Observable<PurchasedDownload[]> {
    return this.http.get<PurchasedDownload[]>('/api/downloads');
  }

  createLink(orderItemId: number, fileId: number): Observable<DownloadLink> {
    return this.http.post<DownloadLink>(`/api/downloads/${orderItemId}/files/${fileId}`, {});
  }
}
