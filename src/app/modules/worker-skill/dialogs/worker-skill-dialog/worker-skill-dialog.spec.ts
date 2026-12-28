import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subject, firstValueFrom, of } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { WorkerSkillDialog } from './worker-skill-dialog';
import { ServiceCategoryService } from '../../../../services/service-category.service';
import { ServiceCategory } from '../../../../models/service-category.model';

describe('Worker skill category selection', () => {
  const skill = { id: 'skill-1', name: 'AC Technician', serviceCategoryId: 'cat-1', serviceCategoryName: 'AC Repair' };
  const category = { id: 'cat-1', name: 'AC Repair', isActive: false } as ServiceCategory;
  let result: Subject<ServiceCategory[]>;
  const close = vi.fn();
  function render(isViewMode = false) {
    result = new Subject();
    TestBed.configureTestingModule({ providers: [
      { provide: MAT_DIALOG_DATA, useValue: { skill, isViewMode } },
      { provide: MatDialogRef, useValue: { close } },
      { provide: ServiceCategoryService, useValue: { getAllCategoryOptions: () => result } },
    ] });
    const fixture = TestBed.createComponent(WorkerSkillDialog);
    fixture.detectChanges();
    return fixture;
  }
  beforeEach(() => close.mockClear());

  it('preserves the selected ID while loading and shows its label without clicking', async () => {
    const fixture = render();
    await fixture.whenStable();
    expect(fixture.componentInstance.skillForm.get('serviceCategoryId')?.value).toBe('cat-1');
    result.next([{ ...category, name: 'AC & Appliance Repair' }]);
    result.complete();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('mat-select').textContent).toContain('AC & Appliance Repair');
    expect(fixture.nativeElement.querySelector('mat-select').textContent).toContain('(Inactive)');
    expect(fixture.componentInstance.skillForm.get('serviceCategoryId')?.value).toBe('cat-1');
  });

  it('shows readable view details immediately, without a disabled dropdown', () => {
    const fixture = render(true);
    expect(fixture.nativeElement.textContent).toContain('AC Technician');
    expect(fixture.nativeElement.textContent).toContain('AC Repair');
    expect(fixture.nativeElement.textContent).not.toContain('skill-1');
    expect(fixture.nativeElement.textContent).not.toContain('cat-1');
    expect(fixture.nativeElement.querySelector('mat-select')).toBeNull();
    fixture.componentInstance.onSubmit();
    expect(close).not.toHaveBeenCalled();
  });

  it('preserves a previously assigned category absent from the lookup', async () => {
    const fixture = render();
    result.next([]);
    result.complete();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('mat-select').textContent).toContain('AC Repair');
    fixture.componentInstance.onSubmit();
    expect(close).toHaveBeenCalledWith({ id: 'skill-1', name: 'AC Technician', serviceCategoryId: 'cat-1' });
  });

  it('blocks saving while loading or after a failed lookup', async () => {
    const fixture = render();
    fixture.componentInstance.onSubmit();
    expect(close).not.toHaveBeenCalled();
    result.error(new Error('Offline'));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Retry');
    fixture.componentInstance.onSubmit();
    expect(close).not.toHaveBeenCalled();
  });
});

describe('Complete category options', () => {
  it('follows pagination and keeps inactive categories', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient()] });
    const service = TestBed.inject(ServiceCategoryService);
    const query = vi.spyOn(service, 'getServiceCategoriesWithQuery');
    query.mockReturnValueOnce(of({ succeeded: true, messages: [], data: {
      data: [{ id: '2', name: 'Electrical', isActive: false }], totalCount: 2, totalPages: 2,
    } } as any));
    query.mockReturnValueOnce(of({ succeeded: true, messages: [], data: {
      data: [{ id: '1', name: 'AC Repair', isActive: true }], totalCount: 2, totalPages: 2,
    } } as any));
    const categories = await firstValueFrom(service.getAllCategoryOptions());
    expect(categories.map(category => category.id)).toEqual(['1', '2']);
    expect(query).toHaveBeenNthCalledWith(1, { pageNumber: 1, pageSize: 100 });
    expect(query).toHaveBeenNthCalledWith(2, { pageNumber: 2, pageSize: 100 });
  });
});
