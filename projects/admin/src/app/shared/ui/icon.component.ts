import { Component, input, numberAttribute } from '@angular/core';

@Component({
  selector: 'app-icon',
  standalone: true,
  styles: [':host { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; line-height: 0; }'],
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="strokeWidth()"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      @switch (name()) {
        @case ('dashboard') { <rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/> }
        @case ('chart') { <path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/> }
        @case ('boxes') { <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.8 7.5 4.3 7.5-4.3M12 12v9"/> }
        @case ('image') { <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/> }
        @case ('shopping-bag') { <path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/> }
        @case ('tag') { <path d="M20.5 13 13 20.5 3.5 11V3.5H11l9.5 9.5Z"/><circle cx="7.5" cy="7.5" r="1"/> }
        @case ('return') { <path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-2"/> }
        @case ('newspaper') { <path d="M4 4h14v16H5a2 2 0 0 1-2-2V6a2 2 0 0 1 1-2Z"/><path d="M18 8h3v10a2 2 0 0 1-2 2M7 8h8M7 12h8M7 16h5"/> }
        @case ('message') { <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-2 2v-7.5A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8 11h8M8 14h5"/> }
        @case ('search') { <circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/> }
        @case ('truck') { <path d="M3 6h11v12H3zM14 10h4l3 3v5h-7z"/><circle cx="7.5" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/> }
        @case ('users') { <circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5a3.5 3.5 0 0 1 0 6.8M18 14a5.5 5.5 0 0 1 3.5 5"/> }
        @case ('settings') { <circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.6-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.6 1.4 2.4-1.4 1.1a7 7 0 0 1-.1 1.9Z"/> }
        @case ('menu') { <path d="M4 7h16M4 12h16M4 17h16"/> }
        @case ('user') { <circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/> }
        @case ('cart') { <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.4L21 9H6"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/> }
        @case ('close') { <path d="m6 6 12 12M18 6 6 18"/> }
        @case ('download') { <path d="M12 3v12m-5-5 5 5 5-5"/><path d="M4 17v4h16v-4"/> }
        @case ('pin') { <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/> }
        @case ('file') { <path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/> }
        @case ('arrow-up') { <path d="M12 19V5m-7 7 7-7 7 7"/> }
        @case ('arrow-left') { <path d="M19 12H5m7 7-7-7 7-7"/> }
        @case ('arrow-up-right') { <path d="M7 17 17 7M8 7h9v9"/> }
        @case ('check') { <path d="m5 12 4 4L19 6"/> }
        @case ('package') { <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.8 7.5 4.3 7.5-4.3M12 12v9M8 5.2l8 4.6"/> }
        @case ('calendar') { <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/> }
        @case ('chevron-down') { <path d="m6 9 6 6 6-6"/> }
        @case ('chevron-left') { <path d="m15 18-6-6 6-6"/> }
        @case ('chevron-right') { <path d="m9 18 6-6-6-6"/> }
        @case ('sliders-horizontal') { <path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="var(--color-card-background)"/><circle cx="15" cy="12" r="2" fill="var(--color-card-background)"/><circle cx="8" cy="18" r="2" fill="var(--color-card-background)"/> }
        @case ('search-x') { <circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5M8.5 8.5l4.6 4.6m0-4.6-4.6 4.6"/> }
        @default { <circle cx="12" cy="12" r="8"/> }
      }
    </svg>
  `,
})
export class IconComponent {
  readonly name = input.required<string>();
  readonly size = input(20, { transform: numberAttribute });
  readonly strokeWidth = input(1.8, { transform: numberAttribute });
}
