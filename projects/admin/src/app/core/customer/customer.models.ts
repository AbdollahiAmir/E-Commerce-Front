export interface CustomerAddress {
  id: number;
  provinceId: number;
  provinceName: string;
  cityId: number;
  cityName: string;
  shippingCost: number;
  isDeliverable: boolean;
  receiverName: string;
  receiverPhone: string;
  postalCode: string;
  line: string;
  rowVersion: string;
}

export interface CustomerProvince {
  id: number;
  name: string;
  isActive: boolean;
}

export interface CustomerCity {
  id: number;
  provinceId: number;
  provinceName: string;
  name: string;
  shippingCost: number;
  isActive: boolean;
}

export interface SaveAddressRequest {
  cityId: number;
  receiverName: string;
  receiverPhone: string;
  postalCode: string;
  line: string;
}

export interface EditAddressRequest extends SaveAddressRequest {
  rowVersion: string;
}
