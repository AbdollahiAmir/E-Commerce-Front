import { bootstrapApplication } from '@angular/platform-browser';
import { storefrontConfig } from './app/app.config';
import { StorefrontApp } from './app/app';

bootstrapApplication(StorefrontApp, storefrontConfig).catch((error) => console.error(error));
