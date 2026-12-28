import { DetailHeader } from '../../../../shared/dialogs/detail-header';
import { Component, OnInit, inject, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { WorkerSkill } from '../../../../models/worker-skill.model';
import { ServiceCategory } from '../../../../models/service-category.model';
import { ServiceCategoryService } from '../../../../services/service-category.service';
import { MultiselectTools } from '../../../../shared/components/multiselect-tools';

export interface WorkerSkillDialogData {
  skill?: WorkerSkill;
  isViewMode?: boolean;
}

@Component({
  host: { '[class.detail-view]': 'isViewMode' },
  selector: 'app-worker-skill-dialog',
  standalone: true,
  imports: [MultiselectTools, DetailHeader,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    FormsModule, ReactiveFormsModule,
  ],
  templateUrl: './worker-skill-dialog.html',
  styleUrl: './worker-skill-dialog.scss',
})
export class WorkerSkillDialog implements OnInit {
  private fb = inject(FormBuilder);
  private serviceCategoryService = inject(ServiceCategoryService);
  private destroyRef = inject(DestroyRef);
  dialogRef = inject(MatDialogRef<WorkerSkillDialog>);
  data: WorkerSkillDialogData = inject(MAT_DIALOG_DATA);

  skillForm!: FormGroup;
  isEditMode = false;
  isViewMode = false;
  categories = signal<ServiceCategory[]>([]);
  isLoadingCategories = signal(false);
  categoriesError = signal(false);

  get categoryName(): string {
    return this.categories().find(category => category.id === this.data.skill?.serviceCategoryId)?.name
      || this.data.skill?.serviceCategoryName || 'Category unavailable';
  }

  get missingSelectedCategory(): boolean {
    const id = this.data.skill?.serviceCategoryId;
    return !!id && !this.categories().some(category => category.id === id);
  }

  ngOnInit(): void {
    this.isViewMode = !!this.data?.isViewMode;
    this.isEditMode = !!this.data?.skill && !this.isViewMode;
    this.initForm();
    this.loadCategories();
    
    if (this.isViewMode) {
      this.skillForm.disable();
    }
  }

  private initForm(): void {
    this.skillForm = this.fb.group({
      name: [this.data?.skill?.name || '', [Validators.required, Validators.maxLength(100)]],
      serviceCategoryId: [this.data?.skill?.serviceCategoryId || '', [Validators.required]],
    });
  }

  loadCategories(): void {
    if (this.isLoadingCategories()) return;
    this.isLoadingCategories.set(true);
    this.categoriesError.set(false);
    this.serviceCategoryService.getAllCategoryOptions().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.isLoadingCategories.set(false);
      },
      error: (err) => {
        console.error('Failed to load categories:', err);
        this.categoriesError.set(true);
        this.isLoadingCategories.set(false);
      }
    });
  }

  onSubmit(): void {
    if (this.isViewMode || this.skillForm.invalid || this.isLoadingCategories() || this.categoriesError()) {
      return;
    }
    const val = this.skillForm.value;
    const result: any = {
      name: val.name,
      serviceCategoryId: val.serviceCategoryId,
    };

    if (this.isEditMode) {
      result.id = this.data.skill!.id;
    }
    this.dialogRef.close(result);
  }

  onCancel(): void {
    this.dialogRef.close(null);
  }
}
