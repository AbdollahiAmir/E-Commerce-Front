import { bootstrapApplication } from '@angular/platform-browser';
import { storefrontConfig } from './app/app.config';
import { StorefrontApp } from './app/app';
import './storefront-pages.css';

bootstrapApplication(StorefrontApp, storefrontConfig).catch((error) => console.error(error));
