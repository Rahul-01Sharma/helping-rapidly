import { ServiceZoneCoordinate } from '../models/service-zone.model';
import { FinanceDashboard } from '../models/finance-dashboard.model';
import { matchesStatus, statusValues, mapStatus } from '../shared/utils/status-filter.util';
import { Injectable, inject } from '@angular/core';
import { BaseCrudService } from '../core/api/base-crud.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';
import { HttpService } from '../core/api/http.service';
import { Observable, firstValueFrom } from 'rxjs';
import { downloadBlob } from '../shared/utils/file-download.util';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { APP_CONFIG } from '../core/config/app.config';

export interface workerFilters {
  stringSearch?: string;
  gender?: number;
  referredByworkerId?: string;
  /** Legacy user-management export field. */
  status?: string;
  onboardingStatus?: number | number[];
  emailStatus?: string | string[];
  serviceZoneId?: string;
  statCard?: string;
}
export interface FinanceFilters {
  pageSize?: number;
  pageNumber?: number;
  stringSearch?: string;
  paymentMethod?: number | number[];
  bookingId?: string;
  status?: string | number | (string | number)[];
  category?: string | string[];
  type?: string;
  startDate?: string;
  endDate?: string;
  sortColumn?: string;
  sortOrder?: string;
  parentOrgnication?: string;
  isActive?: boolean;
}

// ASSUMED: Worker API endpoints
@Injectable({ providedIn: 'root' })
export class WorkerApiService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.WORKER.GET_ALL,
    create: API_ENDPOINTS.WORKER.CREATE,
    update: (id: string) => API_ENDPOINTS.WORKER.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.WORKER.GET_BY_ID(id),
    delete: (id: string) => API_ENDPOINTS.WORKER.DELETE(id),
  };

  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);

  async assignZone(workerId: string, zoneId: string) {
    return this.http.postData(API_ENDPOINTS.WORKER.ASSIGN_ZONE, { workerId, zoneId });
  }
  async getWorkerZones(workerId: string) {
    return this.http.getData<any>(API_ENDPOINTS.WORKER.GET_ZONES(workerId));
  }


  exportExcel(filters: workerFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.WORKER.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `workers_${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: workerFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.WORKER.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `workers_${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}

// ASSUMED: Location API endpoints
@Injectable({ providedIn: 'root' })
export class LocationApiService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.LOCATION.GET_ALL,
    create: API_ENDPOINTS.LOCATION.CREATE,
    update: (id: string) => API_ENDPOINTS.LOCATION.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.LOCATION.GET_BY_ID(id),
  };

  async getHierarchy() {
    return this.http.getData<any>(API_ENDPOINTS.LOCATION.HIERARCHY);
  }
}

// ASSUMED: Lead / CRM API endpoints
@Injectable({ providedIn: 'root' })
export class LeadService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.LEAD.GET_ALL,
    create: API_ENDPOINTS.LEAD.CREATE,
    update: (id: string) => API_ENDPOINTS.LEAD.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.LEAD.GET_BY_ID(id),
    delete: (id: string) => API_ENDPOINTS.LEAD.DELETE(id),
  };

  async convertLead(id: string) {
    return this.http.postData(API_ENDPOINTS.LEAD.CONVERT(id), {});
  }
}

export interface SupplierFilters {
  isActive?: boolean;
  isVerified?: boolean;
  gstVerified?: boolean;
  stringSearch?: string;
  CompanyName?: string;
  FirstName?: string;
  LastName?: string;
  ContactPersonName?: string;
  email?: string;
  fromDate?: string;
  toDate?: string;
}
// ASSUMED: Supplier API endpoints
@Injectable({ providedIn: 'root' })
export class SupplierService extends BaseCrudService<any> {
  async getAllForFiltering(): Promise<any[]> {
    const suppliers = new Map<string, any>();
    let pageNumber = 1;
    while (true) {
      const page = await this.http.postPagedData<any, any>(API_ENDPOINTS.SUPPLIER.GET_ALL, {
        pageNumber, pageSize: 100, stringSearch: '', sortColumn: 'CreatedOn', sortOrder: 'desc'
      });
      const previousSize = suppliers.size;
      for (const supplier of page.data) suppliers.set(supplier.id, supplier);
      if (suppliers.size >= page.totalCount) return [...suppliers.values()];
      if (suppliers.size === previousSize) throw new Error('Incomplete supplier response');
      pageNumber++;
    }
  }
  protected endpoints = {
    getAll: API_ENDPOINTS.SUPPLIER.GET_ALL,
    create: API_ENDPOINTS.SUPPLIER.CREATE,
    update: (id: string) => API_ENDPOINTS.SUPPLIER.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.SUPPLIER.GET_BY_ID(id),
    delete: (id: string) => API_ENDPOINTS.SUPPLIER.DELETE(id),
  };

  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);


  exportExcel(filters: SupplierFilters): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SUPPLIER.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Suppliers_${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: SupplierFilters): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SUPPLIER.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Suppliers_${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}

// ASSUMED: Warehouse API endpoints
@Injectable({ providedIn: 'root' })
export class WarehouseService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.WAREHOUSE.GET_ALL,
    create: API_ENDPOINTS.WAREHOUSE.CREATE,
    update: (id: string) => API_ENDPOINTS.WAREHOUSE.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.WAREHOUSE.GET_BY_ID(id),
    delete: (id: string) => API_ENDPOINTS.WAREHOUSE.DELETE(id),
  };
}

export interface InventoryFilters {
  stringSearch?: string;
  SparePartId?: string;
  WarehouseName?: string;
  WarehouseId?: string;
  SupplierId?: string;
  Category?: string | string[];
  StockStatus?: string | string[];
  SparePartName?: string;
  SparePartNumber?: string;
  Quantity?: number;
  ReorderLevel?: number;
  fromDate?: string;
  toDate?: string;
}

@Injectable({ providedIn: 'root' })
export class InventoryService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.INVENTORY.GET_ALL,
    create: API_ENDPOINTS.INVENTORY.CREATE,
    update: (id: string) => API_ENDPOINTS.INVENTORY.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.INVENTORY.GET_BY_ID(id),
    delete: (id: string) => API_ENDPOINTS.INVENTORY.DELETE(id),
  };

  async getStockMovement() {
    return this.http.postData<any, any[]>(API_ENDPOINTS.INVENTORY.STOCK_MOVEMENT, {});
  }

  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);


  exportExcel(filters: InventoryFilters): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.INVENTORY.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Inventory_Stock_${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: InventoryFilters): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.INVENTORY.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Inventory_Stock_${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}

// Product API endpoints
@Injectable({ providedIn: 'root' })
export class ProductService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.PRODUCT.GET_ALL,
    create: API_ENDPOINTS.PRODUCT.CREATE,
    update: (id: string) => API_ENDPOINTS.PRODUCT.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.PRODUCT.GET_BY_ID(id),
    delete: (id: string) => API_ENDPOINTS.PRODUCT.DELETE(id),
  };
}

