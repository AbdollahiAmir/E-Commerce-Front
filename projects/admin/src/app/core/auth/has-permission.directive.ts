import { Directive, EmbeddedViewRef, Input, TemplateRef, ViewContainerRef, effect, inject } from '@angular/core';
import { AuthService } from './auth.service';

@Directive({
  selector: '[appHasPermission]',
  standalone: true,
})
export class HasPermissionDirective {
  private readonly auth = inject(AuthService);
  private readonly template = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private requiredPermission: string | readonly string[] = [];
  private view: EmbeddedViewRef<unknown> | null = null;

  @Input({ required: true })
  set appHasPermission(value: string | readonly string[]) {
    this.requiredPermission = value;
    this.render();
  }

  constructor() {
    effect(() => {
      this.auth.currentUser();
      this.render();
    });
  }

  private render(): void {
    const allowed = this.requiredPermission.length > 0 && this.auth.hasPermission(this.requiredPermission);
    if (allowed && !this.view) {
      this.view = this.viewContainer.createEmbeddedView(this.template);
      return;
    }

    if (!allowed && this.view) {
      this.viewContainer.clear();
      this.view = null;
    }
  }
}
