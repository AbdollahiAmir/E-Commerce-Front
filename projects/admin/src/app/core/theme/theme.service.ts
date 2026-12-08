import { Injectable, signal } from '@angular/core';

type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'storefront.theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly isDark = signal(false);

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
    }
  }
}
