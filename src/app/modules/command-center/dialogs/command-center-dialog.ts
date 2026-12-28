import { DetailHeader } from '../../../shared/dialogs/detail-header';
import { Component, inject, signal } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MultiselectTools } from '../../../shared/components/multiselect-tools';

export interface CommandCenterDialogData {
  operation?: any;
  isViewMode?: boolean;
}

@Component({
  host: { '[class.detail-view]': '!!data?.isViewMode' },
  selector: 'app-command-center-dialog',
  standalone: true,
  imports: [MultiselectTools, DetailHeader,
    CommonModule, MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, ReactiveFormsModule
  ],
  template: `
    <div class="dialog-container">
      @if (!!data?.isViewMode) { <app-detail-header title="Operations overview" section="command center" /> } @else { <div class="dialog-header">
        <h2 class="dialog-title-text">
          <mat-icon style="vertical-align:middle;margin-right:8px">
            {{ data?.isViewMode ? 'visibility' : (data?.operation ? 'edit' : 'monitoring') }}
          </mat-icon>
          {{ data?.isViewMode ? 'View Operation' : (data?.operation ? 'Edit Operation' : 'Add Operation') }}
        </h2>
        <button mat-icon-button (click)="onCancel()"><mat-icon>close</mat-icon></button>
      </div> }

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <mat-dialog-content>
          @if (data?.isViewMode) {
            <section class="operation-summary" aria-label="Region summary">
              <div class="region-icon"><mat-icon>location_on</mat-icon></div>
              <div class="region-copy"><span class="summary-label">REGIONAL OPERATIONS</span><h3>{{ data.operation?.region || 'Region unavailable' }}</h3><p>{{ data.operation?.state || 'State unavailable' }}</p></div>
              <span class="operation-status" [class.normal]="statusTone === 'normal'" [class.warning]="statusTone === 'warning'" [class.critical]="statusTone === 'critical'"><i></i>{{ data.operation?.status || 'Not available' }}</span>
            </section>
            <section class="performance-section" aria-labelledby="performance-heading">
              <div class="section-heading"><h4 id="performance-heading">Operational performance</h4><span>Region snapshot</span></div>
              <dl class="performance-grid">
                <div class="performance-card revenue-card"><dt><span class="metric-icon"><mat-icon>payments</mat-icon></span>Today's revenue</dt><dd>{{ revenueDisplay }}</dd><span class="metric-caption">Revenue recorded today</span></div>
                <div class="performance-card"><dt><span class="metric-icon"><mat-icon>engineering</mat-icon></span>Active workers</dt><dd>{{ numberDisplay(data.operation?.activeWorkers) }}</dd><span class="metric-caption">Active workforce</span></div>
                <div class="performance-card"><dt><span class="metric-icon"><mat-icon>home_repair_service</mat-icon></span>Ongoing jobs</dt><dd>{{ numberDisplay(data.operation?.ongoingJobs) }}</dd><span class="metric-caption">Jobs in progress</span></div>
                <div class="performance-card"><dt><span class="metric-icon"><mat-icon>calendar_month</mat-icon></span>Bookings</dt><dd>{{ numberDisplay(data.operation?.bookings) }}</dd><span class="metric-caption">Recorded bookings</span></div>
              </dl>
            </section>
            <section class="alert-summary" [class.has-alerts]="hasAlerts" aria-label="Alerts summary">
              <span class="alert-icon"><mat-icon>{{ hasAlerts ? 'notifications_active' : 'notifications_none' }}</mat-icon></span>
              <div><h4>{{ numberDisplay(data.operation?.alerts) }} alerts</h4><p>{{ hasAlerts ? 'Alerts recorded for this region.' : (data.operation?.alerts == null ? 'Alert count is not available.' : 'No alerts recorded for this region.') }}</p></div>
              <span class="alert-label">Regional alerts</span>
            </section>
          } @else {
          <div class="dialog-form-grid">
            <mat-form-field appearance="outline">
              <mat-label>Region</mat-label>
              <mat-select formControlName="region">
                <app-multiselect-tools label="Region" />
                <mat-option value="North Zone">North Zone</mat-option>
                <mat-option value="South Zone">South Zone</mat-option>
                <mat-option value="East Zone">East Zone</mat-option>
                <mat-option value="West Zone">West Zone</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>State</mat-label>
              <input matInput formControlName="state" placeholder="e.g. Delhi, Maharashtra..." />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Active Workers</mat-label>
              <input matInput type="number" formControlName="activeWorkers" min="0" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Ongoing Jobs</mat-label>
              <input matInput type="number" formControlName="ongoingJobs" min="0" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Today's Revenue</mat-label>
              <input matInput formControlName="revenue" placeholder="e.g. ₹42,500" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Bookings</mat-label>
              <input matInput type="number" formControlName="bookings" min="0" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Alerts</mat-label>
              <input matInput type="number" formControlName="alerts" min="0" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Status</mat-label>
              <mat-select formControlName="status">
                <app-multiselect-tools label="Status" />
                <mat-option value="Normal">Normal</mat-option>
                <mat-option value="Warning">Warning</mat-option>
                <mat-option value="Critical">Critical</mat-option>
              </mat-select>
            </mat-form-field>
          </div>
          }
        </mat-dialog-content>

        <mat-dialog-actions align="end">
@if (!!data?.isViewMode) { <span class="record-preview-note">Read-only preview</span> }
          <button mat-button type="button" (click)="onCancel()">
            {{ data?.isViewMode ? 'Close' : 'Cancel' }}
          </button>
          <button *ngIf="!data?.isViewMode" mat-raised-button color="primary" type="submit" [disabled]="form.invalid">
            {{ data?.operation ? 'Update Operation' : 'Add Operation' }}
          </button>
        </mat-dialog-actions>
      </form>
    </div>
  `,
  styleUrl: './command-center-preview.scss',
  styles: [`
    .dialog-container { width: 100%; }
    .dialog-header { display: flex; justify-content: space-between; align-items: center; padding: 20px 24px 0; }
    .dialog-title-text { margin: 0; font-size: 1.2rem; font-weight: 600; display: flex; align-items: center; }
    .dialog-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; padding: 16px 0; }
    mat-dialog-content { padding: 8px 24px; max-height: 70vh; }
    mat-dialog-actions { padding: 16px 24px; gap: 8px; }
  `]
})
export class CommandCenterDialog {
  isSubmitting = signal(false);

