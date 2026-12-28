import { DetailHeader } from '../../../../shared/dialogs/detail-header';
import { Component, Inject, OnInit, signal, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSelectModule } from '@angular/material/select';
import { ServiceType } from '../../../../models/service-type.model';
import { SubCategoryService } from '../../../../services/sub-category.service';
import { SubCategory } from '../../../../models/sub-category.model';
import { APP_CONFIG } from '../../../../core/config/app.config';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

export interface ServiceTypeDialogData {
  serviceType?: ServiceType;
  isViewMode?: boolean;
}

@Component({
  host: { '[class.detail-view]': 'isViewMode' },
  selector: 'app-service-type-dialog',
  standalone: true,
  imports: [MultiselectTools, DetailHeader,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatCheckboxModule, MatSelectModule,
    FormsModule, ReactiveFormsModule,
  ],
  templateUrl: './service-type-dialog.html',
  styleUrl: './service-type-dialog.scss',
})
export class ServiceTypeDialog implements OnInit {
  private fb = inject(FormBuilder);
  private subCategoryService = inject(SubCategoryService);
  private config = inject(APP_CONFIG);
  dialogRef = inject(MatDialogRef<ServiceTypeDialog>);
  data: ServiceTypeDialogData = inject(MAT_DIALOG_DATA);

  serviceTypeForm!: FormGroup;
  isEditMode = false;
  isViewMode = false;
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  fileError = '';
  imageRequiredError = false;
  
  subCategories = signal<SubCategory[]>([]);
  isLoadingSubCategories = signal(true);

  get previewParentName(): string {
    return this.subCategories().find(item => item.id === this.serviceTypeForm.get('subCategoryId')?.value)?.name || 'Not available';
  }

  ngOnInit(): void {
    this.isViewMode = !!this.data?.isViewMode;
    this.isEditMode = !!this.data?.serviceType && !this.isViewMode;
    this.initForm();
    this.loadSubCategories();
    if ((this.isEditMode || this.isViewMode) && this.data?.serviceType?.imageUrl) {
      this.previewUrl = this.resolveImageUrl(this.data.serviceType.imageUrl);
    }
  }

  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const apiBase = this.config.apiBaseUrl;
    const baseUrl = apiBase.replace(/\/api\/?$/, '');
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  private loadSubCategories(): void {
    this.subCategoryService.getSubCategoriesWithQuery({ pageNumber: 1, pageSize: 1000, isActive: true }).subscribe({
      next: (res: any) => {
        if (res && res.succeeded) {
          this.subCategories.set(res.data.data);
        }
        this.isLoadingSubCategories.set(false);
      },
      error: (err) => {
        console.error('Failed to load sub categories', err);
        this.isLoadingSubCategories.set(false);
      }
    });
  }

  private initForm(): void {
    this.serviceTypeForm = this.fb.group({
      subCategoryId: [this.data?.serviceType?.subCategoryId || '', [Validators.required]],
      name: [this.data?.serviceType?.name || '', [Validators.required, Validators.maxLength(100)]],
      slug: [{ value: this.data?.serviceType?.slug || '', disabled: true }],
      description: [this.data?.serviceType?.description || '', [Validators.required, Validators.maxLength(500)]],
      imageUrl: [this.data?.serviceType?.imageUrl || ''],
      displayOrder: [this.data?.serviceType?.displayOrder || 0, [Validators.required, Validators.min(0)]],
      isActive: [this.data?.serviceType?.isActive !== false]
    });

    if (this.isViewMode) {
      this.serviceTypeForm.disable();
    }

    this.serviceTypeForm.get('name')?.valueChanges.subscribe(name => {
      if (name) {
        const slug = name.toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .trim();
        this.serviceTypeForm.get('slug')?.setValue(slug, { emitEvent: false });
      }
    });
  }

  onFileSelected(event: any): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.fileError = '';
      this.imageRequiredError = false;
      if (file.size > 5 * 1024 * 1024) {
        this.fileError = 'Image must be 5 MB or smaller.';
        this.selectedFile = null;
        input.value = '';
        return;
      }
      this.selectedFile = file;
      this.previewUrl = URL.createObjectURL(file);
      this.serviceTypeForm.patchValue({ imageUrl: file.name });
    }
  }

  onSubmit(): void {
    this.serviceTypeForm.markAllAsTouched();
    if (!this.selectedFile && !this.previewUrl) {
      this.imageRequiredError = true;
    }
    if (this.serviceTypeForm.invalid || this.imageRequiredError) {
      return;
    }
    const val = this.serviceTypeForm.getRawValue();
    const result: any = {
      subCategoryId: val.subCategoryId,
      name: val.name,
      slug: val.slug,
      description: val.description,
      imageUrl: this.isEditMode ? this.data.serviceType?.imageUrl : '',
      image: this.selectedFile,
      displayOrder: val.displayOrder,
      isActive: val.isActive
    };
    
    if (this.isEditMode) {
      result.id = this.data.serviceType!.id;
    }
    this.dialogRef.close(result);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
