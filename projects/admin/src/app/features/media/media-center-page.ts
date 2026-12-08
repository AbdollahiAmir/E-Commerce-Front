import { Component } from '@angular/core';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';

@Component({
  selector: 'app-media-center-page',
  imports: [MediaCenterComponent],
  template: '<app-media-center [pageMode]="true" />',
})
export class MediaCenterPage {}
