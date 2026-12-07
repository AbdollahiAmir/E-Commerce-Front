export interface LoginRequest {
  phoneNumber: string;
  password: string;
}

export interface AuthResponse {
  tokenType: string;
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

export interface CurrentUser {
  id: number;
  fullName: string;
  phoneNumber: string;
  roles: string[];
  createdAt: string;
}
