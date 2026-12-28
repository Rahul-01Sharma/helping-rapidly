import { RecordOverview } from '../record-overview';
import { DetailHeader } from '../detail-header';
import { Component, inject } from '@angular/core';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';

export interface ViewDialogField {
  label: string;
  key: string;
  type?: 'text' | 'date' | 'currency' | 'badge' | 'link';
}

export interface ViewDialogData {
  title: string;
  fields: ViewDialogField[];
  values: Record<string, any>;
  icon?: string;
}

@Component({
  selector: 'app-view-dialog',
  standalone: true,
  imports: [RecordOverview, DetailHeader, MatDialogModule, MatButtonModule, MatIconModule, MatDividerModule],
  templateUrl: './view-dialog.html',
  styleUrl: './view-dialog.scss',
})
export class ViewDialog {
  dialogRef = inject(MatDialogRef<ViewDialog>);
  data: ViewDialogData = inject(MAT_DIALOG_DATA);

  get summaryField(): ViewDialogField | undefined {
    return this.data.fields.find(field => /^(name|fullName|title|supplierName|organizationName|productName)$/i.test(field.key));
  }
  get metricFields(): ViewDialogField[] { return this.data.fields.filter(field => field.type === 'currency'); }
  get detailFields(): ViewDialogField[] { return this.data.fields.filter(field => field !== this.summaryField && field.type !== 'currency'); }

  getValue(field: ViewDialogField): string {
    const val = this.data.values[field.key];
    if (val === null || val === undefined) return '-';
    if (field.type === 'date') return new Date(val).toLocaleDateString('en-IN');
    if (field.type === 'currency') return `₹${Number(val).toLocaleString('en-IN')}`;
    return String(val);
  }

  close(): void {
    this.dialogRef.close();
  }
}
