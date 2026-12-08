import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CustomerAddress, CustomerCity, CustomerProvince, EditAddressRequest, SaveAddressRequest } from './customer.models';

@Injectable({ providedIn: 'root' })
export class CustomerApiService {
  private readonly http = inject(HttpClient);

  getAddresses(): Observable<CustomerAddress[]> {
    return this.http.get<CustomerAddress[]>('/api/addresses');
  }

  getProvinces(): Observable<CustomerProvince[]> {
    return this.http.get<CustomerProvince[]>('/api/locations/provinces');
  }

  getCities(provinceId: number): Observable<CustomerCity[]> {
    return this.http.get<CustomerCity[]>(`/api/locations/provinces/${provinceId}/cities`);
  }

  createAddress(request: SaveAddressRequest): Observable<CustomerAddress> {
    return this.http.post<CustomerAddress>('/api/addresses', request);
  }

  editAddress(id: number, request: EditAddressRequest): Observable<CustomerAddress> {
    return this.http.put<CustomerAddress>(`/api/addresses/${id}`, request);
  }

  deleteAddress(id: number): Observable<void> {
    return this.http.delete<void>(`/api/addresses/${id}`);
  }
}
