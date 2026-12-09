import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteSettingsApiService } from '../../../admin/src/app/core/settings/site-settings-api.service';

@Component({
  selector: 'app-storefront-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class StorefrontApp {
  private readonly siteSettings = inject(SiteSettingsApiService);

  constructor() {
    this.siteSettings.getPublicSite().subscribe({ error: () => undefined });
  }
}
