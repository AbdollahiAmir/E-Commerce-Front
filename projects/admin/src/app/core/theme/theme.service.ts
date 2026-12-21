import { Injectable, signal } from '@angular/core';

type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'storefront.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly isDark = signal(false);

  private lightPalette: Record<string, string> | null = null;
  private darkPalette: Record<string, string> | null = null;
  private appliedColorKeys = new Set<string>();

  setPalettes(light: Record<string, string>, dark: Record<string, string>): void {
    this.lightPalette = light;
    this.darkPalette = dark;
    this.apply(this.isDark() ? 'dark' : 'light');
  }

  private readonly mediaQuery = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

  constructor() {
    const savedTheme = this.readSavedTheme();
    this.apply(savedTheme ?? (this.mediaQuery?.matches ? 'dark' : 'light'));

    this.mediaQuery?.addEventListener('change', (event) => {
      if (!this.readSavedTheme()) {
        this.apply(event.matches ? 'dark' : 'light');
      }
    });
  }

  toggle(): void {
    const nextTheme: ThemeMode = this.isDark() ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Theme still applies for the current session when storage is unavailable.
    }
    this.apply(nextTheme);
  }

  private readSavedTheme(): ThemeMode | null {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'light' || saved === 'dark' ? saved : null;
    } catch {
      return null;
    }
  }

  private apply(theme: ThemeMode): void {
    this.isDark.set(theme === 'dark');
    if (typeof document !== 'undefined') {
      document.documentElement.dataset['theme'] = theme;
      document.documentElement.style.colorScheme = theme;
      const palette = theme === 'dark' ? this.darkPalette : this.lightPalette;
      const browserThemeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
      const themeColor = palette?.['header-background'] ?? palette?.['background'];
      if (browserThemeColor && themeColor) browserThemeColor.content = themeColor;
      const keys = new Set([...this.appliedColorKeys, ...Object.keys(palette ?? {})]);
      for (const key of keys) {
        const value = palette?.[key];
        if (value) document.documentElement.style.setProperty(`--color-${key}`, value);
        else document.documentElement.style.removeProperty(`--color-${key}`);
      }
      if (palette) {
        document.documentElement.style.setProperty('--color-danger', palette['error'] ?? palette['primary'] ?? 'var(--color-error, var(--color-primary))');
        document.documentElement.style.setProperty('--color-surface-hover', palette['surface-alt'] ?? palette['surface'] ?? 'var(--color-surface)');
        document.documentElement.style.setProperty('--color-selected-background', palette['surface-alt'] ?? palette['surface'] ?? 'var(--color-surface)');
      }
      this.appliedColorKeys = new Set(Object.keys(palette ?? {}));
    }
  }
}
