import { MultiselectTools } from '../../../../shared/components/multiselect-tools';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ServiceZoneService } from '../../../../services/service-zone.service';
import { OrganizationApiService } from '../../../../services/api-services';

export interface OrgDialogData {
  org?: any;
  organizations?: any[];
}

const ORG_UNIT_TYPES = [
  { value: 0, label: 'Headquarter' },
  { value: 1, label: 'Cluster' },
  { value: 2, label: 'Sub-cluster' },
];

@Component({
  selector: 'app-org-dialog',
  standalone: true,
  imports: [MultiselectTools,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatSlideToggleModule,
    FormsModule, ReactiveFormsModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ isEditMode ? 'Edit' : 'Create' }} Cluster</h2>
    <mat-dialog-content>
      <form [formGroup]="orgForm" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Cluster Name</mat-label>
          <input matInput formControlName="name" placeholder="e.g. Northern Sub-cluster 1" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Cluster Type</mat-label>
          <mat-select formControlName="clusterType">
            <app-multiselect-tools label="Cluster Type" />
            @for (t of orgUnitTypes; track t.value) {
              <mat-option [value]="t.value">{{ t.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (orgForm.get('clusterType')?.value !== 0) {
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Parent Cluster</mat-label>
          <mat-select formControlName="parentClusterId">
            <app-multiselect-tools label="Parent Cluster" />
            @for (org of parentOptions; track org.id) {
              <mat-option [value]="org.id">{{ org.name }} ({{ getOrgTypeLabel(org.clusterType) }})</mat-option>
            }
          </mat-select>
        </mat-form-field>
        }

        @if (orgForm.get('clusterType')?.value === 2) {
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Service Zones</mat-label>
          <mat-select formControlName="serviceZoneIds" multiple>
              <app-multiselect-tools label="Service Zones" />
            @for (sz of serviceZones; track sz.id) {
              <mat-option [value]="sz.id">{{ sz.name }}</mat-option>
            }
          </mat-select>
          <mat-hint>Only unassigned zones can be selected. Use Transfer to move an owned zone.</mat-hint>
        </mat-form-field>
        }

        <div class="form-row">
          <mat-slide-toggle formControlName="isActive">Active</mat-slide-toggle>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="orgForm.invalid" (click)="onSubmit()">
        {{ isEditMode ? 'Update' : 'Create' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-form { display: flex; flex-direction: column; gap: 4px; min-width: min(500px, 100%); }
    .form-row { display: flex; gap: 16px; }
    .form-row > * { flex: 1; }
    .full-width { width: 100%; }
  `],
})
export class OrgDialog implements OnInit {
  private fb = inject(FormBuilder);
  dialogRef = inject(MatDialogRef<OrgDialog>);
  data: OrgDialogData = inject(MAT_DIALOG_DATA);
  private serviceZoneService = inject(ServiceZoneService);
  private orgService = inject(OrganizationApiService);

  isEditMode = false;
  orgUnitTypes = ORG_UNIT_TYPES;
  parentOptions: any[] = [];
  // Seeded from whatever the caller had cached, then refreshed live in loadOrganizations()
  // below — the caller's snapshot can be stale (e.g. right after creating a new cluster
  // that should now be selectable as a parent).
  private allOrganizations: any[] = [];
  orgForm!: FormGroup;
  serviceZones: any[] = [];

  ngOnInit(): void {
    this.isEditMode = !!this.data?.org;
    const o = this.data?.org || {};
    this.orgForm = this.fb.group({
      name: [o.name || '', Validators.required],
      clusterType: [o.clusterType ?? 0, Validators.required],
      parentClusterId: [o.parentClusterId || ''],
      serviceZoneIds: [this.getServiceZoneIds(o)],
      isActive: [o.isActive ?? true],
    });
    this.allOrganizations = this.data?.organizations || [];
    this.updateParentOptions();
    this.orgForm.get('clusterType')?.valueChanges.subscribe(() => this.updateParentOptions(true));
    this.loadServiceZones();
    this.loadOrganizations();
  }

  private async loadOrganizations(): Promise<void> {
    try {
      const tree = await this.orgService.getTree();
      const roots = tree ? (Array.isArray(tree) ? tree : [tree]) : [];
      const flat: any[] = [];
      const flatten = (nodes: any[]) => {
        for (const n of nodes) {
          flat.push(n);
          const children = n.childCluster ?? n.children ?? [];
          if (children.length) flatten(children);
        }
      };
      flatten(roots);
      this.allOrganizations = flat;
      this.updateParentOptions(true);
    } catch (e) {
      console.error('Failed to load parent cluster options:', e);
    }
  }

  loadServiceZones(): void {
    this.serviceZoneService.getDropdown().subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          const currentClusterId = this.data?.org?.id;
          this.serviceZones = res.data.filter(
            (zone: any) => !zone.owningClusterId || zone.owningClusterId === currentClusterId,
          );
        }
      }
    });
  }

  getOrgTypeLabel(type: number): string {
    const found = ORG_UNIT_TYPES.find(t => t.value === type);
    return found?.label || `Type ${type}`;
  }

  private updateParentOptions(clearInvalid = false): void {
    const type = Number(this.orgForm.get('clusterType')?.value);
    const currentId = this.data?.org?.id;
    const all = this.allOrganizations;
    const excluded = new Set<string>(currentId ? [currentId] : []);
    if (currentId) {
      let changed = true;
      while (changed) {
        const previousSize = excluded.size;
        all.forEach((cluster: any) => {
          if (excluded.has(cluster.parentClusterId)) excluded.add(cluster.id);
        });
        changed = excluded.size !== previousSize;
      }
    }
    this.parentOptions = all.filter((cluster: any) => {
      if (excluded.has(cluster.id) || cluster.isActive === false) return false;
      if (type === 1) return cluster.clusterType === 0;
      if (type === 2) return cluster.clusterType === 1 || (cluster.clusterType === 2 && !(cluster.serviceZoneIds?.length || cluster.serviceZones?.length));
      return false;
    });
    if (type === 0) {
      this.orgForm.patchValue({ parentClusterId: '', serviceZoneIds: [] }, { emitEvent: false });
    } else if (type === 1) {
      this.orgForm.patchValue({ serviceZoneIds: [] }, { emitEvent: false });
    }
    const parentControl = this.orgForm.get('parentClusterId');
    if (type === 0) parentControl?.clearValidators();
    else parentControl?.setValidators(Validators.required);
    parentControl?.updateValueAndValidity({ emitEvent: false });
    if (clearInvalid) {
      const parentId = this.orgForm.get('parentClusterId')?.value;
      if (parentId && !this.parentOptions.some((cluster) => cluster.id === parentId)) {
        this.orgForm.get('parentClusterId')?.setValue('');
      }
    }
  }

  private getServiceZoneIds(org: any): string[] {
    if (Array.isArray(org.serviceZoneIds)) return org.serviceZoneIds;
    if (Array.isArray(org.serviceZones)) {
      return org.serviceZones.map((zone: any) => zone.id || zone.serviceZoneId).filter(Boolean);
    }
    return org.serviceZoneId ? [org.serviceZoneId] : [];
  }

  onSubmit(): void {
    if (this.orgForm.invalid) return;
    const val = this.orgForm.value;
    // Clear empty string fields
    val.parentClusterId = val.parentClusterId || null;
    val.serviceZoneIds = Array.isArray(val.serviceZoneIds) ? val.serviceZoneIds : [];
    this.dialogRef.close(val);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