// ASSUMED: Complaint API endpoints
export interface ComplaintFilters {
  stringSearch?: string;
  status?: string | string[];
  priority?: string | string[];
  category?: string | string[];
  fromDate?: string;
  toDate?: string;
}

@Injectable({ providedIn: 'root' })
export class ComplaintService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.ADMIN_SUPPORT.TICKETS,
    getById: (id: string) => API_ENDPOINTS.ADMIN_SUPPORT.GET_BY_ID(id),
  };

  /** Load all items with paged query */
  override async loadAll(query: any): Promise<void> {
    this._isLoading.set(true);
    try {
      // Create a GET request query string instead of POSTing a query body
      // We also enforce Category = 4 (Complaint)
      const pageNumber = query?.pageNumber || 1;
      const pageSize = query?.pageSize || 10;
      const params = new URLSearchParams({
        pageNumber: String(pageNumber), pageSize: String(pageSize), Category: '4',
      });
      for (const key of ['stringSearch', 'Status', 'Priority', 'ComplaintCategory', 'FromDate', 'ToDate']) {
        if (query?.[key] !== undefined && query[key] !== '') {
          for (const value of statusValues(query[key])) params.append(key, String(value));
        }
      }
      const url = `${this.endpoints.getAll}?${params.toString()}`;

      const result = await this.http.getData<any>(url);

      this._items.set(result.data || []);
      this._totalCount.set(result.totalCount || result.data?.length || 0);
      this._currentPage.set(pageNumber);
      this._pageSize.set(pageSize);
    } catch (error) {
      console.error(`Error loading ${this.endpoints.getAll}:`, error);
      this._items.set([]);
      this._totalCount.set(0);
    } finally {
      this._isLoading.set(false);
    }
  }

  async escalate(id: string, data: any) {
    return this.http.postData(API_ENDPOINTS.COMPLAINT.ESCALATE(id), data);
  }
  async resolve(id: string, data: any) {
    return this.http.postData(API_ENDPOINTS.COMPLAINT.RESOLVE(id), data);
  }

  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);

  exportExcel(filters: ComplaintFilters = {}): Observable<void> {
    return this.exportFile(API_ENDPOINTS.COMPLAINT.EXPORT_EXCEL, filters, 'xlsx');
  }

  exportPdf(filters: ComplaintFilters = {}): Observable<void> {
    return this.exportFile(API_ENDPOINTS.COMPLAINT.EXPORT_PDF, filters, 'pdf');
  }

  private exportFile(endpoint: string, filters: ComplaintFilters, extension: 'xlsx' | 'pdf') {
    return this.exportHttp.post(`${this.config.apiBaseUrl}${endpoint}`, filters, {
      responseType: 'blob', observe: 'response',
    }).pipe(map(response => {
      downloadBlob(response.body as Blob, `Complaints_${new Date().toISOString().slice(0, 10)}.${extension}`,
        response.headers.get('content-disposition'));
    }));
  }
}

// Helper to initialize and retrieve local storage items
export function getLocalItems<T>(key: string, defaultItems: T[]): T[] {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(defaultItems));
    return defaultItems;
  }
  try {
    return JSON.parse(data);
  } catch {
    return defaultItems;
  }
}

function saveLocalItems<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

const FINANCE_SEED = [
  {
    id: 'tx-1001',
    bookingNumber: 'BK-9938',
    serviceName: 'Deep House Cleaning',
    customerName: 'Rajesh Kumar',
    workerName: 'Amit Singh',
    paymentMethod: 'UPI',
    amount: 2500,
    createdOn: '2026-08-01',
    paidAt: '2026-08-01',
    status: 'Paid',
    type: 'Revenue',
    category: 'Booking Payment',
    description: 'Payment for booking #BK-9938',
    platformFee: 375,
    gstAmount: 450,
    discountAmount: 0,
    workerEarning: 1675,
    adminEarning: 375,
  },
  {
    id: 'tx-1002',
    bookingNumber: 'BK-9939',
    serviceName: 'AC Repair & Service',
    customerName: 'Priya Sharma',
    workerName: 'Rakesh Verma',
    paymentMethod: 'Card',
    amount: 1800,
    createdOn: '2026-08-02',
    paidAt: '2026-08-02',
    status: 'Paid',
    type: 'Revenue',
    category: 'Booking Payment',
    description: 'Payment for booking #BK-9939',
    platformFee: 270,
    gstAmount: 324,
    discountAmount: 150,
    workerEarning: 1106,
    adminEarning: 270,
  },
  {
    id: 'tx-1003',
    bookingNumber: 'BK-9940',
    serviceName: 'Plumbing Works',
    customerName: 'Vijay Nair',
    workerName: 'Suresh Das',
    paymentMethod: 'Cash',
    amount: 750,
    createdOn: '2026-08-03',
    paidAt: '',
    status: 'Pending',
    type: 'Revenue',
    category: 'Booking Payment',
    description: 'Plumbing visit fees',
    platformFee: 112,
    gstAmount: 135,
    discountAmount: 0,
    workerEarning: 503,
    adminEarning: 112,
  },
  {
    id: 'tx-1004',
    bookingNumber: 'BK-9941',
    serviceName: 'Electrical Installation',
    customerName: 'Neha Gupta',
    workerName: 'Manish Pal',
    paymentMethod: 'UPI',
    amount: 3200,
    createdOn: '2026-08-04',
    paidAt: '2026-08-04',
    status: 'Paid',
    type: 'Revenue',
    category: 'Booking Payment',
    description: 'Full flat electrical inspection',
    platformFee: 480,
    gstAmount: 576,
    discountAmount: 200,
    workerEarning: 2044,
    adminEarning: 480,
  },
  {
    id: 'tx-1005',
    bookingNumber: 'BK-9942',
    serviceName: 'Pest Control',
    customerName: 'Arjun Mehta',
    workerName: 'Sunil Shaw',
    paymentMethod: 'Net Banking',
    amount: 1500,
    createdOn: '2026-08-05',
    paidAt: '2026-08-05',
    status: 'Paid',
    type: 'Revenue',
    category: 'Booking Payment',
    description: 'Cockroach control treatment',
    platformFee: 225,
    gstAmount: 270,
    discountAmount: 0,
    workerEarning: 1005,
    adminEarning: 225,
  },
  {
    id: 'tx-1006',
    bookingNumber: '',
    serviceName: '',
    customerName: '',
    workerName: '',
    paymentMethod: 'Net Banking',
    amount: 12000,
    createdOn: '2026-08-01',
    paidAt: '2026-08-01',
    status: 'Paid',
    type: 'Expense',
    category: 'Office Rent',
    description: 'August office rent payment',
    platformFee: 0,
    gstAmount: 0,
    discountAmount: 0,
    workerEarning: 0,
    adminEarning: 0,
  },
  {
    id: 'tx-1007',
    bookingNumber: '',
    serviceName: '',
    customerName: '',
    workerName: '',
    paymentMethod: 'UPI',
    amount: 1500,
    createdOn: '2026-08-02',
    paidAt: '2026-08-02',
    status: 'Paid',
    type: 'Expense',
    category: 'Marketing',
    description: 'Google ads campaign spend',
    platformFee: 0,
    gstAmount: 0,
    discountAmount: 0,
    workerEarning: 0,
    adminEarning: 0,
  },
  {
    id: 'tx-1008',
    bookingNumber: '',
    serviceName: '',
    customerName: '',
    workerName: '',
    paymentMethod: 'Card',
    amount: 4500,
    createdOn: '2026-08-03',
    paidAt: '2026-08-03',
    status: 'Paid',
    type: 'Expense',
    category: 'Software License',
    description: 'Monthly AWS cloud hosting subscription',
    platformFee: 0,
    gstAmount: 0,
    discountAmount: 0,
    workerEarning: 0,
    adminEarning: 0,
  },
  {
    id: 'tx-1009',
    bookingNumber: 'BK-9943',
    serviceName: 'Sofa Cleaning',
    customerName: 'Anil Shah',
    workerName: 'Ramesh Das',
    paymentMethod: 'UPI',
    amount: 2200,
    createdOn: '2026-08-04',
    paidAt: '',
    status: 'Outstanding',
    type: 'Revenue',
    category: 'Booking Payment',
    description: 'Outstanding invoice for Sofa cleaning',
    platformFee: 330,
    gstAmount: 396,
    discountAmount: 0,
    workerEarning: 1474,
    adminEarning: 330,
  },
  {
    id: 'tx-1010',
    bookingNumber: 'BK-9944',
    serviceName: 'Deep House Cleaning',
    customerName: 'Sanjay Dutt',
    workerName: 'Amit Singh',
    paymentMethod: 'UPI',
    amount: 2900,
    createdOn: '2026-08-05',
    paidAt: '',
    status: 'Failed',
    type: 'Revenue',
    category: 'Booking Payment',
    description: 'Failed transaction attempt',
    platformFee: 435,
    gstAmount: 522,
    discountAmount: 0,
    workerEarning: 1943,
    adminEarning: 435,
  },
];

