import { CanDeactivateFn } from '@angular/router';

export interface PageBuilderCanDeactivate {
  canDeactivate(): boolean;
}

export const pageBuilderUnsavedGuard: CanDeactivateFn<PageBuilderCanDeactivate> =
  component => component.canDeactivate();
