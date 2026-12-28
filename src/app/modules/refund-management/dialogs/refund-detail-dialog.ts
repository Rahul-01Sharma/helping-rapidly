import { RecordOverview, PreviewField } from '../../../shared/dialogs/record-overview';
import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { RefundApiService } from '../../../services/api-services';

@Component({
  host: { class: 'detail-view' },
  selector: 'app-refund-detail-dialog',
  standalone: true,
  imports: [RecordOverview, DetailHeader, CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="p-4">
      <app-detail-header title="Refund details" section="refund management" />
      <mat-dialog-content class="!px-0 !py-4 min-w-[400px] max-w-[550px]">

        @if (isLoading()) {
          <div class="flex items-center justify-center py-10">
            <mat-icon class="animate-spin text-primary-500 text-3xl">refresh</mat-icon>
            <span class="ml-2 text-gray-500">Loading refund details...</span>
          </div>
        } @else if (error()) {
          <div class="flex flex-col items-center justify-center py-10 text-red-500">
            <mat-icon class="text-4xl mb-2">error_outline</mat-icon>
            <span>{{ error() }}</span>
          </div>
        } @else if (refund()) {
          <app-record-overview [heading]="refund()!.bookingNumber || 'Refund overview'" section="Refund overview" icon="currency_exchange" [status]="refund()!.status || ''" [description]="refund()!.refundReason || ''" [values]="refund()!" [fields]="previewFields" /><div class="grid grid-cols-2 gap-4">@if (refund()!.gatewayRefundId) {
              <div>
                <span class="text-xs text-gray-400 font-semibold uppercase block">Gateway Refund ID</span>
                <span class="text-sm font-mono text-gray-700">{{ refund()!.gatewayRefundId }}</span>
              </div>
            }

            @if (refund()!.processedAt) {
              <div>
                <span class="text-xs text-gray-400 font-semibold uppercase block">Processed At</span>
                <span class="text-sm font-medium text-gray-800">{{ refund()!.processedAt | date:'medium' }}</span>
              </div>
            }

            @if (refund()!.gatewayResponse) {
              <div class="col-span-2">
                <span class="text-xs text-gray-400 font-semibold uppercase block">Gateway Response</span>
                <span class="text-sm text-gray-700 bg-gray-50 p-2 rounded block border border-gray-100 mt-1">{{ refund()!.gatewayResponse }}</span>
              </div>
            }

            @if (refund()!.adminNotes) {
              <div class="col-span-2">
                <span class="text-xs text-gray-400 font-semibold uppercase block">Admin Notes</span>
                <span class="text-sm text-gray-700 bg-amber-50 p-2 rounded block border border-amber-200 mt-1 whitespace-pre-line">{{ refund()!.adminNotes }}</span>
              </div>
            }

            <!-- Booking Info Section -->
            <div class="col-span-2 mt-2 border-t border-gray-100 pt-4">
              <h4 class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Booking Info</h4>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <span class="text-xs text-gray-400 block">Service</span>
                  <span class="text-sm font-medium text-gray-800">{{ refund()!.serviceName || 'N/A' }}</span>
                </div>
                <div>
                  <span class="text-xs text-gray-400 block">Booking Status</span>
                  <span class="text-sm font-medium text-gray-800">{{ refund()!.bookingStatus || 'N/A' }}</span>
                </div>
                @if (refund()!.customerPhone) {
                  <div>
                    <span class="text-xs text-gray-400 block">Customer Phone</span>
                    <span class="text-sm font-medium text-gray-800">{{ refund()!.customerPhone }}</span>
                  </div>
                }
                @if (refund()!.scheduledAt) {
                  <div>
                    <span class="text-xs text-gray-400 block">Scheduled At</span>
                    <span class="text-sm font-medium text-gray-800">{{ refund()!.scheduledAt | date:'medium' }}</span>
                  </div>
                }
              </div>
            </div>
          </div>
        }

      </mat-dialog-content>
      <mat-dialog-actions align="end" class="!px-0 !pb-0 pt-2 border-t border-gray-100">
<span class="record-preview-note">Read-only preview</span>
        <button mat-button mat-dialog-close>Close</button>
      </mat-dialog-actions>
    </div>
  `
})
export class RefundDetailDialog implements OnInit {
  readonly previewFields: PreviewField[] = [{"key":"refundAmount","label":"Refund amount","type":"currency"},{"key":"originalPaymentAmount","label":"Original payment","type":"currency"},{"key":"customerName","label":"Customer"},{"key":"refundType","label":"Refund type"},{"key":"initiatedByName","label":"Initiated by"},{"key":"createdOn","label":"Date","type":"date"}];
  private refundService = inject(RefundApiService);
  private dialogRef = inject(MatDialogRef<RefundDetailDialog>);
  data = inject(MAT_DIALOG_DATA);

  isLoading = signal(true);
  error = signal<string | null>(null);
  refund = signal<any | null>(null);

  async ngOnInit(): Promise<void> {
    try {
      this.isLoading.set(true);
      const result = await this.refundService.getRefundById(this.data.refundId);
      this.refund.set(result);
      this.error.set(null);
    } catch (err: any) {
      this.error.set(err?.message || 'Failed to load refund details');
    } finally {
      this.isLoading.set(false);
    }
  }

  getStatusClass(status: string): string {
    switch ((status || '').toLowerCase()) {
      case 'processed': return 'bg-green-100 text-green-800';
      case 'initiated': return 'bg-blue-100 text-blue-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-gray-100 text-gray-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  }
}