const PAYROLL_SEED = [
  {
    id: 'pr-1001',
    employeeName: 'Anil Deshmukh',
    role: 'Operations Manager',
    baseSalary: 45000,
    allowances: 5000,
    deductions: 2500,
    netSalary: 47500,
    month: 'August 2026',
    status: 'Paid',
    paidDate: '2026-08-01',
  },
  {
    id: 'pr-1002',
    employeeName: 'Sunita Rao',
    role: 'Customer Support Lead',
    baseSalary: 30000,
    allowances: 2000,
    deductions: 1500,
    netSalary: 30500,
    month: 'August 2026',
    status: 'Paid',
    paidDate: '2026-08-01',
  },
  {
    id: 'pr-1003',
    employeeName: 'Vikram Aditya',
    role: 'Senior Accountant',
    baseSalary: 40000,
    allowances: 3000,
    deductions: 2000,
    netSalary: 41000,
    month: 'August 2026',
    status: 'Processing',
    paidDate: '',
  },
  {
    id: 'pr-1004',
    employeeName: 'Harish Joshi',
    role: 'Plumbing Inspector',
    baseSalary: 25000,
    allowances: 4000,
    deductions: 1200,
    netSalary: 27800,
    month: 'August 2026',
    status: 'Pending',
    paidDate: '',
  },
  {
    id: 'pr-1005',
    employeeName: 'Megha Nair',
    role: 'HR Coordinator',
    baseSalary: 35000,
    allowances: 2500,
    deductions: 1800,
    netSalary: 35700,
    month: 'August 2026',
    status: 'Paid',
    paidDate: '2026-08-01',
  },
  {
    id: 'pr-1006',
    employeeName: 'Rohan Sharma',
    role: 'Junior Web Developer',
    baseSalary: 28000,
    allowances: 1500,
    deductions: 1300,
    netSalary: 28200,
    month: 'September 2026',
    status: 'Pending',
    paidDate: '',
  },
];

const AMC_SEED = [
  {
    id: 'amc-1001',
    customerName: 'Ramesh Khanna',
    type: 'AMC',
    planName: 'Full Home AC Maintenance (Gold)',
    startDate: '2025-08-01',
    endDate: '2026-08-01',
    amount: 8500,
    status: 'Expired',
    paymentStatus: 'Paid',
  },
  {
    id: 'amc-1002',
    customerName: 'Shalini Watson',
    type: 'Membership',
    planName: 'Rapid Privilege Plan (Silver)',
    startDate: '2026-01-15',
    endDate: '2027-01-15',
    amount: 4999,
    status: 'Active',
    paymentStatus: 'Paid',
  },
  {
    id: 'amc-1003',
    customerName: 'Kapil Dev',
    type: 'AMC',
    planName: 'Complete Plumbing Cover (Silver)',
    startDate: '2025-09-10',
    endDate: '2026-09-10',
    amount: 6200,
    status: 'Renewal Due',
    paymentStatus: 'Pending',
  },
  {
    id: 'amc-1004',
    customerName: 'Nitin Gadkari',
    type: 'Membership',
    planName: 'Rapid Elite Tier (Platinum)',
    startDate: '2026-06-01',
    endDate: '2027-06-01',
    amount: 11999,
    status: 'Active',
    paymentStatus: 'Paid',
  },
  {
    id: 'amc-1005',
    customerName: 'Sunil Gavaskar',
    type: 'AMC',
    planName: 'Full Home Electrical Cover (Gold)',
    startDate: '2026-03-01',
    endDate: '2027-03-01',
    amount: 9500,
    status: 'Active',
    paymentStatus: 'Paid',
  },
  {
    id: 'amc-1006',
    customerName: 'Virat Kohli',
    type: 'Membership',
    planName: 'Rapid Privilege Plan (Silver)',
    startDate: '2025-07-20',
    endDate: '2026-07-20',
    amount: 4999,
    status: 'Expired',
    paymentStatus: 'Paid',
  },
];

