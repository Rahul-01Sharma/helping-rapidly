import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { SupplierManagement } from './supplier-management';
import { SupplierService } from '../../../../services/api-services';
import { ToastService } from '../../../../services/toast.service';
import { HttpService } from '../../../../core/api/http.service';
import { provideHttpClient } from '@angular/common/http';
import { APP_CONFIG } from '../../../../core/config/app.config';
import { ViewDialog } from '../../../../shared/dialogs/view-dialog/view-dialog';

describe('Supplier filters and exports', () => {
  let page: SupplierManagement;
  let service: any;
  let open: ReturnType<typeof vi.fn>;
  const rows = Array.from({ length: 12 }, (_, i) => ({
    id: String(i), companyName: i === 11 ? 'Justhome' : 'VMT', firstName: 'Jitendra',
    isActive: i !== 11, isVerified: false, gstVerified: i === 0, rating: 0
  }));
  beforeEach(async () => {
    open = vi.fn();
    service = { getAllForFiltering: vi.fn(async () => rows), exportExcel: vi.fn(() => of(undefined)), exportPdf: vi.fn(() => of(undefined)) };
    TestBed.configureTestingModule({ providers: [
      { provide: SupplierService, useValue: service }, { provide: MatDialog, useValue: { open } },
      { provide: ToastService, useValue: { error: vi.fn() } }
    ] });
    page = TestBed.runInInjectionContext(() => new SupplierManagement());
    await page.loadData();
  });
  it('uses response-backed filters and removes fictional columns and statistics', () => {
    expect(page.filterConfig.map(f => f.key)).toEqual(['isActive', 'isVerified', 'gstVerified']);
    expect(page.columns.some(c => ['category', 'orders', 'amount'].includes(c.columnDef))).toBe(false);
    expect(page.statCards.map(c => c.value)).toEqual([12, 11, 0, 1]);
  });
  it('opens a read-only supplier view with meaningful values and no internal IDs', () => {
    const supplier = { ...rows[11], lastName: 'Singh', email: 'jitendra@gmail.com', gstNumber: '', createdOn: '2026-09-02T12:47:30Z', lastModifiedOn: null };
    page.onView(supplier);
    expect(open).toHaveBeenCalledWith(ViewDialog, expect.objectContaining({ width: '760px' }));
    const data = open.mock.calls[0][1].data;
    expect(data.title).toBe('Supplier Details');
    expect(data.values).toMatchObject({ companyName: 'Justhome', contactPersonName: 'Jitendra Singh',
      status: 'Inactive', isVerified: 'Not verified', gstVerified: 'Not verified', rating: 0,
      gstNumber: 'Not provided', lastModifiedOn: null });
    expect(data.fields.some((field: any) => /id$/i.test(field.key))).toBe(false);
    expect(supplier.isActive).toBe(false);
  });
  it('handles missing values and invalid dates in the view', () => {
    page.onView({ createdOn: 'invalid' });
    const values = open.mock.calls[0][1].data.values;
    expect(values).toMatchObject({ companyName: 'Not provided', status: 'Not provided', createdOn: null });
  });
  it('applies false filters and search before pagination', () => {
    page.onPageChange({ pageIndex: 1, pageSize: 10, length: 12 });
    page.onFilterApply({ isActive: false, isVerified: false, gstVerified: false });
    page.onSearch(' Justhome ');
    expect(page.pageNumber()).toBe(1);
    expect(page.data().map(s => s.id)).toEqual(['11']);
    expect(page.totalCount()).toBe(1);
  });
  it('sends the same active filters and search to both export endpoints', () => {
    page.onFilterApply({ isActive: false, isVerified: false, gstVerified: false });
    page.onSearch(' Justhome ');
    page.onExportExcel();
    page.onExportPdf();
    const filters = { isActive: false, isVerified: false, gstVerified: false, stringSearch: 'Justhome' };
    expect(service.exportExcel).toHaveBeenCalledWith(filters);
    expect(service.exportPdf).toHaveBeenCalledWith(filters);
    expect(page.isExportingExcel()).toBe(false);
    expect(page.isExportingPdf()).toBe(false);
  });
  it('synchronizes card filters, clear all and export without hidden filters', () => {
    page.onStatCardClick('Active');
    expect(page.activeFilters()).toEqual({ isActive: true });
    page.onFilterApply({ isActive: false });
    expect(page.selectedCard()).toBe('');
    page.onFilterReset();
    page.onExportPdf();
    expect(page.totalCount()).toBe(12);
    expect(service.exportPdf).toHaveBeenCalledWith({ stringSearch: '' });
  });
});

describe('Complete supplier pagination', () => {
  it('loads every page instead of assuming the server returns 10000 rows', async () => {
    const postPagedData = vi.fn()
      .mockResolvedValueOnce({ data: [{ id: 'a' }], totalCount: 2 })
      .mockResolvedValueOnce({ data: [{ id: 'b' }], totalCount: 2 });
    TestBed.configureTestingModule({ providers: [provideHttpClient(),
      { provide: HttpService, useValue: { postPagedData } },
      { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api' } }
    ] });
    const service = TestBed.inject(SupplierService);
    expect((await service.getAllForFiltering()).map(s => s.id)).toEqual(['a', 'b']);
    expect(postPagedData.mock.calls.map(call => call[1].pageNumber)).toEqual([1, 2]);
  });
});
