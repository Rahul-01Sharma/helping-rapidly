import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

export interface ZoneDialogData {
  zone?: any;
}

const ZONE_TYPES = [
  { value: 0, label: 'Country' },
  { value: 1, label: 'Region' },
  { value: 2, label: 'State' },
  { value: 3, label: 'District' },
  { value: 4, label: 'City' },
  { value: 5, label: 'Area' },
  { value: 6, label: 'Worker Cluster' },
];

const ZONE_TYPE_MAP: Record<string | number, number> = {
  'Country': 0, 0: 0,
  'Region': 1, 'BusinessRegion': 1, 1: 1,
  'State': 2, 2: 2,
  'District': 3, 3: 3,
  'City': 4, 4: 4,
  'Area': 5, 5: 5,
  'WorkerCluster': 6, 'Worker Cluster': 6, 6: 6
};

@Component({
  selector: 'app-zone-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatCheckboxModule, MatSlideToggleModule,
    FormsModule, ReactiveFormsModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEditMode ? 'Edit' : 'Create' }} Service Zone</h2>
    <mat-dialog-content>
      <form [formGroup]="zoneForm" class="dialog-form">
        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Zone Name</mat-label>
            <input matInput formControlName="name" placeholder="e.g. Mumbai Central" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Code</mat-label>
            <input matInput formControlName="code" placeholder="e.g. MUM-CEN" />
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Zone Type</mat-label>
          <mat-select formControlName="zoneType">
            <app-multiselect-tools label="Zone Type" />
            @for (t of zoneTypes; track t.value) {
              <mat-option [value]="t.value">{{ t.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <div class="form-row">
          <mat-slide-toggle formControlName="isServiceable">Serviceable</mat-slide-toggle>
          <mat-slide-toggle formControlName="isActive">Active</mat-slide-toggle>
        </div>

        <h3 class="section-title">Geographic Boundaries</h3>
        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Center Latitude</mat-label>
            <input matInput type="number" formControlName="centerLatitude" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Center Longitude</mat-label>
            <input matInput type="number" formControlName="centerLongitude" />
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Radius (km)</mat-label>
          <input matInput type="number" formControlName="radiusInKm" />
        </mat-form-field>

        <h3 class="section-title">Bounding Box (Optional)</h3>
        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Min Latitude</mat-label>
            <input matInput type="number" formControlName="minLatitude" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Max Latitude</mat-label>
            <input matInput type="number" formControlName="maxLatitude" />
          </mat-form-field>
        </div>
        <div class="form-row">
          <mat-form-field appearance="outline">
            <mat-label>Min Longitude</mat-label>
            <input matInput type="number" formControlName="minLongitude" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Max Longitude</mat-label>
            <input matInput type="number" formControlName="maxLongitude" />
          </mat-form-field>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="zoneForm.invalid" (click)="onSubmit()">
        {{ isEditMode ? 'Update' : 'Create' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-form { display: flex; flex-direction: column; gap: 4px; min-width: min(500px, 100%); }
    .form-row { display: flex; gap: 16px; }
    .form-row > * { flex: 1; }
    .full-width { width: 100%; }
    .section-title { margin: 16px 0 8px; font-size: 14px; color: #666; border-top: 1px solid #eee; padding-top: 12px; }
  `],
})
export class ZoneDialog implements OnInit {
  private fb = inject(FormBuilder);
  dialogRef = inject(MatDialogRef<ZoneDialog>);
  data: ZoneDialogData = inject(MAT_DIALOG_DATA);

  isEditMode = false;
  zoneTypes = ZONE_TYPES;
  zoneForm!: FormGroup;

  ngOnInit(): void {
    this.isEditMode = !!this.data?.zone;
    const z = this.data?.zone || {};
    const mappedZoneType = z.zoneType !== undefined ? (ZONE_TYPE_MAP[z.zoneType] ?? 4) : 4;

    this.zoneForm = this.fb.group({
      name: [z.name || '', Validators.required],
      code: [z.code || ''],
      zoneType: [mappedZoneType, Validators.required],
      parentServiceZoneId: [z.parentServiceZoneId || ''],
      isServiceable: [z.isServiceable ?? true],
      isActive: [z.isActive ?? true],
      centerLatitude: [z.centerLatitude],
      centerLongitude: [z.centerLongitude],
      radiusInKm: [z.radiusInKm],
      minLatitude: [z.minLatitude],
      maxLatitude: [z.maxLatitude],
      minLongitude: [z.minLongitude],
      maxLongitude: [z.maxLongitude],
    });
  }

  onSubmit(): void {
    if (this.zoneForm.invalid) return;
    const val = { ...this.zoneForm.value };
    if (val.parentServiceZoneId === '') {
      val.parentServiceZoneId = null;
    }
    this.dialogRef.close(val);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
