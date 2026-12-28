import { DetailHeader } from '../../../../shared/dialogs/detail-header';
import { Component, Inject, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ServiceCategory } from '../../../../models/service-category.model';
import { APP_CONFIG } from '../../../../core/config/app.config';

export interface ServiceCategoryDialogData {
  category?: ServiceCategory;
  isViewMode?: boolean;
}

@Component({
  host: { '[class.detail-view]': 'isViewMode' },
  selector: 'app-service-category-dialog',
  standalone: true,
  imports: [DetailHeader,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    FormsModule,
    ReactiveFormsModule,
  ],
  templateUrl: './service-category-dialog.html',
  styleUrl: './service-category-dialog.scss',
})
export class ServiceCategoryDialog implements OnInit {
  private fb = inject(FormBuilder);
  private config = inject(APP_CONFIG);

  dialogRef = inject(MatDialogRef<ServiceCategoryDialog>);
  data: ServiceCategoryDialogData = inject(MAT_DIALOG_DATA);

  categoryForm!: FormGroup;
  isEditMode = false;
  isViewMode = false;
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  fileError = '';
  imageRequiredError = false;

  ngOnInit(): void {
    this.isEditMode = !!this.data?.category && !this.data?.isViewMode;
    this.isViewMode = !!this.data?.isViewMode;
    this.initForm();
    if (this.isViewMode) {
      this.categoryForm.disable();
    }
    
    // Set preview URL for both Edit and View modes
    if ((this.isEditMode || this.isViewMode) && this.data?.category?.iconUrl) {
      this.previewUrl = this.resolveImageUrl(this.data.category.iconUrl);
    }
  }

  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) return url;
    const apiBase = this.config.apiBaseUrl;
    const baseUrl = apiBase.replace(/\/api\/?$/, '');
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  private initForm(): void {
    this.categoryForm = this.fb.group({
      name: [this.data?.category?.name || '', [Validators.required, Validators.maxLength(100)]],
      slug: [{ value: this.data?.category?.slug || '', disabled: true }],
      description: [
        this.data?.category?.description || '',
        [Validators.required, Validators.maxLength(500)],
      ],
      iconUrl: [this.data?.category?.iconUrl || ''],
      displayOrder: [
        this.data?.category?.displayOrder || 0,
        [Validators.required, Validators.min(0)],
      ],
      isActive: [this.data?.category?.isActive !== false],
    });

    this.categoryForm.get('name')?.valueChanges.subscribe((name) => {
      if (name) {
        const slug = name
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .trim();
        this.categoryForm.get('slug')?.setValue(slug, { emitEvent: false });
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
      this.categoryForm.patchValue({ iconUrl: file.name });
    }
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      return;
    }
    if (!this.selectedFile && !this.previewUrl) {
      this.imageRequiredError = true;
      return;
    }
    const val = this.categoryForm.getRawValue();
    const result: any = {
      name: val.name,
      slug: val.slug,
      description: val.description,
      iconUrl: this.isEditMode ? this.data.category?.iconUrl : '',
      icon: this.selectedFile,
      displayOrder: val.displayOrder,
      isActive: val.isActive,
    };

    if (this.isEditMode) {
      result.id = this.data.category!.id;
    }

    this.dialogRef.close(result);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
