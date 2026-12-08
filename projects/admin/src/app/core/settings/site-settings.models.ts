export interface SettingItem {
  key: string;
  displayName: string;
  group: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  updatedAt: string | null;
}

export interface EditSettingRequest {
  value: number;
}

export interface ThemeColor {
  key: string;
  displayName: string;
  group: string;
  light: string;
  dark: string;
  defaultLight: string;
  defaultDark: string;
}

export interface EnamadInfo {
  linkUrl: string;
  imageUrl: string;
  html: string;
}

export interface SiteAppearance {
  logoMediaId: string | null;
  logoAlt: string | null;
  faviconMediaId: string | null;
  colors: ThemeColor[];
  enamad: EnamadInfo | null;
  enamadEnabled: boolean;
  enamadVerificationCode: string | null;
  updatedAt: string | null;
  rowVersion: string;
}

export interface EditSiteAppearanceRequest {
  logoMediaId: string | null;
  logoAlt: string | null;
  removeLogo: boolean;
  faviconMediaId: string | null;
  removeFavicon: boolean;
  enamadCode: string | null;
  removeEnamad: boolean;
  enamadEnabled: boolean;
  enamadVerificationCode: string;
  rowVersion: string;
}

export interface EditThemePaletteRequest {
  colors: Record<string, string>;
  rowVersion: string;
}

export interface MediaUploadResult {
  id: string;
  originalFileName: string;
  contentType: string;
  size: number;
  width: number;
  height: number;
  createdAt: string;
}

export interface PublicSite {
  logoMediaId: string | null;
  logoAlt: string | null;
  faviconMediaId: string | null;
  lightColors: Record<string, string>;
  darkColors: Record<string, string>;
  enamad: EnamadInfo | null;
  enamadVerificationCode: string | null;
}
