import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  City,
  EditCityRequest,
  EditProvinceRequest,
  Province,
  SaveCityRequest,
  SaveProvinceRequest,
} from './shipping.models';

@Injectable({ providedIn: 'root' })
export class ShippingApiService {
  private readonly http = inject(HttpClient);

  getProvinces(): Observable<Province[]> {
    return this.http.get<Province[]>('/api/provinces');
  }

  getCities(provinceId: number): Observable<City[]> {
    return this.http.get<City[]>(`/api/provinces/${provinceId}/cities`);
  }

  createProvince(request: SaveProvinceRequest): Observable<Province> {
    return this.http.post<Province>('/api/provinces', request);
  }

  editProvince(id: number, request: EditProvinceRequest): Observable<Province> {
    return this.http.patch<Province>(`/api/provinces/${id}`, request);
  }

  deleteProvince(id: number): Observable<void> {
    return this.http.delete<void>(`/api/provinces/${id}`);
  }

  createCity(request: SaveCityRequest): Observable<City> {
    return this.http.post<City>('/api/cities', request);
  }

  editCity(id: number, request: EditCityRequest): Observable<City> {
    return this.http.patch<City>(`/api/cities/${id}`, request);
  }

  deleteCity(id: number): Observable<void> {
    return this.http.delete<void>(`/api/cities/${id}`);
  }
}