// ASSUMED: Finance API endpoints
@Injectable({ providedIn: 'root' })
export class FinanceService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.FINANCE.TRANSACTIONS,
    create: API_ENDPOINTS.FINANCE.CREATE_TRANSACTION,
  };

  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);

  async getTransactions(query: any) {
    try {
      const res = await this.http.postPagedData<any, any>(
        API_ENDPOINTS.FINANCE.TRANSACTIONS,
        query,
      );
      if (res && res.data && res.data.length > 0) return res;
      return this.getLocalPagedData(query);
    } catch {
      return this.getLocalPagedData(query);
    }
  }

  async getInvoices(query: any) {
    try {
      const res = await this.http.postPagedData<any, any>(API_ENDPOINTS.FINANCE.INVOICES, query);
      if (res && res.data && res.data.length > 0) return res;
      return this.getLocalPagedData({ ...query, status: 'Paid' });
    } catch {
      const all = this.getLocalPagedData({ ...query, status: 'Paid' });
      return all;
    }
  }

  async getSettlementReports(query: any) {
    try {
      const res = await this.http.postPagedData<any, any>(
        API_ENDPOINTS.FINANCE.SETTLEMENT_REPORTS,
        query,
      );
      if (res && res.data && res.data.length > 0) return res;
      return this.getLocalPagedData(query);
    } catch {
      return this.getLocalPagedData(query);
    }
  }

  async getDashboard(): Promise<FinanceDashboard> {
    const stats = await this.http.getData<FinanceDashboard>('/Finance/dashboard');
    if (!stats) throw new Error('Finance dashboard response was empty');
    return stats;
  }

  override async loadAll(query: any): Promise<void> {
    this._isLoading.set(true);
    try {
      const result = await this.http.postPagedData<any, any>(this.endpoints.getAll, query);
      this._items.set(result?.data ?? []);
      this._totalCount.set(result?.totalCount ?? 0);
    } catch {
      this._items.set([]);
      this._totalCount.set(0);
    } finally {
      this._isLoading.set(false);
      this._currentPage.set(query.pageNumber || 1);
      if (query.pageSize) this._pageSize.set(query.pageSize);
    }
  }

  override async loadById(id: string): Promise<any> {
    try {
      const dbItem = await this.http.getData<any>(API_ENDPOINTS.PAYMENT.GET_BY_ID(id));
      if (dbItem) return dbItem;
      throw new Error('Not found in DB');
    } catch {
      const items = getLocalItems('finance_db', FINANCE_SEED);
      return items.find((i) => i.id === id) || null;
    }
  }

  override async create(dto: any): Promise<any> {
    try {
      if (this.endpoints.create) {
        return await this.http.postData<any, any>(this.endpoints.create, dto);
      }
      throw new Error('Create endpoint not defined');
    } catch {
      const items = getLocalItems('finance_db', FINANCE_SEED);
      const newItem = { ...dto, id: 'tx-' + (1000 + items.length + 1) };
      items.unshift(newItem);
      saveLocalItems('finance_db', items);
      return newItem;
    }
  }

  override async update(id: string, dto: any): Promise<any> {
    try {
      const updateUrl = `/Finance/transaction/update/${id}`;
      return await this.http.putData<any, any>(updateUrl, dto);
    } catch {
      const items = getLocalItems('finance_db', FINANCE_SEED);
      const idx = items.findIndex((i) => i.id === id);
      if (idx !== -1) {
        items[idx] = { ...items[idx], ...dto };
        saveLocalItems('finance_db', items);
        return items[idx];
      }
      return null;
    }
  }

  override async delete(id: string): Promise<boolean> {
    try {
      const deleteUrl = `/Finance/transaction/${id}`;
      await this.http.deleteData(deleteUrl);
      this._items.update((items) => items.filter((i) => (i as any).id !== id));
      return true;
    } catch {
      const items = getLocalItems('finance_db', FINANCE_SEED);
      const filtered = items.filter((i) => i.id !== id);
      saveLocalItems('finance_db', filtered);
      this._items.set(filtered);
      this._totalCount.set(filtered.length);
      return true;
    }
  }

  private getLocalPagedData(query: any): { data: any[]; totalCount: number } {
    let items = getLocalItems('finance_db', FINANCE_SEED);
    if (query.search || query.stringSearch) {
      const s = (query.search || query.stringSearch).toLowerCase();
      items = items.filter(
        (i) =>
          i.id.toLowerCase().includes(s) ||
          (i.bookingNumber || '').toLowerCase().includes(s) ||
          (i.customerName || '').toLowerCase().includes(s) ||
          (i.serviceName || '').toLowerCase().includes(s) ||
          (i.workerName || '').toLowerCase().includes(s),
      );
    }
    if (query.type) {
      items = items.filter((i) => matchesStatus(i.type, query.type));
    }
    if (query.status !== undefined && query.status !== null && query.status !== '') {
      const mappedStatus = mapStatus(query.status, value => ({ '0': 'Pending', '1': 'Paid', '2': 'Failed', '3': 'Outstanding' }[String(value)] ?? value));
      items = items.filter(i => matchesStatus(i.status, mappedStatus));
    }
    if (query.category) {
      items = items.filter((i) => matchesStatus(i.category, query.category));
    }
    if (
      query.paymentMethod !== undefined &&
      query.paymentMethod !== null &&
      query.paymentMethod !== ''
    ) {
      const mappedMethod = mapStatus(query.paymentMethod, value => ({ '0': 'UPI', '1': 'Card', '2': 'Net Banking', '3': 'Cash' }[String(value)] ?? value));
      items = items.filter(i => matchesStatus(i.paymentMethod, mappedMethod));
    }
    if (query.startDate) {
      const start = new Date(query.startDate);
      items = items.filter((i) => new Date(i.createdOn) >= start);
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      items = items.filter((i) => new Date(i.createdOn) <= end);
    }

    const totalCount = items.length;
    const page = query.pageNumber || 1;
    const size = query.pageSize || 10;
    const startIdx = (page - 1) * size;
    const paged = items.slice(startIdx, startIdx + size);

    return { data: paged, totalCount };
  }


  exportExcel(filters: FinanceFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.FINANCE.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `finance${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: FinanceFilters = {}): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.FINANCE.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `finance${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}

// Refund API service
@Injectable({ providedIn: 'root' })
export class RefundApiService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.REFUND.GET_ALL,
    create: API_ENDPOINTS.REFUND.CREATE,
    getById: (id: string) => API_ENDPOINTS.REFUND.GET_BY_ID(id),
  };

  async getRefunds(query: any) {
    this._isLoading.set(true);
    try {
      const result = await this.http.postPagedData<any, any>(
        API_ENDPOINTS.REFUND.GET_ALL,
        query,
      );
      if (result && result.data) {
        this._items.set(result.data);
        this._totalCount.set(result.totalCount);
      }
    } catch {
      this._items.set([]);
      this._totalCount.set(0);
    } finally {
      this._isLoading.set(false);
      this._currentPage.set(query.pageNumber || 1);
      if (query.pageSize) this._pageSize.set(query.pageSize);
    }
  }

  async getRefundById(id: string) {
    return this.http.getData<any>(API_ENDPOINTS.REFUND.GET_BY_ID(id));
  }

  async getRefundsByBooking(bookingId: string) {
    return this.http.getData<any[]>(API_ENDPOINTS.REFUND.GET_BY_BOOKING(bookingId));
  }

  async createRefund(command: any) {
    return this.http.postData<any, any>(API_ENDPOINTS.REFUND.CREATE, command);
  }

  async processRetry(id: string) {
    return this.http.postData<any, any>(API_ENDPOINTS.REFUND.PROCESS_RETRY(id), {});
  }
}

