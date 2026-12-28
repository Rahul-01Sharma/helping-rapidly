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

export interface SecurityEventDialogData {
  event?: any;
  isViewMode?: boolean;
}

@Component({
  host: { '[class.detail-view]': '!!data?.isViewMode' },
  selector: 'app-security-event-dialog',
  standalone: true,
  imports: [MultiselectTools, RecordOverview, DetailHeader,
    CommonModule, MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule
  ],
        template: `
    <div class="dialog-container">
      @if (!!data?.isViewMode) { <app-detail-header title="Security compliance details" section="security compliance" /> } @else { <div class="dialog-header">
        <h2 class="dialog-title-text">
          <mat-icon style="vertical-align:middle;margin-right:8px">
            {{ data?.isViewMode ? 'visibility' : (data?.event ? 'edit' : 'security') }}
          </mat-icon>
          {{ data?.isViewMode ? 'View Audit Event' : (data?.event ? 'Edit Event' : 'Log New Event') }}
        </h2>
        <button mat-icon-button (click)="onCancel()"><mat-icon>close</mat-icon></button>
      </div> }

    <form [formGroup]="form" (ngSubmit)="onSubmit()">
      <mat-dialog-content>
        <div class="flex flex-col gap-4 w-full">
          @if (data?.isViewMode) {
             <app-record-overview [fields]="previewFields" [values]="data.event || {}" />
          } @else {
            <div class="dialog-form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Event Type</mat-label>
                <mat-select formControlName="type">
                  <app-multiselect-tools label="Event Type" />
                  <mat-option value="Create">Create</mat-option>
                  <mat-option value="Update">Update</mat-option>
                  <mat-option value="Delete">Delete</mat-option>
                  <mat-option value="Login">Login</mat-option>
                  <mat-option value="Failed Login">Failed Login</mat-option>
                  <mat-option value="Export">Export</mat-option>
                </mat-select>
              </mat-form-field>
  
              <mat-form-field appearance="outline">
                <mat-label>User (ID/Phone)</mat-label>
                <input matInput formControlName="user" placeholder="e.g. 8888888888 or System" />
              </mat-form-field>
  
              <mat-form-field appearance="outline" style="grid-column: span 2">
                <mat-label>Description</mat-label>
                <textarea matInput formControlName="description" rows="3" placeholder="Provide details about the event..."></textarea>
              </mat-form-field>
  
              <mat-form-field appearance="outline">
                <mat-label>IP Address</mat-label>
                <input matInput formControlName="ip" placeholder="e.g. 192.168.1.10" />
              </mat-form-field>
  
              <mat-form-field appearance="outline">
                <mat-label>Severity</mat-label>
                <mat-select formControlName="severity">
                  <app-multiselect-tools label="Severity" />
                  <mat-option value="Info">Info</mat-option>
                  <mat-option value="Warning">Warning</mat-option>
                  <mat-option value="Critical">Critical</mat-option>
                </mat-select>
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
            {{ data?.event ? 'Update Event' : 'Log Event' }}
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
    mat-dialog-content { padding: 8px 24px; max-height: 70vh; }
    mat-dialog-actions { padding: 16px 24px; gap: 8px; }
  `]
})
export class SecurityEventDialog {
  readonly previewFields: PreviewField[] = [{"key":"user","label":"User (ID/Phone)"},{"key":"ip","label":"IP Address"}];
  private dialogRef = inject(MatDialogRef<SecurityEventDialog>);
  data: SecurityEventDialogData = inject(MAT_DIALOG_DATA);
  private fb = inject(FormBuilder);

  form: FormGroup = this.fb.group({
    type: [this.data.event?.type || 'Create', Validators.required],
    user: [this.data.event?.user || 'System', Validators.required],
    description: [this.data.event?.description || '', Validators.required],
    ip: [this.data.event?.ip || 'N/A'],
    severity: [this.data.event?.severity || 'Info', Validators.required],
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