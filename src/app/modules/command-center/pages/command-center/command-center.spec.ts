import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { CommandCenter } from './command-center';
import { ToastService } from '../../../../services/toast.service';
import { FilterPanel } from '../../../../shared/components/filter-panel/filter-panel';

describe('Command Center toasts and auto filters', () => {
  const rows = [
    { id: 'cc-1', region: 'North Zone', state: 'Delhi', status: 'Normal' },
    { id: 'cc-2', region: 'South Zone', state: 'Kerala', status: 'Critical' },
  ];
  const toast = { success: vi.fn(), error: vi.fn() };
  const dialog = { open: vi.fn() };
  let component: CommandCenter;
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('command_center_db', JSON.stringify(rows));
    TestBed.configureTestingModule({ providers: [
      { provide: ToastService, useValue: toast },
      { provide: MatDialog, useValue: dialog },
    ] });
    component = TestBed.runInInjectionContext(() => new CommandCenter());
    component.ngOnInit();
  });
  afterEach(() => { vi.restoreAllMocks(); localStorage.removeItem('command_center_db'); });

  it('uses the shared filter panel and applies selections without a button', () => {
    const fixture = TestBed.createComponent(CommandCenter);
    fixture.detectChanges();
    const panel = fixture.debugElement.query(By.directive(FilterPanel)).componentInstance as FilterPanel;
    panel.onFilterChange('region', 'South Zone');
    expect(fixture.componentInstance.data().map(item => item.id)).toEqual(['cc-2']);
    expect(fixture.nativeElement.textContent).not.toContain('Apply Filters');
    panel.onClearFilters();
    expect(fixture.componentInstance.data()).toHaveLength(2);
  });

  it('combines filters with search and resets pagination immediately', () => {
    component.pageNumber.set(3);
    component.applyFilters({ region: 'South Zone', state: ' KER ', status: 'Critical' });
    expect(component.pageNumber()).toBe(1);
    expect(component.data().map(item => item.id)).toEqual(['cc-2']);
    component.onSearch('Delhi');
    expect(component.data()).toHaveLength(0);
    component.resetFilters();
    expect(component.data().map(item => item.id)).toEqual(['cc-1']);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('shows a success toast after creating an operation', () => {
    dialog.open.mockReturnValue({ afterClosed: () => of({ action: 'save', data: { region: 'West Zone', state: 'Goa', status: 'Normal' } }) });
    component.onAdd();
    expect(JSON.parse(localStorage.getItem('command_center_db')!)).toHaveLength(3);
    expect(toast.success).toHaveBeenCalledWith('Operation created successfully.');
  });

  it('shows a success toast after updating an operation', () => {
    dialog.open.mockReturnValue({ afterClosed: () => of({ action: 'save', data: { state: 'Punjab' } }) });
    component.onEdit(rows[0]);
    expect(component.rawData[0].state).toBe('Punjab');
    expect(toast.success).toHaveBeenCalledWith('Operation updated successfully.');
  });

  it('shows a success toast after deleting an operation', () => {
    component.onDelete(rows[0]);
    expect(component.rawData.map(item => item.id)).toEqual(['cc-2']);
    expect(toast.success).toHaveBeenCalledWith('Operation deleted successfully.');
  });

  it('does not show success or change data if saving fails', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage full'); });
    component.onDelete(rows[0]);
    expect(component.rawData).toEqual(rows);
    expect(toast.error).toHaveBeenCalledWith('Unable to save changes. Please try again.');
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('does not notify or save when the dialog is cancelled', () => {
    dialog.open.mockReturnValue({ afterClosed: () => of(undefined) });
    component.onAdd();
    expect(component.rawData).toEqual(rows);
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