// ASSUMED: Payroll API endpoints
@Injectable({ providedIn: 'root' })
export class PayrollService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.PAYROLL.GET_ALL,
    getById: (id: string) => API_ENDPOINTS.PAYROLL.GET_BY_ID(id),
    update: (id: string) => API_ENDPOINTS.PAYROLL.UPDATE(id),
  };

  private payrollExportHttp = inject(HttpClient);
  private payrollConfig = inject(APP_CONFIG);

  exportExcel(filters: Record<string, any> = {}): Observable<void> {
    return this.exportPayroll(API_ENDPOINTS.PAYROLL.EXPORT_EXCEL, filters, 'xlsx');
  }

  exportPdf(filters: Record<string, any> = {}): Observable<void> {
    return this.exportPayroll(API_ENDPOINTS.PAYROLL.EXPORT_PDF, filters, 'pdf');
  }

  private exportPayroll(endpoint: string, filters: Record<string, any>, extension: 'xlsx' | 'pdf'): Observable<void> {
    return this.payrollExportHttp
      .post(`${this.payrollConfig.apiBaseUrl}${endpoint}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          downloadBlob(
            response.body as Blob,
            `payroll-${new Date().toISOString().slice(0, 10)}.${extension}`,
            response.headers.get('content-disposition'),
          );
        }),
      );
  }

  async process(data: any) {
    const items = getLocalItems('payroll_db', PAYROLL_SEED);
    const newItem = {
      ...data,
      id: 'pr-' + (1000 + items.length + 1),
      netSalary: (data.baseSalary || 0) + (data.allowances || 0) - (data.deductions || 0),
      status: data.status || 'Pending',
    };
    items.unshift(newItem);
    saveLocalItems('payroll_db', items);
    return newItem;
  }

  async getDashboard() {
    const items = getLocalItems('payroll_db', PAYROLL_SEED);
    const totalEmployees = new Set(items.map((i) => i.employeeName)).size;
    const salaryPaid = items
      .filter((i) => i.status === 'Paid')
      .reduce((s, i) => s + i.netSalary, 0);
    const pendingSalary = items
      .filter((i) => i.status === 'Pending' || i.status === 'Processing')
      .reduce((s, i) => s + i.netSalary, 0);
    const payrollProcessed = items.filter((i) => i.status === 'Paid').length;
    const upcomingPayroll = items.filter((i) => i.status === 'Pending').length;

    return {
      totalEmployees,
      salaryPaid,
      pendingSalary,
      payrollProcessed,
      upcomingPayroll,
      monthlyPayrollSummary: salaryPaid,
    };
  }

  override async loadAll(query: any): Promise<void> {
    this._isLoading.set(true);
    // Bypass non-existent API endpoints directly to local storage to prevent 405 error toasts
    const res = this.getLocalPagedData(query);
    this._items.set(res.data);
    this._totalCount.set(res.totalCount);
    this._isLoading.set(false);
    this._currentPage.set(query.pageNumber || 1);
    if (query.pageSize) this._pageSize.set(query.pageSize);
  }

  override async loadById(id: string): Promise<any> {
    const items = getLocalItems('payroll_db', PAYROLL_SEED);
    return items.find((i) => i.id === id) || null;
  }

  override async create(dto: any): Promise<any> {
    return this.process(dto);
  }

  override async update(id: string, dto: any): Promise<any> {
    const items = getLocalItems('payroll_db', PAYROLL_SEED);
    const idx = items.findIndex((i) => i.id === id);
    if (idx !== -1) {
      const netSalary =
        (dto.baseSalary ?? items[idx].baseSalary) +
        (dto.allowances ?? items[idx].allowances) -
        (dto.deductions ?? items[idx].deductions);
      items[idx] = { ...items[idx], ...dto, netSalary };
      saveLocalItems('payroll_db', items);
      return items[idx];
    }
    return null;
  }

  override async delete(id: string): Promise<boolean> {
    const items = getLocalItems('payroll_db', PAYROLL_SEED);
    const filtered = items.filter((i) => i.id !== id);
    saveLocalItems('payroll_db', filtered);
    this._items.set(filtered);
    this._totalCount.set(filtered.length);
    return true;
  }

  private getLocalPagedData(query: any): { data: any[]; totalCount: number } {
    let items = getLocalItems('payroll_db', PAYROLL_SEED);
    if (query.search) {
      const s = query.search.toLowerCase();
      items = items.filter(
        (i) =>
          i.id.toLowerCase().includes(s) ||
          i.employeeName.toLowerCase().includes(s) ||
          i.role.toLowerCase().includes(s),
      );
    }
    if (query.status) {
      items = items.filter((i) => matchesStatus(i.status, query.status));
    }
    if (query.month) {
      items = items.filter((i) => matchesStatus(i.month, query.month));
    }
    if (query.startDate) {
      const start = new Date(query.startDate);
      items = items.filter((i) => i.paidDate && new Date(i.paidDate) >= start);
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      items = items.filter((i) => i.paidDate && new Date(i.paidDate) <= end);
    }

    const totalCount = items.length;
    const page = query.pageNumber || 1;
    const size = query.pageSize || 10;
    const startIdx = (page - 1) * size;
    const paged = items.slice(startIdx, startIdx + size);

    return { data: paged, totalCount };
  }
}

// ASSUMED: AMC API endpoints
@Injectable({ providedIn: 'root' })
export class AmcService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.AMC.GET_ALL,
    create: API_ENDPOINTS.AMC.CREATE,
    update: (id: string) => API_ENDPOINTS.AMC.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.AMC.GET_BY_ID(id),
  };

  private amcExportHttp = inject(HttpClient);
  private amcConfig = inject(APP_CONFIG);

  exportExcel(filters: Record<string, any> = {}): Observable<void> {
    return this.exportAmc(API_ENDPOINTS.AMC.EXPORT_EXCEL, filters, 'xlsx');
  }

  exportPdf(filters: Record<string, any> = {}): Observable<void> {
    return this.exportAmc(API_ENDPOINTS.AMC.EXPORT_PDF, filters, 'pdf');
  }

  private exportAmc(endpoint: string, filters: Record<string, any>, extension: 'xlsx' | 'pdf'): Observable<void> {
    return this.amcExportHttp
      .post(`${this.amcConfig.apiBaseUrl}${endpoint}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          downloadBlob(
            response.body as Blob,
            `amc-membership-${new Date().toISOString().slice(0, 10)}.${extension}`,
            response.headers.get('content-disposition'),
          );
        }),
      );
  }

  async renew(id: string, data: any) {
    const items = getLocalItems('amc_db', AMC_SEED);
    const idx = items.findIndex((i) => i.id === id);
    if (idx !== -1) {
      items[idx].status = 'Active';
      items[idx].paymentStatus = 'Paid';
      items[idx].startDate = new Date().toISOString().split('T')[0];
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      items[idx].endDate = nextYear.toISOString().split('T')[0];
      saveLocalItems('amc_db', items);
      return items[idx];
    }
    return null;
  }

  async getDashboard() {
    const items = getLocalItems('amc_db', AMC_SEED);
    const activeAmc = items.filter((i) => i.type === 'AMC' && i.status === 'Active').length;
    const expiredAmc = items.filter((i) => i.type === 'AMC' && i.status === 'Expired').length;
    const renewalDue = items.filter((i) => i.type === 'AMC' && i.status === 'Renewal Due').length;
    const activeMembership = items.filter(
      (i) => i.type === 'Membership' && i.status === 'Active',
    ).length;
    const expiredMembership = items.filter(
      (i) => i.type === 'Membership' && i.status === 'Expired',
    ).length;
    const membershipRevenue = items
      .filter((i) => i.type === 'Membership' && i.paymentStatus === 'Paid')
      .reduce((s, i) => s + i.amount, 0);

    return {
      activeAmc,
      expiredAmc,
      renewalDue,
      activeMembership,
      expiredMembership,
      membershipRevenue,
    };
  }

  override async loadAll(query: any): Promise<void> {
    this._isLoading.set(true);
    // Bypass non-existent API endpoints directly to local storage to prevent 405 error toasts
    const res = this.getLocalPagedData(query);
    this._items.set(res.data);
    this._totalCount.set(res.totalCount);
    this._isLoading.set(false);
    this._currentPage.set(query.pageNumber || 1);
    if (query.pageSize) this._pageSize.set(query.pageSize);
  }

  override async loadById(id: string): Promise<any> {
    const items = getLocalItems('amc_db', AMC_SEED);
    return items.find((i) => i.id === id) || null;
  }

  override async create(dto: any): Promise<any> {
    const items = getLocalItems('amc_db', AMC_SEED);
    const newItem = { ...dto, id: 'amc-' + (1000 + items.length + 1) };
    items.unshift(newItem);
    saveLocalItems('amc_db', items);
    return newItem;
  }

  override async update(id: string, dto: any): Promise<any> {
    const items = getLocalItems('amc_db', AMC_SEED);
    const idx = items.findIndex((i) => i.id === id);
    if (idx !== -1) {
      items[idx] = { ...items[idx], ...dto };
      saveLocalItems('amc_db', items);
      return items[idx];
    }
    return null;
  }

  override async delete(id: string): Promise<boolean> {
    const items = getLocalItems('amc_db', AMC_SEED);
    const filtered = items.filter((i) => i.id !== id);
    saveLocalItems('amc_db', filtered);
    this._items.set(filtered);
    this._totalCount.set(filtered.length);
    return true;
  }

  private getLocalPagedData(query: any): { data: any[]; totalCount: number } {
    let items = getLocalItems('amc_db', AMC_SEED);
    if (query.search) {
      const s = query.search.toLowerCase();
      items = items.filter(
        (i) =>
          i.id.toLowerCase().includes(s) ||
          i.customerName.toLowerCase().includes(s) ||
          i.planName.toLowerCase().includes(s),
      );
    }
    if (query.status) {
      items = items.filter((i) => matchesStatus(i.status, query.status));
    }
    if (query.type) {
      items = items.filter((i) => matchesStatus(i.type, query.type));
    }
    if (query.startDate) {
      const start = new Date(query.startDate);
      items = items.filter((i) => new Date(i.startDate) >= start);
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      items = items.filter((i) => new Date(i.startDate) <= end);
    }

    const totalCount = items.length;
    const page = query.pageNumber || 1;
    const size = query.pageSize || 10;
    const startIdx = (page - 1) * size;
    const paged = items.slice(startIdx, startIdx + size);

    return { data: paged, totalCount };
  }
}

