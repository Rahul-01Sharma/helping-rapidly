import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { Subject, of } from 'rxjs';
import { SupplierRequestDialog } from './dialogs/supplier-request-dialog';
import { SupplierRequestsList } from './pages/supplier-requests-list';
import { SupplierRequestsService } from './services/supplier-requests';
import { ToastService } from '../../services/toast.service';

describe('Supplier request review flow', () => {
  let response: Subject<any>;
  let service: any;
  let dialogRef: any;
  let toast: any;
  let data: any;
  beforeEach(() => {
    response = new Subject();
    service = { updateRequestStatus: vi.fn(() => response) };
    dialogRef = { close: vi.fn(), disableClose: false };
    toast = { success: vi.fn(), error: vi.fn() };
    data = { readOnly: false, request: { id: 'request-1', status: 0, items: [], createdOn: new Date(), workerName: 'Worker' } };
    TestBed.configureTestingModule({ providers: [
      { provide: SupplierRequestsService, useValue: service },
      { provide: MatDialogRef, useValue: dialogRef },
      { provide: MAT_DIALOG_DATA, useValue: data },
      { provide: ToastService, useValue: toast }
    ] });
  });
  function create() {
    const fixture = TestBed.createComponent(SupplierRequestDialog);
    fixture.detectChanges();
    return fixture;
  }
  it('renders read-only details with no mutation actions', () => {
    data.readOnly = true;
    const fixture = create();
    expect(fixture.nativeElement.textContent).toContain('Product Request Details');
    expect(fixture.nativeElement.textContent).not.toContain('Accept Request');
    fixture.componentInstance.onAccept();
    fixture.componentInstance.onReject();
    expect(service.updateRequestStatus).not.toHaveBeenCalled();
  });
  it.each([['onAccept', 1], ['onReject', 2]] as const)('submits %s once and closes only on success', (method, status) => {
    const component = create().componentInstance;
    component[method]();
    component[method]();
    component.onCancel();
    expect(service.updateRequestStatus).toHaveBeenCalledExactlyOnceWith('request-1', status);
    expect(dialogRef.close).not.toHaveBeenCalled();
    response.next({ succeeded: true });
    response.complete();
    expect(dialogRef.close).toHaveBeenCalledWith({ updated: true });
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(component.saving()).toBe(false);
  });
  it('keeps denied requests open without a duplicate toast or repeated submission', () => {
    const component = create().componentInstance;
    component.onAccept();
    response.error({ status: 403 });
    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(component.errorMessage()).toContain('not authorized');
    expect(component.request.status).toBe(0);
    expect(component.saving()).toBe(false);
    expect(dialogRef.disableClose).toBe(false);
    component.onReject();
    expect(service.updateRequestStatus).toHaveBeenCalledTimes(1);
  });
  it('keeps unsuccessful responses open and shows the API message', () => {
    const component = create().componentInstance;
    component.onReject();
    response.next({ succeeded: false, messages: ['Request already processed'] });
    response.complete();
    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(component.errorMessage()).toBe('Request already processed');
    expect(component.saving()).toBe(false);
  });
  it('does not update an already processed request', () => {
    data.request.status = 1;
    const component = create().componentInstance;
    component.onReject();
    expect(service.updateRequestStatus).not.toHaveBeenCalled();
  });
  it('opens separate View and Edit modes and refreshes only after success', () => {
    const open = vi.fn((_component: any, _config: any) => ({ afterClosed: () => of({ updated: true }) }));
    TestBed.overrideProvider(MatDialog, { useValue: { open } });
    const page = TestBed.runInInjectionContext(() => new SupplierRequestsList());
    const load = vi.spyOn(page, 'loadData').mockImplementation(() => {});
    vi.spyOn(page, 'loadStats').mockImplementation(() => {});
    page.onView(data.request);
    expect(open.mock.calls[0][1].data.readOnly).toBe(true);
    expect(load).not.toHaveBeenCalled();
    page.onEdit(data.request);
    expect(open.mock.calls[1][1].data.readOnly).toBe(false);
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe('Supplier request filters', () => {
  let page: SupplierRequestsList;
  let getAllRequests: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    getAllRequests = vi.fn(() => of({ succeeded: true, data: { data: [], totalCount: 0 } }));
    TestBed.configureTestingModule({ providers: [
      { provide: SupplierRequestsService, useValue: {
        getAllRequests,
        exportExcel: vi.fn(() => of(undefined)),
        exportPdf: vi.fn(() => of(undefined)),
      } },
      { provide: MatDialog, useValue: {} },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
    ] });
    page = TestBed.runInInjectionContext(() => new SupplierRequestsList());
  });
  it('applies Pending immediately as numeric zero and resets the page', () => {
    page.pageNumber.set(3);
    page.onFilterApply({ status: 0 });
    expect(page.pageNumber()).toBe(1);
    expect(page.activeFilters()).toEqual({ status: 0 });
    expect(getAllRequests).toHaveBeenLastCalledWith(1, 10, 0, '');
  });
  it('combines search, status and server pagination', () => {
    page.onSearch(' BK-20260829093514451 ');
    page.onFilterApply({ status: 1 });
    page.onPageChange({ pageIndex: 1, pageSize: 20, length: 30 });
    expect(getAllRequests).toHaveBeenLastCalledWith(2, 20, 1, 'BK-20260829093514451');
    page.onSearch('Dheeraj');
    expect(getAllRequests).toHaveBeenLastCalledWith(1, 20, 1, 'Dheeraj');
  });
  it('removes status without silently clearing the separate search', () => {
    page.onSearch('Dheeraj');
    page.onFilterApply({ status: 2 });
    page.onFilterApply({}); // removable chip
    expect(getAllRequests).toHaveBeenLastCalledWith(1, 10, undefined, 'Dheeraj');
    page.onFilterApply({ status: 0 });
    page.onFilterReset();
    expect(page.activeFilters()).toEqual({});
    expect(getAllRequests).toHaveBeenLastCalledWith(1, 10, undefined, 'Dheeraj');
    page.onSearch('');
    expect(getAllRequests).toHaveBeenLastCalledWith(1, 10, undefined, '');
  });
  it('cancels stale responses when filters change quickly', () => {
    const first = new Subject<any>();
    const latest = new Subject<any>();
    getAllRequests.mockReturnValueOnce(first).mockReturnValueOnce(latest);
    page.onFilterApply({ status: 1 });
    page.onFilterApply({ status: 2 });
    latest.next({ succeeded: true, data: { data: [{ id: 'latest' }], totalCount: 1 } });
    first.next({ succeeded: true, data: { data: [{ id: 'stale' }], totalCount: 1 } });
    expect(page.data()).toEqual([{ id: 'latest' }]);
    expect(page.isLoading()).toBe(false);
  });

  it('exports the complete active filter set and trims the search', () => {
    const supplierService = TestBed.inject(SupplierRequestsService) as any;
    page.activeFilters.set({ status: 0 });
    page.searchTerm.set(' BK-100 ');
    page.onExportExcel();
    page.onExportPdf();
    expect(supplierService.exportExcel).toHaveBeenCalledWith({ status: 0, stringSearch: 'BK-100' });
    expect(supplierService.exportPdf).toHaveBeenCalledWith({ status: 0, stringSearch: 'BK-100' });
  });
});
