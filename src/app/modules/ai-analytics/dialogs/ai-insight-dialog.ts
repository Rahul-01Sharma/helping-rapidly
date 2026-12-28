import { RecordOverview, PreviewField } from '../../../shared/dialogs/record-overview';
import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

export interface AiInsightDialogData {
  insight?: any;
  isViewMode?: boolean;
}

@Component({
  host: { '[class.detail-view]': '!!data?.isViewMode' },
  selector: 'app-ai-insight-dialog',
  standalone: true,
  imports: [MultiselectTools, RecordOverview, DetailHeader,
    CommonModule, MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule
  ],
    template: `
    <div class="dialog-container">
      @if (!!data?.isViewMode) { <app-detail-header title="Ai analytics details" section="ai analytics" /> } @else { <div class="dialog-header">
        <h2 class="dialog-title-text">
          <mat-icon style="vertical-align:middle;margin-right:8px">
            {{ data?.isViewMode ? 'visibility' : (data?.insight ? 'edit' : 'insights') }}
          </mat-icon>
          {{ data?.isViewMode ? 'View Insight' : (data?.insight ? 'Edit Insight' : 'Add AI Insight') }}
        </h2>
        <button mat-icon-button (click)="onCancel()"><mat-icon>close</mat-icon></button>
      </div> }

    <form [formGroup]="form" (ngSubmit)="onSubmit()">
      <mat-dialog-content>
        <div class="flex flex-col gap-4 w-full">
          @if (data?.isViewMode) {
             <app-record-overview [fields]="previewFields" [values]="data.insight || {}" />
          } @else {
            <div class="dialog-form-grid">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Insight Type</mat-label>
                <mat-select formControlName="type">
                  <app-multiselect-tools label="Insight Type" />
                  <mat-option value="Demand Forecast">Demand Forecast</mat-option>
                  <mat-option value="Anomaly Detection">Anomaly Detection</mat-option>
                  <mat-option value="Revenue Forecast">Revenue Forecast</mat-option>
                  <mat-option value="Worker Performance">Worker Performance</mat-option>
                  <mat-option value="Churn Prediction">Churn Prediction</mat-option>
                  <mat-option value="Pricing Insight">Pricing Insight</mat-option>
                </mat-select>
              </mat-form-field>
  
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Description</mat-label>
                <textarea matInput formControlName="description" rows="3" placeholder="Describe the insight..."></textarea>
              </mat-form-field>
  
              <mat-form-field appearance="outline">
                <mat-label>Confidence (%)</mat-label>
                <input matInput type="number" formControlName="confidence" min="0" max="100" />
              </mat-form-field>
  
              <mat-form-field appearance="outline">
                <mat-label>Impact</mat-label>
                <mat-select formControlName="impact">
                  <app-multiselect-tools label="Impact" />
                  <mat-option value="High">High</mat-option>
                  <mat-option value="Medium">Medium</mat-option>
                  <mat-option value="Low">Low</mat-option>
                </mat-select>
              </mat-form-field>
  
              <mat-form-field appearance="outline">
                <mat-label>Status</mat-label>
                <mat-select formControlName="status">
                  <app-multiselect-tools label="Status" />
                  <mat-option value="Active">Active</mat-option>
                  <mat-option value="Reviewed">Reviewed</mat-option>
                  <mat-option value="Dismissed">Dismissed</mat-option>
                </mat-select>
              </mat-form-field>
  
              <mat-form-field appearance="outline">
                <mat-label>Generated Date</mat-label>
                <input matInput type="date" formControlName="generatedAt" />
              </mat-form-field>
            </div>
          }
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        @if (!!data?.isViewMode) { <span class="record-preview-note">Read-only preview</span> }
        <button mat-button type="button" (click)="onCancel()">
          {{ data?.isViewMode ? 'Close' : 'Cancel' }}
        </button>
        @if (!data?.isViewMode) {
          <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid">
            {{ data?.insight ? 'Update Insight' : 'Add Insight' }}
          </button>
        }
      </mat-dialog-actions>
    </form>
    </div>
  `,
  styles: [`
    .dialog-container { width: 100%; }
    .dialog-header { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px 0; }
    .dialog-title-text { margin: 0; font-size: 1.2rem; font-weight: 600; display: flex; align-items: center; }
    .dialog-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 16px 0; }
    .full-width { grid-column: 1 / -1; }
    mat-dialog-content { padding: 8px 24px; max-height: 70vh; }
    mat-dialog-actions { padding: 16px 24px; gap: 8px; }
  `]
})
export class AiInsightDialog {
  readonly previewFields: PreviewField[] = [{"key":"confidence","label":"Confidence (%)","metric":true},{"key":"impact","label":"Impact"},{"key":"generatedAt","label":"Generated Date","type":"date"}];
  private dialogRef = inject(MatDialogRef<AiInsightDialog>);
  data: AiInsightDialogData = inject(MAT_DIALOG_DATA);
  private fb = inject(FormBuilder);

  form: FormGroup = this.fb.group({
    type: [this.data.insight?.type || '', Validators.required],
    description: [this.data.insight?.description || '', Validators.required],
    confidence: [this.data.insight?.confidence || 80, [Validators.required, Validators.min(0), Validators.max(100)]],
    impact: [this.data.insight?.impact || 'Medium', Validators.required],
    status: [this.data.insight?.status || 'Active', Validators.required],
    generatedAt: [this.data.insight?.generatedAt || new Date().toISOString().split('T')[0], Validators.required],
  });

  constructor() {
    if (this.data.isViewMode) this.form.disable();
  }

  onSubmit(): void {
    if (this.data?.isViewMode) return;
    if (this.form.valid) {
      this.dialogRef.close({ action: 'save', data: this.form.value });
    }
  }

  onCancel(): void { this.dialogRef.close(); }
}