// ASSUMED: Trust & Safety API endpoints
@Injectable({ providedIn: 'root' })
export class TrustSafetyService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.WORKER.GET_ALL,
  };

  async verifyKyc(id: string, data: any) {
    return this.http.postData(API_ENDPOINTS.TRUST_SAFETY.VERIFY_KYC(id), data);
  }
  async backgroundCheck(id: string, data: any) {
    return this.http.postData(API_ENDPOINTS.TRUST_SAFETY.BACKGROUND_CHECK(id), data);
  }
}

// Quality Assurance
@Injectable({ providedIn: 'root' })
export class QaService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.QA.GET_ALL,
    create: API_ENDPOINTS.QA.CREATE,
    update: (id: string) => API_ENDPOINTS.QA.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.QA.GET_BY_ID(id),
    delete: (id: string) => API_ENDPOINTS.QA.DELETE(id),
  };

  override async loadAll(query: any): Promise<void> {
    this._isLoading.set(true);
    try {
      const result = await firstValueFrom(this.http.getPaged<any>(this.endpoints.getAll, query));
      if (result) {
        this._items.set(result.data);
        this._totalCount.set(result.totalCount);
        this._currentPage.set(query.pageNumber || 1);
        if (query.pageSize) this._pageSize.set(query.pageSize);
      }
    } catch (error) {
      console.error('Error loading QA data:', error);
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }
}

// Notification API endpoints
@Injectable({ providedIn: 'root' })
export class NotificationApiService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.NOTIFICATION.LIST,
    delete: (id: string) => API_ENDPOINTS.NOTIFICATION.DELETE(id),
  };

  override async loadAll(query: any): Promise<void> {
    this._isLoading.set(true);
    try {
      const response = await this.http.getData<any>(this.endpoints.getAll);
      const items = Array.isArray(response) ? response : response?.data;
      if (Array.isArray(items)) {
        this._items.set(items);
        this._totalCount.set(items.length);
      } else {
        this._items.set([]);
        this._totalCount.set(0);
      }
    } catch (error) {
      console.error(`Error loading notifications:`, error);
      this._items.set([]);
      this._totalCount.set(0);
    } finally {
      this._isLoading.set(false);
    }
  }

  async markAsRead(id: string) {
    return this.http.putData(API_ENDPOINTS.NOTIFICATION.MARK_READ(id), null);
  }
  async markAllAsRead() {
    return this.http.putData(API_ENDPOINTS.NOTIFICATION.MARK_ALL_READ, null);
  }
}

