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
import { SubCategory } from '../../../../models/sub-category.model';
import { ServiceCategoryService } from '../../../../services/service-category.service';
import { ServiceCategory } from '../../../../models/service-category.model';
import { APP_CONFIG } from '../../../../core/config/app.config';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

export interface SubCategoryDialogData {
  subCategory?: SubCategory;
  isViewMode?: boolean;
}

@Component({
  host: { '[class.detail-view]': 'isViewMode' },
  selector: 'app-sub-category-dialog',
  standalone: true,
  imports: [MultiselectTools, DetailHeader,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatCheckboxModule, MatSelectModule,
    FormsModule, ReactiveFormsModule,
  ],
  templateUrl: './sub-category-dialog.html',
  styleUrl: './sub-category-dialog.scss',
})
export class SubCategoryDialog implements OnInit {
  private fb = inject(FormBuilder);
  private categoryService = inject(ServiceCategoryService);
  private config = inject(APP_CONFIG);
  dialogRef = inject(MatDialogRef<SubCategoryDialog>);
  data: SubCategoryDialogData = inject(MAT_DIALOG_DATA);

  subCategoryForm!: FormGroup;
  isEditMode = false;
  isViewMode = false;
  selectedFile: File | null = null;
  previewUrl: string | null = null;
  fileError = '';
  imageRequiredError = false;
  
  categories = signal<ServiceCategory[]>([]);
  isLoadingCategories = signal(true);

  get previewParentName(): string {
    return this.categories().find(item => item.id === this.subCategoryForm.get('categoryId')?.value)?.name || 'Not available';
  }

  ngOnInit(): void {
    this.isViewMode = !!this.data?.isViewMode;
    this.isEditMode = !!this.data?.subCategory && !this.isViewMode;
    this.initForm();
    this.loadCategories();
    if ((this.isEditMode || this.isViewMode) && this.data?.subCategory?.iconUrl) {
      this.previewUrl = this.resolveImageUrl(this.data.subCategory.iconUrl);
    }
  }

  resolveImageUrl(url: string | null | undefined): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const apiBase = this.config.apiBaseUrl;
    const baseUrl = apiBase.replace(/\/api\/?$/, '');
    return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  private loadCategories(): void {
    // Fetching large number to get all categories for dropdown
    this.categoryService.getServiceCategoriesWithQuery({
      pageNumber: 1, pageSize: 1000,
      ...(this.data?.subCategory ? {} : { isActive: true }),
    }).subscribe({
      next: (res: any) => {
        if (res && res.succeeded) {
          this.categories.set(res.data?.data ?? []);
        }
        this.isLoadingCategories.set(false);
      },
      error: (err) => {
        console.error('Failed to load categories', err);
        this.isLoadingCategories.set(false);
      }
    });
  }

  private initForm(): void {
    this.subCategoryForm = this.fb.group({
      categoryId: [this.data?.subCategory?.categoryId || '', [Validators.required]],
      name: [this.data?.subCategory?.name || '', [Validators.required, Validators.maxLength(100)]],
      slug: [{ value: this.data?.subCategory?.slug || '', disabled: true }],
      description: [this.data?.subCategory?.description || '', [Validators.required, Validators.maxLength(500)]],
      iconUrl: [this.data?.subCategory?.iconUrl || ''],
      displayOrder: [this.data?.subCategory?.displayOrder || 0, [Validators.required, Validators.min(0)]],
      isActive: [this.data?.subCategory?.isActive !== false]
    });

    if (this.isViewMode) {
      this.subCategoryForm.disable();
    }

    this.subCategoryForm.get('name')?.valueChanges.subscribe(name => {
      if (name) {
        const slug = name.toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .trim();
        this.subCategoryForm.get('slug')?.setValue(slug, { emitEvent: false });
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
      this.subCategoryForm.patchValue({ iconUrl: file.name });
    }
  }

  onSubmit(): void {
    if (this.isViewMode || this.fileError || this.isLoadingCategories()) {
      return;
    }
    this.subCategoryForm.markAllAsTouched();
    if (!this.selectedFile && !this.previewUrl) {
      this.imageRequiredError = true;
    }
    if (this.subCategoryForm.invalid || this.imageRequiredError) {
      return;
    }
    const val = this.subCategoryForm.getRawValue();
    const result: any = {
      categoryId: val.categoryId,
      name: val.name,
      slug: val.slug,
      description: val.description,
      iconUrl: this.isEditMode ? this.data.subCategory?.iconUrl : '',
      icon: this.selectedFile,
      displayOrder: val.displayOrder,
      isActive: val.isActive
    };
    
    if (this.isEditMode) {
      result.id = this.data.subCategory!.id;
    }
    this.dialogRef.close(result);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
