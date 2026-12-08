import { Component, inject } from '@angular/core';
import { SiteSettingsApiService } from './core/settings/site-settings-api.service';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly siteSettings = inject(SiteSettingsApiService);

  constructor() {
    this.siteSettings.getPublicSite().subscribe({ error: () => undefined });
  }
}
