import { Component, inject } from '@angular/core';
import { ThemeService } from './theme.service';

@Component({
  selector: 'app-theme-toggle',
  template: `
    <button type="button" (click)="theme.toggle()"
      class="inline-flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-lg text-slate-600 transition hover:bg-slate-50"
      [attr.aria-label]="theme.isDark() ? 'فعال‌سازی حالت روشن' : 'فعال‌سازی حالت تاریک'"
      [attr.title]="theme.isDark() ? 'حالت روشن' : 'حالت تاریک'">
      {{ theme.isDark() ? '☀' : '☾' }}
    </button>
  `,
})
export class ThemeToggleComponent {
  protected readonly theme = inject(ThemeService);
}
