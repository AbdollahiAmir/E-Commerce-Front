export interface Province {
  id: number;
  name: string;
  isActive: boolean;
  rowVersion: string;
}

export interface City {
  id: number;
  provinceId: number;
  provinceName: string;
  name: string;
  shippingCost: number;
  isActive: boolean;
  rowVersion: string;
}

export interface SaveProvinceRequest {
  name: string;
  isActive: boolean;
}

export interface EditProvinceRequest {
  name: string | null;
  isActive: boolean | null;
  rowVersion: string;
}

export interface SaveCityRequest {
  provinceId: number;
  name: string;
  shippingCost: number;
  isActive: boolean;
}

export interface EditCityRequest {
  name: string | null;
  shippingCost: number | null;
  isActive: boolean | null;
  rowVersion: string;
}