export const COMMAND_CENTER_SEED = [
  {
    id: 'cc-1',
    region: 'North Zone',
    state: 'Delhi',
    activeWorkers: 145,
    ongoingJobs: 89,
    revenue: '₹42,500',
    bookings: 120,
    alerts: 2,
    status: 'Normal',
  },
  {
    id: 'cc-2',
    region: 'West Zone',
    state: 'Maharashtra',
    activeWorkers: 210,
    ongoingJobs: 134,
    revenue: '₹78,200',
    bookings: 180,
    alerts: 0,
    status: 'Normal',
  },
  {
    id: 'cc-3',
    region: 'South Zone',
    state: 'Karnataka',
    activeWorkers: 180,
    ongoingJobs: 112,
    revenue: '₹65,000',
    bookings: 150,
    alerts: 5,
    status: 'Warning',
  },
  {
    id: 'cc-4',
    region: 'East Zone',
    state: 'West Bengal',
    activeWorkers: 95,
    ongoingJobs: 45,
    revenue: '₹22,100',
    bookings: 65,
    alerts: 1,
    status: 'Normal',
  },
  {
    id: 'cc-5',
    region: 'North Zone',
    state: 'Punjab',
    activeWorkers: 65,
    ongoingJobs: 32,
    revenue: '₹15,800',
    bookings: 45,
    alerts: 0,
    status: 'Normal',
  },
];

// ASSUMED: Dispatch API endpoints (Command Center)
export interface DispatchFilters {
  stringSearch?: string;
  status?: number | number[];
  matchStatus?: string | string[];
  serviceId?: string;
  workerId?: string;
  area?: string;
  fromDate?: string;
  toDate?: string;
}

@Injectable({ providedIn: 'root' })
export class DispatchService extends BaseCrudService<any> {
  protected endpoints = { getAll: API_ENDPOINTS.DISPATCH.GET_ALL };

  override async loadAll(query: any): Promise<void> {
    this._isLoading.set(true);
    const res = this.getLocalPagedData(query);
    this._items.set(res.data);
    this._totalCount.set(res.totalCount);
    this._isLoading.set(false);
    this._currentPage.set(query.pageNumber || 1);
    if (query.pageSize) this._pageSize.set(query.pageSize);
  }

  private getLocalPagedData(query: any): { data: any[]; totalCount: number } {
    let items: any[] = getLocalItems('command_center_db', COMMAND_CENTER_SEED);
    if (query.search || query.stringSearch) {
      const s = (query.search || query.stringSearch).toLowerCase();
      items = items.filter(
        (i) =>
          (i.region || '').toLowerCase().includes(s) ||
          (i.state || '').toLowerCase().includes(s) ||
          (i.status || '').toLowerCase().includes(s),
      );
    }
    if (query.status !== undefined && query.status !== '') items = items.filter(i => matchesStatus(i.status, query.status));
    if (query.matchStatus) items = items.filter(i => matchesStatus(i.matchStatus, query.matchStatus));
    if (query.serviceId) items = items.filter(i => i.serviceId === query.serviceId);
    if (query.workerId) items = items.filter(i => i.workerId === query.workerId);
    if (query.area) {
      const area = String(query.area).toLowerCase();
      items = items.filter(i => [i.area, i.region, i.state, i.snapshotCity, i.snapshotFullAddress]
        .some(value => String(value || '').toLowerCase().includes(area)));
    }

    const totalCount = items.length;
    const page = query.pageNumber || 1;
    const size = query.pageSize || 10;
    return { data: items.slice((page - 1) * size, (page - 1) * size + size), totalCount };
  }

  async recommendWorker(data: any) {
    return this.http.postData(API_ENDPOINTS.DISPATCH.RECOMMEND_WORKER, data);
  }
  async autoAssign(data: any) {
    return this.http.postData(API_ENDPOINTS.DISPATCH.AUTO_ASSIGN, data);
  }

  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);

  exportExcel(filters: DispatchFilters = {}): Observable<void> {
    return this.exportFile(API_ENDPOINTS.DISPATCH.EXPORT_EXCEL, filters, 'xlsx');
  }

  exportPdf(filters: DispatchFilters = {}): Observable<void> {
    return this.exportFile(API_ENDPOINTS.DISPATCH.EXPORT_PDF, filters, 'pdf');
  }

  private exportFile(endpoint: string, filters: DispatchFilters, extension: 'xlsx' | 'pdf') {
    return this.exportHttp.post(`${this.config.apiBaseUrl}${endpoint}`, filters, {
      responseType: 'blob', observe: 'response',
    }).pipe(map(response => {
      downloadBlob(response.body as Blob, `Dispatch_${new Date().toISOString().slice(0, 10)}.${extension}`,
        response.headers.get('content-disposition'));
    }));
  }
}

// ASSUMED: File Upload API
@Injectable({ providedIn: 'root' })
export class FileUploadService {
  private http = inject(HttpService);

  upload(file: File): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    return new Promise((resolve, reject) => {
      this.http.upload(API_ENDPOINTS.FILE.UPLOAD, formData).subscribe({
        next: (res: any) => resolve(res.data),
        error: (err: any) => reject(err),
      });
    });
  }
}

export interface ServiceZoneFilters {
  stringSearch?: string;
  zoneType?: number | number[];
  parentServiceZoneId?: string;
  isActive?: boolean;
  isServiceable?: boolean;
  fromDate?: string;
  toDate?: string;
}

// Service Zone API (real endpoints from Swagger)
@Injectable({ providedIn: 'root' })
export class ServiceZoneApiService extends BaseCrudService<any> {
  private httpClient = inject(HttpClient);

