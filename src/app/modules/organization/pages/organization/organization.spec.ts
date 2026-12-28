import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { OrganizationPage } from './organization';
import { OrganizationApiService } from '../../../../services/api-services';
import { ServiceZoneService } from '../../../../services/service-zone.service';
import { ToastService } from '../../../../services/toast.service';
import { ViewDialog } from '../../../../shared/dialogs/view-dialog/view-dialog';
import { OrgDialog } from '../../dialogs/org-dialog/org-dialog';
import { HttpService } from '../../../../core/api/http.service';
import { APP_CONFIG } from '../../../../core/config/app.config';

const filters = {
  clusterType: 0, isActive: false, parentClusterId: 'parent-1', serviceZoneId: 'zone-1',
  fromDate: '2026-08-31T18:30:00.000Z', toDate: '2026-09-01T18:30:00.000Z',
};

describe('Organization exports and View', () => {
  const service = {
    loadAll: vi.fn().mockResolvedValue(undefined), items: () => [], totalCount: () => 0,
    exportExcel: vi.fn(() => of(undefined)), exportPdf: vi.fn(() => of(undefined)),
    update: vi.fn(), create: vi.fn(),
  };
  const dialog = { open: vi.fn(() => ({ afterClosed: () => of(null) })) };
  let page: OrganizationPage;
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({ providers: [
      { provide: OrganizationApiService, useValue: service },
      { provide: ServiceZoneService, useValue: {} },
      { provide: MatDialog, useValue: dialog },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
    ] });
    page = TestBed.runInInjectionContext(() => new OrganizationPage());
  });

  it('sends all list filters to both exports, excluding only pagination', async () => {
    page.activeFilters.set(filters);
    page.searchQuery.set('Delhi');
    page.pageNumber.set(3);
    page.pageSize.set(20);
    await page.loadData();
    page.onExportPdf();
    page.onExportExcel();
    const { pageNumber, pageSize, ...listFilters } = service.loadAll.mock.lastCall![0];
    expect(pageNumber).toBe(3);
    expect(pageSize).toBe(20);
    expect(listFilters).toMatchObject({ ...filters, stringSearch: 'Delhi' });
    expect(service.exportPdf).toHaveBeenCalledWith(listFilters);
    expect(service.exportExcel).toHaveBeenCalledWith(listFilters);
  });

  it('applies the same stat-card override to the list and export', async () => {
    page.activeFilters.set({ clusterType: 2, isActive: false });
    page.activeFilter.set('Headquarters');
    await page.loadData();
    page.onExportExcel();
    expect(service.loadAll).toHaveBeenCalledWith(expect.objectContaining({ clusterType: 0, isActive: false }));
    expect(service.exportExcel).toHaveBeenCalledWith(expect.objectContaining({ clusterType: 0, isActive: false }));
    page.onResetFilters();
    expect(page.activeFilter()).toBeNull();
  });

  it('opens read-only details with names, without saving', () => {
    page.parentOrganizations.set([{ id: 'parent-1', name: 'Delhi NCR' }]);
    page.serviceZones.set([{ id: 'zone-1', name: 'Ghaziabad' }]);
    page.onView({ id: 'org-1', name: 'Northern sub-cluster', parentClusterId: 'parent-1', serviceZoneIds: ['zone-1'], clusterType: 2, isActive: false });
    expect(dialog.open).toHaveBeenCalledWith(ViewDialog, expect.objectContaining({ data: expect.objectContaining({
      values: { name: 'Northern sub-cluster', type: 'Sub-cluster', parent: 'Delhi NCR', zone: 'Ghaziabad', status: 'Inactive' },
    }) }));
    expect(service.update).not.toHaveBeenCalled();
    expect(service.create).not.toHaveBeenCalled();
  });

  it('keeps Edit connected to the editing dialog', () => {
    const org = { id: 'org-1', name: 'Delhi' };
    page.onEdit(org);
    expect(dialog.open).toHaveBeenCalledWith(OrgDialog, expect.objectContaining({ data: expect.objectContaining({ org }) }));
  });
});

describe('Organization export HTTP payloads', () => {
  let service: OrganizationApiService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(),
      { provide: HttpService, useValue: {} },
      { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api' } },
    ] });
    service = TestBed.inject(OrganizationApiService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it.each(['exportExcel', 'exportPdf'] as const)('%s includes all filters in the body and none in the URL', method => {
    const payload = { ...filters, stringSearch: 'Delhi' };
    const subscription = service[method](payload).subscribe();
    const request = http.expectOne(req => req.method === 'POST');
    expect(request.request.body).toEqual(payload);
    expect(request.request.params.keys()).toEqual([]);
    expect(request.request.urlWithParams).not.toContain('?');
    expect(request.request.params.has('pageSize')).toBe(false);
    subscription.unsubscribe();
  });
});
