import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ServiceItemService } from './service.service';
import { APP_CONFIG } from '../core/config/app.config';

describe('Service boolean export filters', () => {
  let service: ServiceItemService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(),
      { provide: APP_CONFIG, useValue: { apiBaseUrl: '/api' } },
    ] });
    service = TestBed.inject(ServiceItemService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it.each(['exportExcel', 'exportPdf'] as const)('%s sends filters only in the body', (method) => {
    const filters = { requiresInspection: false, isInstantBookable: true, isEmergencyAvailable: false, serviceTypeId: 'type-1' };
    const subscription = service[method](filters).subscribe();
    const request = http.expectOne(req => req.method === 'POST');
    expect(request.request.body).toEqual(filters);
    expect(request.request.params.keys()).toEqual([]);
    expect(request.request.urlWithParams).not.toContain('?');
    subscription.unsubscribe();
  });

  it('omits unselected flags from export parameters', () => {
    const subscription = service.exportExcel().subscribe();
    const request = http.expectOne(req => req.method === 'POST');
    expect(request.request.params.keys()).toEqual([]);
    subscription.unsubscribe();
  });
});
