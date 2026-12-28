import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { WorkerApiService, SupplierService, InventoryService, FinanceService, OrganizationApiService } from './api-services';
import { BookingApiService } from './booking-api.service';
import { CustomerApiService } from './customer-api.service';
import { ServiceCategoryService } from './service-category.service';
import { ServiceTypeService } from './service-type.service';
import { SubCategoryService } from './sub-category.service';
import { ServiceItemService } from './service.service';
import { WorkerSkillService } from './worker-skill.service';
import { UserService } from './user.service';
import { EmployeeProfileService } from './employee-profile.service';
import { APP_CONFIG } from '../core/config/app.config';
import { HttpService } from '../core/api/http.service';

const services = [WorkerApiService, SupplierService, InventoryService, FinanceService,
  OrganizationApiService, BookingApiService, CustomerApiService, ServiceCategoryService,
  ServiceTypeService, SubCategoryService, ServiceItemService, WorkerSkillService, UserService,
  EmployeeProfileService];

describe('POST exports keep filters out of URLs', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(),
      { provide: HttpService, useValue: {} },
      { provide: APP_CONFIG, useValue: { apiBaseUrl: 'https://api.example.test/api' } },
    ] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  for (const Service of services) {
    for (const method of ['exportExcel', 'exportPdf'] as const) {
      it(`${Service.name}.${method} uses a clean URL and retains filters`, () => {
        const service: any = TestBed.inject(Service as any);
        const filters = { stringSearch: 'Delhi & NCR', isActive: false, clusterType: 0,
          parentClusterId: 'parent-1', serviceZoneId: 'zone-1',
          fromDate: '2026-09-01T00:00:00.000Z', toDate: '2026-09-02T00:00:00.000Z' };
        const subscription = service[method](filters).subscribe();
        const request = http.expectOne(req => req.method === 'POST');
        expect(request.request.urlWithParams).not.toContain('?');
        expect(request.request.params.keys()).toEqual([]);
        expect(request.request.body).toMatchObject(filters);
        expect(request.request.responseType).toBe('blob');
        subscription.unsubscribe();
      });
    }
  }
});
