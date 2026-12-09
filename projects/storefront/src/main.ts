import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { StorefrontApp } from './app/app';

bootstrapApplication(StorefrontApp, appConfig).catch((error) => console.error(error));
