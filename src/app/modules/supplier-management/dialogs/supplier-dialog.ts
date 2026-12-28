import { Component, Inject, OnInit, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTabsModule } from '@angular/material/tabs';

export interface SupplierDialogData {
  supplier?: any;
}

@Component({
  selector: 'app-supplier-dialog',
  standalone: true,
  imports: [
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule, MatTabsModule,
    FormsModule, ReactiveFormsModule,
  ],
  templateUrl: './supplier-dialog.html',
  styleUrl: './supplier-dialog.scss',
})
export class SupplierDialog implements OnInit {
  private fb = inject(FormBuilder);
  dialogRef = inject(MatDialogRef<SupplierDialog>);
  data: SupplierDialogData = inject(MAT_DIALOG_DATA);

  supplierForm!: FormGroup;
  isEditMode = false;
  hidePassword = true;

  ngOnInit(): void {
    this.isEditMode = !!this.data?.supplier;
    this.initForm();
  }

  private initForm(): void {
    const s = this.data?.supplier;
    this.supplierForm = this.fb.group({
      // Personal Details
      firstName: [s?.firstName || '', [Validators.required, Validators.maxLength(50)]],
      lastName: [s?.lastName || '', [Validators.maxLength(50)]],
      email: [s?.email || '', [Validators.required, Validators.email]],
      phoneNumber: [s?.phone || s?.phoneNumber || '', [Validators.pattern('^[0-9+() -]*$')]],
      password: ['', this.isEditMode ? [] : [Validators.required, Validators.minLength(6)]],

      // Business Details
      companyName: [s?.companyName || '', [Validators.required, Validators.maxLength(150)]],
      gstNumber: [s?.gstNumber || '', [Validators.maxLength(15)]],
      gstVerified: [s?.gstVerified || false],
      rating: [s?.rating || 0],
      isActive: [s?.isActive !== false],
      businessRegistrationNumber: [s?.businessRegistrationNumber || '', [Validators.maxLength(100)]],
      panNumber: [s?.panNumber || '', [Validators.maxLength(15)]],
      businessLogoUrl: [s?.businessLogoUrl || '', [Validators.maxLength(500)]],
      website: [s?.website || '', [Validators.maxLength(200)]],
      description: [s?.description || '', [Validators.maxLength(1000)]],

      // Address Details
      addressId: [s?.addressId || null],
      fullAddress: [s?.fullAddress || ''],
      houseNo: [s?.houseNo || ''],
      floor: [s?.floor || ''],
      landmark: [s?.landmark || ''],
      latitude: [s?.latitude || 0],
      longitude: [s?.longitude || 0]
    });
  }

  onSubmit(): void {
    if (this.supplierForm.invalid) {
      return;
    }
    const val = this.supplierForm.value;
    const result: any = {
      // Personal Details
      firstName: val.firstName,
      lastName: val.lastName,
      email: val.email,
      phoneNumber: val.phoneNumber,

      // Business Details
      companyName: val.companyName,
      gstNumber: val.gstNumber,
      gstVerified: val.gstVerified,
      rating: val.rating,
      isActive: val.isActive,
      businessRegistrationNumber: val.businessRegistrationNumber,
      panNumber: val.panNumber,
      businessLogoUrl: val.businessLogoUrl,
      website: val.website,
      description: val.description,

      // Address Details
      addressId: val.addressId,
      fullAddress: val.fullAddress,
      houseNo: val.houseNo,
      floor: val.floor,
      landmark: val.landmark,
      latitude: val.latitude,
      longitude: val.longitude
    };

    if (this.isEditMode) {
      result.id = this.data.supplier.id;
      result.userId = this.data.supplier.userId;
    }
    if (val.password) {
      result.password = val.password;
    }

    this.dialogRef.close(result);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
