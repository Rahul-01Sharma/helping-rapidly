import { Component, OnInit, OnDestroy, signal, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSelectModule } from '@angular/material/select';
import { ServiceItem } from '../../../../models/service.model';
import { ServiceTypeService } from '../../../../services/service-type.service';
import { ServiceType } from '../../../../models/service-type.model';
import { APP_CONFIG } from '../../../../core/config/app.config';

export interface ServiceDialogData {
  serviceItem?: ServiceItem;
}

import { MatTabsModule } from '@angular/material/tabs';
import { ServiceVariantsTabComponent } from '../../tabs/service-variants-tab/service-variants-tab';
import { ServiceZonesTabComponent } from '../../tabs/service-zones-tab/service-zones-tab';
import { ServiceContentTabComponent } from '../../tabs/service-content-tab/service-content-tab';
import { ServiceProcessTabComponent } from '../../tabs/service-process-tab/service-process-tab';
import { ServiceFaqsTabComponent } from '../../tabs/service-faqs-tab/service-faqs-tab';
import { ServiceReviewsTabComponent } from '../../tabs/service-reviews-tab/service-reviews-tab';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

@Component({
  selector: 'app-service-dialog',
  standalone: true,
  imports: [
    MultiselectTools,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatCheckboxModule, MatSelectModule,
    FormsModule, ReactiveFormsModule, MatTabsModule,
    ServiceVariantsTabComponent, ServiceZonesTabComponent, ServiceContentTabComponent,
    ServiceProcessTabComponent, ServiceFaqsTabComponent, ServiceReviewsTabComponent
  ],
  templateUrl: './service-dialog.html',
  styleUrl: './service-dialog.scss',
})
export class ServiceDialog implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private serviceTypeService = inject(ServiceTypeService);
  private config = inject(APP_CONFIG);
  private objectUrl: string | null = null;
  dialogRef = inject(MatDialogRef<ServiceDialog>);
  data: ServiceDialogData = inject(MAT_DIALOG_DATA);

  serviceForm!: FormGroup;
  isEditMode = false;
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  previewFailed = signal(false);
  fileError = '';
  imageRequiredError = false;
  
  serviceTypes = signal<ServiceType[]>([]);
  isLoadingServiceTypes = signal(true);
  
  serviceId = signal<string>('');

  ngOnInit(): void {
    this.isEditMode = !!this.data?.serviceItem;
    if (this.isEditMode && this.data?.serviceItem?.id) {
      this.serviceId.set(this.data.serviceItem.id);
    }
    this.initForm();
    this.loadServiceTypes();
    if (this.isEditMode && this.data?.serviceItem?.imageUrl) {
      this.previewUrl = this.resolveImageUrl(this.data.serviceItem.imageUrl);
    }
  }

  resolveImageUrl(url: string): string {
    const path = url.trim();
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    const base = this.config.apiBaseUrl.replace(/\/api\/?$/i, '').replace(/\/$/, '');
    return `${base}/${path.replace(/^\/+/, '')}`;
  }

  ngOnDestroy(): void {
    this.releaseObjectUrl();
  }

  private releaseObjectUrl(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
  }

  private loadServiceTypes(): void {
    this.serviceTypeService.getServiceTypesWithQuery({ pageNumber: 1, pageSize: 1000, isActive: true }).subscribe({
      next: (res: any) => {
        if (res && res.succeeded) {
          this.serviceTypes.set(res.data.data);
        }
        this.isLoadingServiceTypes.set(false);
      },
      error: (err) => {
        console.error('Failed to load service types', err);
        this.isLoadingServiceTypes.set(false);
      }
    });
  }

  private initForm(): void {
    this.serviceForm = this.fb.group({
      serviceTypeId: [this.data?.serviceItem?.serviceTypeId || '', [Validators.required]],
      name: [this.data?.serviceItem?.name || '', [Validators.required, Validators.maxLength(100)]],
      slug: [{ value: this.data?.serviceItem?.slug || '', disabled: true }],
      description: [this.data?.serviceItem?.description || '', [Validators.required, Validators.maxLength(500)]],
      imageUrl: [this.data?.serviceItem?.imageUrl || ''],
      basePrice: [this.data?.serviceItem?.basePrice || 0, [Validators.required, Validators.min(0)]],
      minimumPrice: [this.data?.serviceItem?.minimumPrice || 0, [Validators.required, Validators.min(0)]],
      maximumPrice: [this.data?.serviceItem?.maximumPrice || 0, [Validators.required, Validators.min(0)]],
      isBiddable: [this.data?.serviceItem?.isBiddable || false],
      isTimeBased: [this.data?.serviceItem?.isTimeBased || false],
      // Always editable. A time based service needs at least 1 minute; otherwise 0 (not set) is allowed.
      durationMinutes: [this.data?.serviceItem?.durationMinutes ?? 0, [Validators.required, Validators.min(this.data?.serviceItem?.isTimeBased ? 1 : 0)]],
      warrantyDays: [this.data?.serviceItem?.warrantyDays || 0, [Validators.required, Validators.min(0)]],
      displayOrder: [this.data?.serviceItem?.displayOrder || 0, [Validators.required, Validators.min(0)]],
      requiresInspection: [this.data?.serviceItem?.requiresInspection || false],
      isInstantBookable: [this.data?.serviceItem?.isInstantBookable || false],
      isEmergencyAvailable: [this.data?.serviceItem?.isEmergencyAvailable || false],
      isActive: [this.data?.serviceItem?.isActive !== false]
    });

    this.serviceForm.get('name')?.valueChanges.subscribe(name => {
      if (name) {
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
        this.serviceForm.get('slug')?.setValue(slug);
      }
    });

    this.serviceForm.get('isTimeBased')?.valueChanges.subscribe(isTimeBased => {
      // Keep whatever duration the admin typed; only change how strict the minimum is.
      const durationCtrl = this.serviceForm.get('durationMinutes');
      durationCtrl?.setValidators([Validators.required, Validators.min(isTimeBased ? 1 : 0)]);
      durationCtrl?.updateValueAndValidity();
    });
  }

  onFileSelected(event: any): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.fileError = '';
      this.imageRequiredError = false;
      if (!file.type.startsWith('image/')) {
        this.fileError = 'Please choose an image file.';
        input.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        this.fileError = 'Image must be 5 MB or smaller.';
        input.value = '';
        return;
      }
      this.selectedFile = file;
      this.releaseObjectUrl();
      this.objectUrl = URL.createObjectURL(file);
      this.previewUrl = this.objectUrl;
      this.previewFailed.set(false);
      this.serviceForm.patchValue({ imageUrl: file.name });
    }
  }

  onSubmit(): void {
    this.serviceForm.markAllAsTouched();
    if (!this.selectedFile && !this.previewUrl) {
      this.imageRequiredError = true;
    }
    if (this.serviceForm.invalid || this.fileError || this.imageRequiredError || (this.selectedFile && this.previewFailed())) {
      return;
    }
    const val = this.serviceForm.getRawValue();
    const result: any = {
      serviceTypeId: val.serviceTypeId,
      name: val.name,
      slug: this.serviceForm.get('slug')?.value,
      description: val.description,
      imageUrl: this.isEditMode ? this.data.serviceItem?.imageUrl : '',
      image: this.selectedFile,
      basePrice: val.basePrice,
      minimumPrice: val.minimumPrice,
      maximumPrice: val.maximumPrice,
      isBiddable: val.isBiddable,
      isTimeBased: val.isTimeBased,
      durationMinutes: Number(val.durationMinutes) || 0,
      warrantyDays: val.warrantyDays,
      requiresInspection: val.requiresInspection,
      isInstantBookable: val.isInstantBookable,
      isEmergencyAvailable: val.isEmergencyAvailable,
      displayOrder: val.displayOrder,
      isActive: val.isActive
    };
    
    if (this.isEditMode) {
      result.id = this.data.serviceItem!.id;
    }
    this.dialogRef.close(result);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
