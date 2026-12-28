import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { ServiceZoneApiService } from '../../../../services/api-services';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-service-zone-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatCheckboxModule, MatSelectModule,
    MatIconModule, ReactiveFormsModule
  ],
  template: `
    <h2 mat-dialog-title class="dialog-title">
      <mat-icon>{{ isEdit ? 'edit' : 'add_circle' }}</mat-icon>
      <span>{{ isEdit ? 'Edit' : 'Add' }} Zone Pricing</span>
    </h2>
    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <!-- Service Zone Dropdown -->
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Service Zone</mat-label>
          <mat-select formControlName="serviceZoneId" required>
            <app-multiselect-tools label="Service Zone" />
            @for (z of serviceZones(); track z.id) {
              <mat-option [value]="z.id">{{ z.name }} ({{ z.code || 'No Code' }})</mat-option>
            }
          </mat-select>
          <mat-error>Service zone is required</mat-error>
        </mat-form-field>

        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Starting Price (₹)</mat-label>
            <input matInput type="number" formControlName="startingPrice" placeholder="0" required />
            <mat-error>Starting price is required</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Visit Charge (₹)</mat-label>
            <input matInput type="number" formControlName="visitCharge" placeholder="Optional" />
          </mat-form-field>
        </div>

        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Emergency Charge (₹)</mat-label>
            <input matInput type="number" formControlName="emergencyCharge" placeholder="Optional" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Night Charge (₹)</mat-label>
            <input matInput type="number" formControlName="nightCharge" placeholder="Optional" />
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Minimum Order Amount (₹)</mat-label>
          <input matInput type="number" formControlName="minimumOrderAmount" placeholder="Optional" />
        </mat-form-field>

        <div class="checkbox-group">
          <mat-checkbox formControlName="isActive">Is Active</mat-checkbox>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cancel</button>
      <button mat-raised-button color="primary" (click)="onSubmit()" [disabled]="form.invalid">
        {{ isEdit ? 'Update' : 'Save' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-title {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
    }
    .dialog-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-top: 8px;
      min-width: min(450px, 100%);
    }
    .form-row {
      display: flex;
      gap: 16px;
    }
    .form-row > * {
      flex: 1;
    }
    .full-width {
      width: 100%;
    }
    .checkbox-group {
      display: flex;
      gap: 16px;
      margin-top: 4px;
    }
  `]
})
export class ServiceZoneDialog implements OnInit {
  private dialogRef = inject(MatDialogRef<ServiceZoneDialog>);
  private data = inject(MAT_DIALOG_DATA);
  private fb = inject(FormBuilder);
  private zoneService = inject(ServiceZoneApiService);

  isEdit = !!this.data?.zone;
  serviceId = this.data?.serviceId;
  serviceZones = this.zoneService.items;

  form: FormGroup = this.fb.group({
    serviceId: [this.serviceId, Validators.required],
    serviceZoneId: [this.data?.zone?.serviceZoneId || '', Validators.required],
    startingPrice: [this.data?.zone?.startingPrice ?? 0, [Validators.required, Validators.min(0)]],
    visitCharge: [this.data?.zone?.visitCharge ?? null],
    emergencyCharge: [this.data?.zone?.emergencyCharge ?? null],
    nightCharge: [this.data?.zone?.nightCharge ?? null],
    minimumOrderAmount: [this.data?.zone?.minimumOrderAmount ?? null],
    isActive: [this.data?.zone ? this.data.zone.isActive : true]
  });

  ngOnInit(): void {
    // Load all active zones for dropdown selection
    this.zoneService.loadAll({ pageSize: 100, pageNumber: 1, isActive: true });
    if (this.isEdit) {
      this.form.get('serviceZoneId')?.disable();
    }
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.dialogRef.close(this.form.getRawValue());
    }
  }
}
