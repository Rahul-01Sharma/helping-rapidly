import { Injectable } from '@angular/core';
import { inject } from '@angular/core';
import { HttpService } from '../core/api/http.service';
import { API_ENDPOINTS } from '../core/api/api-endpoints';

/** Unified service for all service catalog entities */
@Injectable({ providedIn: 'root' })
export class ServiceCatalogService {
  private http = inject(HttpService);

  // Service Category
  async getCategories() { return this.http.postData<any, any[]>(API_ENDPOINTS.SERVICE_CATEGORY.ADMIN_LIST, {}); }
  async createCategory(dto: any) { return this.http.postData(API_ENDPOINTS.SERVICE_CATEGORY.CREATE, dto); }
  async updateCategory(id: string, dto: any) { return this.http.putData(API_ENDPOINTS.SERVICE_CATEGORY.UPDATE(id), dto); }
  async deleteCategory(id: string) { return this.http.deleteData(API_ENDPOINTS.SERVICE_CATEGORY.DELETE(id)); }

  // Service Type
  async getTypes() { return this.http.postData<any, any[]>(API_ENDPOINTS.SERVICE_TYPE.ADMIN_LIST, {}); }
  async createType(dto: any) { return this.http.postData(API_ENDPOINTS.SERVICE_TYPE.CREATE, dto); }
  async updateType(id: string, dto: any) { return this.http.putData(API_ENDPOINTS.SERVICE_TYPE.UPDATE(id), dto); }

  // Sub Category
  async getSubCategories() { return this.http.postData<any, any[]>(API_ENDPOINTS.SUB_CATEGORY.ADMIN_LIST, {}); }
  async createSubCategory(dto: any) { return this.http.postData(API_ENDPOINTS.SUB_CATEGORY.CREATE, dto); }
  async updateSubCategory(id: string, dto: any) { return this.http.putData(API_ENDPOINTS.SUB_CATEGORY.UPDATE(id), dto); }

  // Service
  async getServices() { return this.http.postData<any, any[]>(API_ENDPOINTS.SERVICE.ADMIN_LIST, {}); }
  async createService(dto: any) { return this.http.postData(API_ENDPOINTS.SERVICE.CREATE, dto); }
  async updateService(id: string, dto: any) { return this.http.putData(API_ENDPOINTS.SERVICE.UPDATE(id), dto); }

  // Service Variant
  async getVariants() { return this.http.postData<any, any[]>(API_ENDPOINTS.SERVICE_VARIANT.ADMIN_LIST, {}); }
  async createVariant(dto: any) { return this.http.postData(API_ENDPOINTS.SERVICE_VARIANT.CREATE, dto); }

  // Service Content
  async getContent() { return this.http.postData<any, any[]>(API_ENDPOINTS.SERVICE_CONTENT.ADMIN_LIST, {}); }
  async createContent(dto: any) { return this.http.postData(API_ENDPOINTS.SERVICE_CONTENT.CREATE, dto); }

  // Service FAQ
  async getFaqs() { return this.http.postData<any, any[]>(API_ENDPOINTS.SERVICE_FAQ.ADMIN_LIST, {}); }
  async createFaq(dto: any) { return this.http.postData(API_ENDPOINTS.SERVICE_FAQ.CREATE, dto); }

  // Service Process
  async getProcesses() { return this.http.postData<any, any[]>(API_ENDPOINTS.SERVICE_PROCESS.ADMIN_LIST, {}); }
  async createProcess(dto: any) { return this.http.postData(API_ENDPOINTS.SERVICE_PROCESS.CREATE, dto); }

  // Service Review
  async getReviews() { return this.http.postData<any, any[]>(API_ENDPOINTS.SERVICE_REVIEW.ADMIN_LIST, {}); }

  // Variant City Pricing
  async getVariantPricing() { return this.http.postData<any, any[]>(API_ENDPOINTS.SERVICE_VARIANT_CITY_PRICING.ADMIN_LIST, {}); }
  async createVariantPricing(dto: any) { return this.http.postData(API_ENDPOINTS.SERVICE_VARIANT_CITY_PRICING.CREATE, dto); }
}
