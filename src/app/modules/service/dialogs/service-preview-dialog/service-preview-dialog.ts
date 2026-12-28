import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ServiceItem } from '../../../../models/service.model';
import { APP_CONFIG } from '../../../../core/config/app.config';

@Component({
  selector: 'app-service-preview-dialog',
  standalone: true,
  imports: [
    MatDialogModule, MatButtonModule, MatIconModule
  ],
  templateUrl: './service-preview-dialog.html',
  styleUrl: './service-preview-dialog.scss',
})
export class ServicePreviewDialog {
  private data = inject<{ serviceItem: ServiceItem }>(MAT_DIALOG_DATA);
  private config = inject(APP_CONFIG);

  serviceItem: ServiceItem = this.data.serviceItem;
  imageFailed = signal(false);

  get formattedPrice(): string {
    return this.serviceItem.basePrice == null ? 'Not specified' : new Intl.NumberFormat('en-IN', {
      style: 'currency', currency: 'INR', minimumFractionDigits: 2,
    }).format(this.serviceItem.basePrice);
  }

  get imageUrl(): string {
    const url = this.serviceItem.imageUrl?.trim();
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    const base = this.config.apiBaseUrl.replace(/\/api\/?$/, '').replace(/\/$/, '');
    return `${base}/${url.replace(/^\/+/, '')}`;
  }

  booleanLabel(value: boolean | null | undefined, yes: string, no: string): string {
    return value === true ? yes : value === false ? no : 'Not specified';
  }
}