  protected endpoints = {
    getAll: API_ENDPOINTS.SERVICE_ZONE.GET_ALL,
    create: API_ENDPOINTS.SERVICE_ZONE.CREATE,
    update: (id: string) => API_ENDPOINTS.SERVICE_ZONE.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.SERVICE_ZONE.GET_BY_ID(id),
    delete: (id: string) => API_ENDPOINTS.SERVICE_ZONE.DELETE(id),
  };

  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);

  override async loadAll(query: any): Promise<void> {
    this._isLoading.set(true);
    try {
      const params: Record<string, any> = {
        pageNumber: query.pageNumber.toString(),
        pageSize: query.pageSize.toString(),
      };
      if (query.stringSearch) params['stringSearch'] = query.stringSearch;
      if (query.zoneType !== undefined && query.zoneType !== null)
        params['zoneType'] = query.zoneType;
      if (query.parentServiceZoneId) params['parentServiceZoneId'] = query.parentServiceZoneId;
      if (query.isActive !== undefined && query.isActive !== null)
        params['isActive'] = query.isActive.toString();
      if (query.isServiceable !== undefined && query.isServiceable !== null)
        params['isServiceable'] = query.isServiceable.toString();

      const response = await this.http.getData<any>(this.endpoints.getAll, params);
      if (response && Array.isArray(response.data)) {
        this._items.set(response.data);
        this._totalCount.set(response.totalCount || 0);
      } else {
        this._items.set([]);
        this._totalCount.set(0);
      }
      this._currentPage.set(query.pageNumber);
      this._pageSize.set(query.pageSize);
    } catch (error) {
      console.error(`Error loading service zones:`, error);
      this._items.set([]);
      this._totalCount.set(0);
    } finally {
      this._isLoading.set(false);
    }
  }

  async checkServiceability(lat: number, lng: number) {
    return this.http.getData<any>(API_ENDPOINTS.SERVICE_ZONE.DETECT, {
      Latitude: String(lat),
      Longitude: String(lng),
    });
  }

  async activate(id: string): Promise<any> {
    return this.http.putData<any, any>(API_ENDPOINTS.SERVICE_ZONE.STATUS, { id, isActive: true });
  }

  async deactivate(id: string): Promise<any> {
    return this.http.putData<any, any>(API_ENDPOINTS.SERVICE_ZONE.STATUS, { id, isActive: false });
  }

  async getTree(): Promise<any[]> {
    return this.http.getData<any[]>(API_ENDPOINTS.SERVICE_ZONE.TREE);
  }

  async getDropdown(): Promise<any[]> {
    return this.http.getData<any[]>(API_ENDPOINTS.SERVICE_ZONE.DROPDOWN);
  }

  /** Default 10 km boundary (polygon) around a searched location, generated by the backend. */
  async getDefaultBoundary(
    latitude: number,
    longitude: number,
  ): Promise<{ centerLatitude: number; centerLongitude: number; radiusInKm: number; coordinates: ServiceZoneCoordinate[] }> {
    return this.http.getData(API_ENDPOINTS.SERVICE_ZONE.DEFAULT_BOUNDARY, { latitude, longitude });
  }

  private buildExportBody(filters: ServiceZoneFilters): ServiceZoneFilters {
    const body: ServiceZoneFilters = {};
    if (filters.stringSearch) body.stringSearch = filters.stringSearch;
    if (filters.zoneType !== undefined && filters.zoneType !== null)
      body.zoneType = filters.zoneType;
    if (filters.parentServiceZoneId) body.parentServiceZoneId = filters.parentServiceZoneId;
    if (filters.isActive !== undefined && filters.isActive !== null)
      body.isActive = filters.isActive;
    if (filters.isServiceable !== undefined && filters.isServiceable !== null)
      body.isServiceable = filters.isServiceable;
    return body;
  }

  exportExcel(filters: ServiceZoneFilters = {}): Observable<void> {
    const body = this.buildExportBody(filters);
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_ZONE.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `ServiceZone_${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: ServiceZoneFilters = {}): Observable<void> {
    const body = this.buildExportBody(filters);
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.SERVICE_ZONE.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `ServiceZone_${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}

// Service Zone Pricing API (real endpoints from Swagger)
@Injectable({ providedIn: 'root' })
export class ServiceZonePricingApiService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.SERVICE_ZONE_PRICING.GET_ALL,
    create: API_ENDPOINTS.SERVICE_ZONE_PRICING.CREATE,
    update: (id: string) => API_ENDPOINTS.SERVICE_ZONE_PRICING.UPDATE(id),
    getById: (id: string) => API_ENDPOINTS.SERVICE_ZONE_PRICING.GET_BY_ID(id),
  };
}

// Organization API (verified against Swagger)
export interface OrganizationFilter {
  parentClusterId?: string;
  fromDate?: string;
  toDate?: string;
  stringSearch?: string;
  isActive?: boolean;
  name?: string;
  serviceZoneId?: string;
  clusterType?: string | number;
}

@Injectable({ providedIn: 'root' })
export class OrganizationApiService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.CLUSTER.GET_ALL,
    create: API_ENDPOINTS.CLUSTER.CREATE,
    update: (_id: string) => API_ENDPOINTS.CLUSTER.UPDATE,
    getById: (id: string) => API_ENDPOINTS.CLUSTER.GET_BY_ID(id),
  };

  private exportHttp = inject(HttpClient);
  private config = inject(APP_CONFIG);

  async getTree() {
    return this.http.getData<any>(API_ENDPOINTS.CLUSTER.TREE);
  }

  async getOptions(): Promise<any[]> {
    const result = await this.http.postPagedData<any, any>(API_ENDPOINTS.CLUSTER.GET_ALL, {
      pageNumber: 1,
      pageSize: 1000,
      stringSearch: '',
      sortColumn: 'name',
      sortOrder: 'asc',
    });
    return result.data;
  }

  async transferServiceZone(targetOrganizationId: string, serviceZoneId: string): Promise<any> {
    return this.http.postData<Record<string, never>, any>(
      API_ENDPOINTS.CLUSTER.TRANSFER_SERVICE_ZONE(targetOrganizationId, serviceZoneId),
      {},
    );
  }


  exportExcel(filters: OrganizationFilter): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.EXPORT_EXCEL}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Clusters_${new Date().toISOString().slice(0, 10)}.xlsx`, cd);
        }),
      );
  }

  exportPdf(filters: OrganizationFilter): Observable<void> {
    return this.exportHttp
      .post(`${this.config.apiBaseUrl}${API_ENDPOINTS.CLUSTER.EXPORT_PDF}`, filters, {
        responseType: 'blob',
        observe: 'response',
      })
      .pipe(
        map((response) => {
          const blob = response.body as Blob;
          const cd = response.headers.get('content-disposition');
          downloadBlob(blob, `Clusters_${new Date().toISOString().slice(0, 10)}.pdf`, cd);
        }),
      );
  }
}
// AI Chatbot API Service
@Injectable({ providedIn: 'root' })
export class AiChatbotApiService {
  private http = inject(HttpService);

      async getSessionMessages(id: string) {
    return this.http.getData<any>(`/admin/ai-chatbot/sessions/${id}/messages`);
  }
  
  async getSessionDetails(id: string) {
    return this.http.getData<any>(`/admin/ai-chatbot/sessions/${id}`);
  }

  async updateSession(id: string, data: any) {
    return this.http.putData<any, any>(`/admin/ai-chatbot/sessions/${id}`, data);
  }

  async getSessions(query: any) {
    return firstValueFrom(this.http.getPaged<any>('/admin/ai-chatbot/sessions', query));
  }

  async getStats() {
    return this.http.getData<any>('/admin/ai-chatbot/stats');
  }
}

// AI Analytics API Service
@Injectable({ providedIn: 'root' })
export class AiAnalyticsApiService {
  private http = inject(HttpService);

  async getDashboard(query: any) {
    return this.http.postData<any, any>('/api/admin/ai-analytics/dashboard', query);
  }
}


@Injectable({ providedIn: 'root' })
export class AdminComplaintApiService extends BaseCrudService<any> {
  protected endpoints = {
    getAll: API_ENDPOINTS.COMPLAINT.GET_ALL,
  };
}









