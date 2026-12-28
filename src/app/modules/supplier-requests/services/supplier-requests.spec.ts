import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { APP_CONFIG } from '../../../core/config/app.config';
import { SupplierRequestsService } from './supplier-requests';

describe('SupplierRequests', () => {
  let service: SupplierRequestsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: APP_CONFIG, useValue: { apiBaseUrl: 'https://api.example.test/api' } },
    ] });
    service = TestBed.inject(SupplierRequestsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it.each([
    ['exportExcel', 'export-excel'],
    ['exportPdf', 'export-pdf'],
  ] as const)('%s posts every active filter in the body', (method, endpoint) => {
    const filters = { status: 0, stringSearch: 'BK-100 & Delhi' };
    const subscription = service[method](filters).subscribe();
    const request = http.expectOne(`https://api.example.test/api/WorkerProductRequest/${endpoint}`);
    expect(request.request.method).toBe('POST');
    expect(request.request.params.keys()).toEqual([]);
    expect(request.request.body).toEqual(filters);
    expect(request.request.responseType).toBe('blob');
    subscription.unsubscribe();
  });
});
