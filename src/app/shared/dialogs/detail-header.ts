import { Component, input } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** The common heading for record previews, including an accessible dismiss action. */
@Component({
  selector: 'app-detail-header',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <header class="record-preview-header">
      <div><span class="record-preview-eyebrow">{{ section() }}</span>
        <h2 mat-dialog-title>{{ title() }}</h2></div>
      <button mat-icon-button type="button" mat-dialog-close aria-label="Close details">
        <mat-icon>close</mat-icon>
      </button>
    </header>
  `,
})
export class DetailHeader {
  title = input.required<string>();
  section = input('Record information');
}
