import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AddProductImageRequest,
  EditProductImageRequest,
  ProductImage,
  PagedResult,
  ProductCreateRequest,
  ProductDetails,
  ProductEditRequest,
  ProductListItem,
  ProductQuery,
} from './product.models';

export interface ProductFileItem { id: number; title: string; fileName: string | null; size: number | null; externalUrl: string | null; createdAt: string; }
export interface AddProductLinkRequest { title: string; url: string; }
export interface ProductFileSettings { maxUploadBytes: number; maxFilesPerProduct: number; allowedExtensions: string[]; }
export interface UpdateProductFileRequest { title?: string; url?: string; }

@Injectable({ providedIn: 'root' })
export class ProductApiService {
  private readonly http = inject(HttpClient);

  getById(id: number): Observable<ProductDetails> {
    return this.http.get<ProductDetails>(`/api/Products/${id}`);
  }

  create(request: ProductCreateRequest): Observable<ProductDetails> {
    return this.http.post<ProductDetails>('/api/Products', request);
  }

  edit(id: number, request: ProductEditRequest): Observable<ProductDetails> {
    return this.http.patch<ProductDetails>(`/api/Products/${id}`, request);
  }

  setActive(id: number, isActive: boolean, rowVersion: string): Observable<ProductDetails> {
    return this.http.post<ProductDetails>(`/api/Products/${id}/active`, { isActive, rowVersion });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/Products/${id}`);
  }

  getFileSettings(): Observable<ProductFileSettings> { return this.http.get<ProductFileSettings>('/api/products/files/settings'); }
  updateFile(productId: number, fileId: number, request: UpdateProductFileRequest): Observable<ProductFileItem> { return this.http.patch<ProductFileItem>(`/api/products/${productId}/files/${fileId}`, request); }
  downloadFile(productId: number, fileId: number): Observable<Blob> { return this.http.get(`/api/products/${productId}/files/${fileId}/download`, { responseType: 'blob' }); }

  getFiles(productId: number): Observable<ProductFileItem[]> { return this.http.get<ProductFileItem[]>(`/api/products/${productId}/files`); }
  uploadFile(productId: number, title: string, file: File): Observable<ProductFileItem> { const body = new FormData(); body.append('title', title); body.append('file', file, file.name); return this.http.post<ProductFileItem>(`/api/products/${productId}/files`, body); }
  addFileLink(productId: number, request: AddProductLinkRequest): Observable<ProductFileItem> { return this.http.post<ProductFileItem>(`/api/products/${productId}/files/link`, request); }
  deleteFile(productId: number, fileId: number): Observable<void> { return this.http.delete<void>(`/api/products/${productId}/files/${fileId}`); }

  getImages(productId: number): Observable<ProductImage[]> {
    return this.http.get<ProductImage[]>(`/api/products/${productId}/images`);
  }

  addImage(productId: number, request: AddProductImageRequest): Observable<ProductImage> {
    return this.http.post<ProductImage>(`/api/products/${productId}/images`, request);
  }

  editImage(productId: number, imageId: number, request: EditProductImageRequest): Observable<ProductImage> {
    return this.http.patch<ProductImage>(`/api/products/${productId}/images/${imageId}`, request);
  }

  deleteImage(productId: number, imageId: number): Observable<void> {
    return this.http.delete<void>(`/api/products/${productId}/images/${imageId}`);
  }

  getPaged(query: ProductQuery): Observable<PagedResult<ProductListItem>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize);

    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }

    if (query.brandId !== undefined) {
      params = params.set('brandId', query.brandId);
    }

    if (query.categoryId !== undefined) {
      params = params.set('categoryId', query.categoryId);
    }

    if (query.isActive !== undefined) {
      params = params.set('isActive', query.isActive);
    }

    return this.http.get<PagedResult<ProductListItem>>('/api/Products', { params });
  }
}