  private dialogRef = inject(MatDialogRef<CommandCenterDialog>);
  data: CommandCenterDialogData = inject(MAT_DIALOG_DATA);
  private fb = inject(FormBuilder);

  form: FormGroup = this.fb.group({
    region: [this.data.operation?.region || '', Validators.required],
    state: [this.data.operation?.state || '', Validators.required],
    activeWorkers: [this.data.operation?.activeWorkers || 0, [Validators.required, Validators.min(0)]],
    ongoingJobs: [this.data.operation?.ongoingJobs || 0, [Validators.required, Validators.min(0)]],
    revenue: [this.data.operation?.revenue || '', Validators.required],
    bookings: [this.data.operation?.bookings || 0, [Validators.required, Validators.min(0)]],
    alerts: [this.data.operation?.alerts || 0, [Validators.required, Validators.min(0)]],
    status: [this.data.operation?.status || 'Normal', Validators.required],
  });

  constructor() {
    if (this.data.isViewMode) this.form.disable();
  }

  get statusTone(): string {
    return String(this.data.operation?.status ?? '').toLowerCase();
  }

  get hasAlerts(): boolean { return Number(this.data.operation?.alerts) > 0; }

  numberDisplay(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number) ? number.toLocaleString('en-IN') : '—';
  }

  get revenueDisplay(): string {
    const value = this.data.operation?.revenue ?? this.data.operation?.todayRevenue;
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'number') return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
    return String(value);
  }

  onSubmit(): void {
    if (this.data?.isViewMode) return;
    if (this.form.valid) {
      this.dialogRef.close({ action: 'save', data: this.form.value });
    }
  }

  onCancel(): void { this.dialogRef.close(); }
}


