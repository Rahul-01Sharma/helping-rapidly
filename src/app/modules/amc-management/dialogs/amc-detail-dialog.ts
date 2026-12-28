import { RecordOverview, PreviewField } from '../../../shared/dialogs/record-overview';
import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';

@Component({
  host: { class: 'detail-view' },
  selector: 'app-amc-detail-dialog',
  standalone: true,
  imports: [RecordOverview, DetailHeader, CommonModule, MatDialogModule, MatButtonModule],
  template: `
    <div class="p-4">
      <app-detail-header title="Amc details" section="amc management" />
      <mat-dialog-content class="!px-0 !py-4 min-w-[360px] max-w-[500px]">
        <app-record-overview [heading]="data.item.customerName || 'Agreement overview'" section="Agreement overview" icon="verified" [status]="data.item.status || ''" [description]="data.item.description || ''" [values]="data.item" [fields]="previewFields" />
      </mat-dialog-content>
      <mat-dialog-actions align="end" class="!px-0 !pb-0 pt-2 border-t border-gray-100">
<span class="record-preview-note">Read-only preview</span>
        <button mat-button mat-dialog-close>Close</button>
      </mat-dialog-actions>
    </div>
  `
})
export class AmcDetailDialog {
  readonly previewFields: PreviewField[] = [{"key":"amount","label":"Agreement value","type":"currency"},{"key":"type","label":"Type"},{"key":"planName","label":"Plan"},{"key":"paymentStatus","label":"Payment status"},{"key":"startDate","label":"Start date","type":"date"},{"key":"endDate","label":"End date","type":"date"}];
  data = inject(MAT_DIALOG_DATA);

  getStatusClass(status: string): string {
    const s = (status || '').toLowerCase();
    if (s === 'active') return 'bg-red-100 text-red-800';
    if (s === 'renewal due') return 'bg-red-100 text-red-800';
    return 'bg-red-100 text-red-800';
  }
}


