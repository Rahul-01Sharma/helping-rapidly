import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { ServiceComponent } from './service';
import { ServiceItemService } from '../../../../services/service.service';
import { ToastService } from '../../../../services/toast.service';
import { FilterPanel } from '../../../../shared/components/filter-panel/filter-panel';
import { ServiceTypeService } from '../../../../services/service-type.service';

describe('Services filters', () => {
  let component: ServiceComponent;
  const serviceTypes = { getServiceTypesWithQuery: vi.fn() };
  const service = {
    getServicesWithQuery: vi.fn(), exportExcel: vi.fn(), exportPdf: vi.fn(),
  };
  beforeEach(() => {
    vi.clearAllMocks();
    serviceTypes.getServiceTypesWithQuery.mockReset();
    service.getServicesWithQuery.mockReturnValue(of({ succeeded: true, data: { data: [], totalCount: 0 } }));
    service.exportExcel.mockReturnValue(of(undefined));
    service.exportPdf.mockReturnValue(of(undefined));
    TestBed.configureTestingModule({ providers: [
      { provide: ServiceItemService, useValue: service },
      { provide: ServiceTypeService, useValue: serviceTypes },
      { provide: MatDialog, useValue: {} },
      { provide: Router, useValue: {} },
      { provide: ToastService, useValue: { success: vi.fn() } },
    ] });
    component = TestBed.runInInjectionContext(() => new ServiceComponent());
  });

  it('loads all pages of types, sorts names and includes inactive types', async () => {
    serviceTypes.getServiceTypesWithQuery
      .mockReturnValueOnce(of({ succeeded: true, data: { data: [{ id: '2', name: 'Repair', isActive: false }], totalCount: 2, totalPages: 2 } }))
      .mockReturnValueOnce(of({ succeeded: true, data: { data: [{ id: '1', name: 'Installation', isActive: true }], totalCount: 2, totalPages: 2 } }));
    await component.loadServiceTypes();
    expect(serviceTypes.getServiceTypesWithQuery).toHaveBeenLastCalledWith({ pageNumber: 2, pageSize: 100 });
    expect(component.filterConfig.find(filter => filter.key === 'serviceTypeId')?.options).toEqual([
      { label: 'All service types', value: '' },
      { label: 'Installation', value: '1' },
      { label: 'Repair (Inactive)', value: '2' },
    ]);
    expect(component.isLoadingServiceTypes()).toBe(false);
  });

  it('allows retry after type loading fails', async () => {
    serviceTypes.getServiceTypesWithQuery.mockReturnValueOnce(of({ succeeded: false }));
    await component.loadServiceTypes();
    expect(component.serviceTypesError()).toBe(true);
    serviceTypes.getServiceTypesWithQuery.mockReturnValueOnce(of({ succeeded: true, data: { data: [], totalCount: 0 } }));
    await component.loadServiceTypes();
    expect(component.serviceTypesError()).toBe(false);
  });

  it('combines the selected type with other filters, pagination and both exports', () => {
    component.pageNumber.set(3);
    component.onApplyFilters({ serviceTypeId: 'type-1', status: 'Inactive', isInstantBookable: false });
    expect(component.pageNumber()).toBe(1);
    component.onSearch('repair');
    component.onPageChange({ pageIndex: 1, pageSize: 10, length: 20 });
    const expected = { serviceTypeId: 'type-1', isActive: false, isInstantBookable: false, stringSearch: 'repair' };
    expect(service.getServicesWithQuery).toHaveBeenLastCalledWith(expect.objectContaining({ ...expected, pageNumber: 2 }));
    component.onExportExcel();
    component.onExportPdf();
    expect(service.exportExcel).toHaveBeenLastCalledWith(expect.objectContaining(expected));
    expect(service.exportPdf).toHaveBeenLastCalledWith(expect.objectContaining(expected));
    component.onApplyFilters({ serviceTypeId: '' });
    expect(service.getServicesWithQuery.mock.lastCall![0]).not.toHaveProperty('serviceTypeId');
    component.onApplyFilters({ serviceTypeId: 'type-1' });
    component.onResetFilters();
    expect(service.getServicesWithQuery.mock.lastCall![0]).not.toHaveProperty('serviceTypeId');
  });

  it('offers All, Yes and No for each service flag', () => {
    for (const key of ['requiresInspection', 'isInstantBookable', 'isEmergencyAvailable']) {
      expect(component.filterConfig.find(filter => filter.key === key)?.options).toEqual([
        { label: 'All', value: '' }, { label: 'Yes', value: true }, { label: 'No', value: false },
      ]);
    }
  });

  it.each([true, false])('preserves boolean %s with status and search in list and exports', (value) => {
    component.searchQuery.set('AC');
    component.pageNumber.set(4);
    component.onApplyFilters({
      status: 'Active', requiresInspection: value, isInstantBookable: value, isEmergencyAvailable: value,
    });
    const expected = {
      stringSearch: 'AC', isActive: true,
      requiresInspection: value, isInstantBookable: value, isEmergencyAvailable: value,
    };
    expect(service.getServicesWithQuery).toHaveBeenLastCalledWith(expect.objectContaining({
      ...expected, pageNumber: 1, pageSize: 10,
    }));
    component.onExportExcel();
    component.onExportPdf();
    expect(service.exportExcel).toHaveBeenLastCalledWith(expect.objectContaining(expected));
    expect(service.exportPdf).toHaveBeenLastCalledWith(expect.objectContaining(expected));
  });

  it('omits All and cleared boolean filters rather than sending false', () => {
    component.onApplyFilters({ requiresInspection: '', isInstantBookable: null });
    const query = service.getServicesWithQuery.mock.lastCall![0];
    expect(query).not.toHaveProperty('requiresInspection');
    expect(query).not.toHaveProperty('isInstantBookable');
    expect(query).not.toHaveProperty('isEmergencyAvailable');
  });

  it('retains flags across pagination and search', () => {
    component.onApplyFilters({ requiresInspection: false, isEmergencyAvailable: true });
    component.onPageChange({ pageIndex: 2, pageSize: 20, length: 60 });
    expect(service.getServicesWithQuery).toHaveBeenLastCalledWith(expect.objectContaining({
      pageNumber: 3, pageSize: 20, requiresInspection: false, isEmergencyAvailable: true,
    }));
    component.onSearch('repair');
    expect(service.getServicesWithQuery).toHaveBeenLastCalledWith(expect.objectContaining({
      pageNumber: 1, stringSearch: 'repair', requiresInspection: false, isEmergencyAvailable: true,
    }));
  });

  it('clears all filters including the status card selection', () => {
    component.activeCard.set('Inactive');
    component.onApplyFilters({ status: 'Inactive', requiresInspection: false });
    component.pageNumber.set(3);
    component.onResetFilters();
    expect(component.activeFilters()).toEqual({});
    expect(component.activeCard()).toBe('');
    const query = service.getServicesWithQuery.mock.lastCall![0];
    expect(query.pageNumber).toBe(1);
    expect(query.isActive).toBeUndefined();
    expect(query.requiresInspection).toBeUndefined();
  });

  it('status cards preserve feature filters and synchronize the panel', async () => {
    component.onApplyFilters({ status: 'Inactive', isInstantBookable: false });
    await component.onStatCardClick('Active');
    expect(component.activeFilters()).toEqual({ status: 'Active', isInstantBookable: false });
    expect(service.getServicesWithQuery).toHaveBeenLastCalledWith(expect.objectContaining({
      isActive: true, isInstantBookable: false,
    }));
  });

  it('keeps boolean flags out of the advanced panel', () => {
    const fixture = TestBed.createComponent(FilterPanel);
    fixture.componentRef.setInput('config', component.filterConfig);
    fixture.componentRef.setInput('activeFilters', { requiresInspection: false, isInstantBookable: true });
    fixture.detectChanges();
    const panel = fixture.componentInstance;
    expect(panel.panelConfig().map(filter => filter.key)).toEqual(['serviceTypeId']);
    expect(panel.getActiveFilterEntries()).toEqual([]);
    const apply = vi.fn();
    panel.apply.subscribe(apply);
    panel.onRemoveFilter('requiresInspection');
    expect(apply).toHaveBeenCalledWith({ isInstantBookable: true });
  });
});
