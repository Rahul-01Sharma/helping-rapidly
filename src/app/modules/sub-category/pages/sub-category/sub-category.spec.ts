import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { SubCategoryComponent } from './sub-category';
import { SubCategoryService } from '../../../../services/sub-category.service';
import { ToastService } from '../../../../services/toast.service';
import { SubCategoryDialog } from '../../dialogs/sub-category-dialog/sub-category-dialog';

describe('SubCategoryComponent', () => {
  const row = { id: 'sub-1', name: 'Electrical Repair', isActive: true };
  let component: SubCategoryComponent;
  const service = { getSubCategoriesWithQuery: vi.fn() };
  const dialog = { open: vi.fn() };
  const toast = { error: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    service.getSubCategoriesWithQuery.mockImplementation((query) => of({
      succeeded: true,
      data: { data: [row], totalCount: query.isActive === true ? 10 : query.isActive === false ? 1 : 11 },
    }));
    TestBed.configureTestingModule({ providers: [
      { provide: SubCategoryService, useValue: service },
      { provide: MatDialog, useValue: dialog },
      { provide: ToastService, useValue: toast },
    ] });
    component = TestBed.runInInjectionContext(() => new SubCategoryComponent());
  });

  it('opens the existing dialog in read-only mode for the selected row', () => {
    component.onView(row);
    expect(dialog.open).toHaveBeenCalledWith(SubCategoryDialog, expect.objectContaining({
      data: { subCategory: row, isViewMode: true },
    }));
  });

  it('uses server totals instead of counting the current page', async () => {
    await component.loadData();
    expect(component.data()).toHaveLength(1);
    expect(component.statCards.map(card => card.value)).toEqual([11, 10, 1]);
  });

  it('clears the card filter and resets pagination when clearing filters', () => {
    component.activeCard.set('Inactive');
    component.activeFilters.set({ status: 'inactive' });
    component.pageNumber.set(3);
    component.onResetFilters();
    expect(component.activeCard()).toBe('');
    expect(component.activeFilters()).toEqual({});
    expect(service.getSubCategoriesWithQuery.mock.calls[0][0]).toEqual({
      pageNumber: 1, pageSize: 10, stringSearch: '',
    });
  });

  it('clears a conflicting card selection when applying panel filters', () => {
    component.activeCard.set('Active');
    component.onApplyFilters({ status: 'inactive' });
    expect(component.activeCard()).toBe('');
    expect(service.getSubCategoriesWithQuery.mock.calls[0][0].isActive).toBe(false);
  });

  it('reports failed loads and releases loading indicators', async () => {
    service.getSubCategoriesWithQuery.mockReturnValue(throwError(() => new Error('Offline')));
    await component.loadData();
    expect(toast.error).toHaveBeenCalled();
    expect(component.isLoading()).toBe(false);
    expect(component.isCardLoading()).toBe(false);
  });
});
