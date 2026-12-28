import { Component, input, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ServiceItem } from '../../../../models/service.model';
import { ServiceContentService } from '../../../../services/service-content.service';
import { APP_CONFIG } from '../../../../core/config/app.config';
import { CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-service-preview-tab',
  standalone: true,
  imports: [MatCardModule, MatButtonModule, MatIconModule, CurrencyPipe],
  template: `
    <div class="preview-container">
      <mat-card class="example-card" appearance="outlined">
        <mat-card-header>
          @if (serviceItem()?.imageUrl) {
            <div
              mat-card-avatar
              class="example-header-image"
              [style.background-image]="'url(' + resolveImageUrl(serviceItem()?.imageUrl) + ')'"
            ></div>
          } @else {
            <div mat-card-avatar class="example-header-image fallback-avatar">
              <mat-icon>home_repair_service</mat-icon>
            </div>
          }
          <mat-card-title>{{ serviceItem()?.name || 'Service Name' }}</mat-card-title>
          <mat-card-subtitle>{{
            serviceItem()?.isInstantBookable ? 'Instant Booking Available' : 'Requires Scheduling'
          }}</mat-card-subtitle>
        </mat-card-header>

        @if (mainImageUrl() || serviceItem()?.imageUrl) {
          <img
            mat-card-image
            [src]="resolveImageUrl(mainImageUrl() || serviceItem()?.imageUrl)"
            [alt]="serviceItem()?.name"
            class="preview-img"
          />
        } @else {
          <div mat-card-image class="fallback-main-image">
            <mat-icon class="large-icon">image</mat-icon>
            <p>No primary image available</p>
          </div>
        }

        <mat-card-content>
          <div class="price-duration">
            <span class="price">{{ serviceItem()?.basePrice | currency: 'INR' }}</span>
            <span class="duration">• {{ serviceItem()?.durationMinutes }} mins</span>
          </div>
          <p class="description">
            {{ serviceItem()?.description || 'No description provided for this service.' }}
          </p>
        </mat-card-content>
        <!-- <mat-card-actions>
          <button mat-button color="primary">BOOK NOW</button>
          <button mat-button>VIEW DETAILS</button>
        </mat-card-actions> -->
      </mat-card>
    </div>
  `,
  styles: [
    `
      .preview-container {
        display: flex;
        justify-content: center;
        padding: 24px 0;
      }
      .example-card {
        max-width: 400px;
        width: 100%;
        border-radius: 12px;
        overflow: hidden;
        box-shadow:
          0 4px 6px -1px rgb(0 0 0 / 0.1),
          0 2px 4px -2px rgb(0 0 0 / 0.1);
      }
      .preview-img {
        height: 200px;
        object-fit: cover;
        width: 100%;
      }
      .example-header-image {
        background-size: cover;
        background-position: center;
        border-radius: 8px;
      }
      .fallback-avatar {
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: #f3f4f6;
        color: #9ca3af;
      }
      .fallback-main-image {
        height: 200px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        background-color: #f9fafb;
        color: #9ca3af;
        margin-bottom: 16px;
      }
      .large-icon {
        font-size: 48px;
        height: 48px;
        width: 48px;
        margin-bottom: 8px;
      }
      .price-duration {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;
        margin-top: 16px;
      }
      .price {
        font-size: 1.25rem;
        font-weight: 600;
        color: var(--primary-600, #4f46e5);
      }
      .duration {
        color: #6b7280;
        font-size: 0.9rem;
      }
      .description {
        line-height: 1.6;
        color: #374151;
      }
    `,
  ],
})
export class ServicePreviewTabComponent implements OnInit {
  serviceItem = input.required<ServiceItem | null>();
  private contentService = inject(ServiceContentService);
  private config = inject(APP_CONFIG);

  mainImageUrl = signal<string | null>(null);

  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const apiBase = this.config.apiBaseUrl;
    const baseUrl = apiBase.endsWith('/api')
      ? apiBase.slice(0, -4)
      : apiBase.endsWith('/api/')
        ? apiBase.slice(0, -5)
        : apiBase;
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  ngOnInit() {
    const item = this.serviceItem();
    if (item && item.id) {
      this.contentService.getAll(1, 1, { serviceId: item.id }).subscribe((res) => {
        if (res.succeeded && res.data && res.data.data && res.data.data.length > 0) {
          const content = res.data.data[0];
          if (content.iconUrl) {
            this.mainImageUrl.set(content.iconUrl);
          }
        }
      });
    }
  }
}
