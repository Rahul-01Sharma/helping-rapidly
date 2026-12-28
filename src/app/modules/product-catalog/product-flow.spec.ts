import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ProductCatalogService } from './services/product-catalog';
import { ProductList } from './pages/product-list';
import { APP_CONFIG } from '../../core/config/app.config';
import { ToastService } from '../../services/toast.service';

describe('Product API contracts', () => {
  let service: ProductCatalogService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(),
      { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api' } }
    ] });
    service = TestBed.inject(ProductCatalogService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('sends the ID in the update URL and the complete body', () => {
    const product = { id: 'product-1', name: 'AC Pipe', partNumber: 'AC 123', unitPrice: 0, isActive: false };
    service.updateProduct(product).subscribe();
    const request = http.expectOne(r => r.url.endsWith('/Product/update/product-1'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(product);
    request.flush({ succeeded: true });
  });
  it('rejects updates without an ID', () => {
    expect(() => service.updateProduct({ name: 'Pipe' })).toThrow('A product ID is required');
  });
  it.each(['exportExcel', 'exportPdf'] as const)('%s includes inactive and category in JSON, not URL parameters', method => {
    const filters = { isActive: false, serviceCategoryId: 'category-1', stringSearch: ' AC 123 ' };
    const subscription = service[method](filters).subscribe();
    const request = http.expectOne(r => r.url.includes('/Product/export-'));
    expect(request.request.method).toBe('POST');
    expect(request.request.params.keys()).toEqual([]);
    expect(request.request.body).toEqual({ ...filters, stringSearch: 'AC 123' });
    expect(request.request.responseType).toBe('blob');
    subscription.unsubscribe();
  });
  it('loads all pages even when the server caps page size', async () => {
    const result = service.getAllForFiltering();
    http.expectOne(r => r.url.endsWith('/Product/get-all')).flush({ succeeded: true, data: { data: [{ id: '1' }], totalCount: 2 } });
    await Promise.resolve();
    const second = http.expectOne(r => r.url.endsWith('/Product/get-all'));
    expect(second.request.body.pageNumber).toBe(2);
    second.flush({ succeeded: true, data: { data: [{ id: '2' }], totalCount: 2 } });
    expect((await result).map(p => p.id)).toEqual(['1', '2']);
  });
});

describe('Product filters', () => {
  let page: ProductList;
  let service: any;
  beforeEach(async () => {
    service = { getAllForFiltering: async () => [
      { id: '1', name: 'AC Pipe', partNumber: 'AC 123', serviceCategoryId: 'a', serviceCategoryName: 'AC Repair', isActive: true },
      { id: '2', name: 'Shampoo', partNumber: 'shmpo121', serviceCategoryId: 'b', serviceCategoryName: 'Electrical', isActive: false }
    ], exportExcel: vi.fn(() => of(undefined)), exportPdf: vi.fn(() => of(undefined)) };
    TestBed.configureTestingModule({ providers: [
      { provide: ProductCatalogService, useValue: service }, { provide: MatDialog, useValue: {} },
      { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api' } },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } }
    ] });
    page = TestBed.runInInjectionContext(() => new ProductList());
    await page.loadData();
  });
  it('combines status, category and search and exports the same selection', () => {
    page.onFilterApply({ isActive: false, serviceCategoryId: 'b' });
    page.onSearch(' shmpo121 ');
    expect(page.data().map(p => p.id)).toEqual(['2']);
    page.onExportExcel(); page.onExportPdf();
    const filters = { isActive: false, serviceCategoryId: 'b', stringSearch: 'shmpo121' };
    expect(service.exportExcel).toHaveBeenCalledWith(filters);
    expect(service.exportPdf).toHaveBeenCalledWith(filters);
  });
  it('clears filters without hidden card state and retains search', () => {
    page.onStatCardClick('Inactive');
    expect(page.activeFilters()).toEqual({ isActive: false });
    page.onFilterReset();
    expect(page.totalCount()).toBe(2);
    page.onSearch('AC 123');
    page.onFilterApply({ serviceCategoryId: 'b' });
    expect(page.totalCount()).toBe(0);
    page.onFilterReset();
    expect(page.totalCount()).toBe(1);
  });
});
