import { ToastService } from '../../../../services/toast.service';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { ServiceZonePricingApiService } from '../../../../services/api-services';
import { ServiceItemService } from '../../../../services/service.service';
import { QueryBuilder } from '../../../../core/api/query-builder';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

export interface PricingDialogData {
  zoneId?: string;
  zones?: any[];
}

@Component({
  selector: 'app-pricing-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatSlideToggleModule, FormsModule, ReactiveFormsModule,
  ],
  template: `
    <h2 mat-dialog-title>Zone Pricing</h2>
    <mat-dialog-content>
      <form [formGroup]="pricingForm" class="dialog-form">
        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width">
          <mat-label>Service Zone</mat-label>
          <mat-select formControlName="serviceZoneId">
            <app-multiselect-tools label="Service Zone" />
            @for (z of data.zones || []; track z.id) {
              <mat-option [value]="z.id">{{ z.name }}@if (z.code) { ({{ z.code }}) }</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width mt-4">
          <mat-label>Service</mat-label>
          <mat-select formControlName="serviceId" required>
            <app-multiselect-tools label="Service" />
            @for (s of services; track s.id) {
              <mat-option [value]="s.id">{{ s.name }}</mat-option>
            }
          </mat-select>
          @if (pricingForm.get('serviceId')?.hasError('required') && pricingForm.get('serviceId')?.touched) {
            <mat-error>Service is required</mat-error>
          }
        </mat-form-field>

        <div class="form-row mt-4">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Starting Price</mat-label>
            <input matInput type="number" formControlName="startingPrice" />
            <span matPrefix>&#8377;&nbsp;</span>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Visit Charge</mat-label>
            <input matInput type="number" formControlName="visitCharge" />
            <span matPrefix>&#8377;&nbsp;</span>
          </mat-form-field>
        </div>

        <div class="form-row mt-4">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Emergency Charge</mat-label>
            <input matInput type="number" formControlName="emergencyCharge" />
            <span matPrefix>&#8377;&nbsp;</span>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Night Charge</mat-label>
            <input matInput type="number" formControlName="nightCharge" />
            <span matPrefix>&#8377;&nbsp;</span>
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width mt-4">
          <mat-label>Minimum Order Amount</mat-label>
          <input matInput type="number" formControlName="minimumOrderAmount" />
          <span matPrefix>&#8377;&nbsp;</span>
        </mat-form-field>

        <div class="mt-4">
          <mat-slide-toggle formControlName="isActive">Active</mat-slide-toggle>
        </div>

        @if (existingPricing.length > 0) {
          <h3 class="section-title">Existing Pricing Rules</h3>
          <div class="pricing-list">
            @for (p of existingPricing; track p.id) {
              <div class="pricing-item">
                <span>Service: {{ p.serviceName || p.serviceId }}</span>
                <span>Start: &#8377;{{ p.startingPrice }}</span>
                <span>{{ p.isActive ? 'Active' : 'Inactive' }}</span>
              </div>
            }
          </div>
        }
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="pricingForm.invalid" (click)="onSubmit()">
        Save Pricing
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-form { 
      display: flex; 
      flex-direction: column; 
      min-width: min(500px, 100%); 
      padding-top: 8px;
    }
    .form-row { 
      display: flex; 
      gap: 16px; 
      width: 100%; 
    }
    .form-row > mat-form-field { 
      flex: 1; 
    }
    .full-width { 
      width: 100%; 
    }
    .mt-4 {
      margin-top: 16px;
    }
    .section-title { 
      margin: 20px 0 12px; 
      font-size: 15px; 
      font-weight: 500;
      color: #333; 
      border-top: 1px solid #e0e0e0; 
      padding-top: 16px; 
    }
    .pricing-list { 
      display: flex; 
      flex-direction: column; 
      gap: 10px; 
      max-height: 200px;
      overflow-y: auto;
    }
    .pricing-item { 
      display: flex; 
      justify-content: space-between; 
      padding: 12px 16px; 
      background: #f8f9fa; 
      border: 1px solid #e9ecef;
      border-radius: 8px; 
      font-size: 14px; 
      color: #495057;
    }
    .pricing-item span {
      font-weight: 500;
    }
  `]
})
export class PricingDialog implements OnInit {
  private fb = inject(FormBuilder);
  private pricingService = inject(ServiceZonePricingApiService);
  private serviceService = inject(ServiceItemService);
  private toastService = inject(ToastService);
  dialogRef = inject(MatDialogRef<PricingDialog>);
  data: PricingDialogData = inject(MAT_DIALOG_DATA);

  pricingForm!: FormGroup;
  existingPricing: any[] = [];
  services: any[] = [];

  ngOnInit(): void {
    this.pricingForm = this.fb.group({
      serviceZoneId: [this.data.zoneId || '', Validators.required],
      serviceId: ['', Validators.required],
      startingPrice: [0, [Validators.required, Validators.min(0)]],
      visitCharge: [null],
      emergencyCharge: [null],
      nightCharge: [null],
      minimumOrderAmount: [null],
      isActive: [true],
    });

    if (this.data.zoneId) {
      this.loadExistingPricing(this.data.zoneId);
    }

    this.loadServices();
  }

  loadServices(): void {
    this.serviceService.getServices(1000, 1).subscribe({
      next: (res) => {
        if (res.succeeded && res.data) {
          this.services = res.data.data;
        }
      },
      error: (e) => {
        console.error('Failed to load services', e);
      }
    });
  }

  async loadExistingPricing(zoneId: string): Promise<void> {
    const query = QueryBuilder.create()
      .withPage(1, 50)
      .build();
    (query as any).serviceZoneId = zoneId;
    await this.pricingService.loadAll(query);
    this.existingPricing = this.pricingService.items() as any[];
  }

  async onSubmit(): Promise<void> {
    if (this.pricingForm.invalid) return;
    const val = this.pricingForm.value;
    try {
      await this.pricingService.create(val);
      this.toastService.success('Pricing saved successfully');
      this.dialogRef.close(val);
    } catch (e: any) {
      this.toastService.success(e.message || 'Failed to save pricing');
    }
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
