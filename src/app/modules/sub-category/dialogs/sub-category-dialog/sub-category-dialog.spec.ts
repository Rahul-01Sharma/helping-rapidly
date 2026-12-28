import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { SubCategoryDialog } from './sub-category-dialog';
import { ServiceCategoryService } from '../../../../services/service-category.service';

describe('SubCategoryDialog', () => {
  const row = {
    id: 'sub-1', categoryId: 'parent-1', name: 'Electrical Repair', slug: 'electrical-repair',
    description: 'Repairs', iconUrl: '/icon.png', displayOrder: 0, isActive: false,
  };
  const categoryService = { getServiceCategoriesWithQuery: vi.fn() };
  const dialogRef = { close: vi.fn() };

  function create(data: object) {
    TestBed.configureTestingModule({ providers: [
      { provide: MAT_DIALOG_DATA, useValue: data },
      { provide: MatDialogRef, useValue: dialogRef },
      { provide: ServiceCategoryService, useValue: categoryService },
    ] });
    const dialog = TestBed.runInInjectionContext(() => new SubCategoryDialog());
    dialog.ngOnInit();
    return dialog;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    categoryService.getServiceCategoriesWithQuery.mockReturnValue(of({
      succeeded: true, data: { data: [{ id: 'parent-1', name: 'Inactive parent', isActive: false }] },
    }));
  });

  it('disables all fields and cannot submit in view mode', () => {
    const dialog = create({ subCategory: row, isViewMode: true });
    expect(dialog.subCategoryForm.disabled).toBe(true);
    expect(dialog.subCategoryForm.getRawValue()).toMatchObject({ name: row.name, isActive: false });
    dialog.onSubmit();
    expect(dialogRef.close).not.toHaveBeenCalled();
    dialog.onCancel();
    expect(dialogRef.close).toHaveBeenCalledWith(null);
  });

  it('includes inactive parents for existing records', () => {
    create({ subCategory: row });
    expect(categoryService.getServiceCategoriesWithQuery).toHaveBeenCalledWith({ pageNumber: 1, pageSize: 1000 });
  });

  it('continues to restrict new records to active parents', () => {
    create({});
    expect(categoryService.getServiceCategoriesWithQuery).toHaveBeenCalledWith({ pageNumber: 1, pageSize: 1000, isActive: true });
  });
});
