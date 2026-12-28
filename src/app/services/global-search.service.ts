import { Injectable, inject } from '@angular/core';
import { HttpService } from '../core/api/http.service';
import { PagedQuery } from '../core/api/api-response.model';
import { API_ENDPOINTS } from '../core/api/api-endpoints';

export interface GlobalSearchResult {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  icon: string;
  route: string;
}

export interface SearchGroup {
  type: string;
  results: GlobalSearchResult[];
}

@Injectable({ providedIn: 'root' })
export class GlobalSearchService {
  private http = inject(HttpService);

  private readonly MODULES = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard' },
    { label: 'All Users', icon: 'people', route: '/users' },
    { label: 'Workers', icon: 'engineering', route: '/workers' },
    { label: 'Customers', icon: 'groups', route: '/customers' },
    { label: 'Employees', icon: 'badge', route: '/employees' },
    { label: 'Service Categories', icon: 'category', route: '/service-categories' },
    { label: 'Sub Categories', icon: 'account_tree', route: '/sub-categories' },
    { label: 'Service Types', icon: 'list_alt', route: '/service-types' },
    { label: 'Service Charge Sheets', icon: 'receipt_long', route: '/service-charge-sheets' },
    { label: 'Services', icon: 'build_circle', route: '/services' },
    { label: 'Worker Skills', icon: 'psychology', route: '/worker-skills' },
    { label: 'Booking Management', icon: 'event_note', route: '/bookings' },
    { label: 'Dispatch Management', icon: 'hub', route: '/dispatch' },
    { label: 'Product Catalog', icon: 'category', route: '/product-catalog' },
    { label: 'Products & Stock', icon: 'inventory', route: '/inventory' },
    { label: 'Suppliers', icon: 'local_shipping', route: '/suppliers' },
    { label: 'Supplier Requests', icon: 'receipt_long', route: '/supplier-requests' },
    { label: 'Finance', icon: 'trending_up', route: '/finance' },
    { label: 'Refunds', icon: 'currency_exchange', route: '/refunds' },
    { label: 'Payroll', icon: 'payments', route: '/payroll' },
    { label: 'AMC & Membership', icon: 'card_membership', route: '/amc' },
    { label: 'Complaints', icon: 'report', route: '/complaints' },
    { label: 'Support Tickets', icon: 'support_agent', route: '/support-tickets' },
    { label: 'Reviews & Ratings', icon: 'star', route: '/reviews' },
    { label: 'Offers & Coupons', icon: 'local_offer', route: '/offers' },
    { label: 'Service Zones', icon: 'map', route: '/service-zones' },
    { label: 'Roles & Permissions', icon: 'admin_panel_settings', route: '/roles' },
    { label: 'Quality Assurance', icon: 'fact_check', route: '/quality-assurance' },
    { label: 'Trust & Safety', icon: 'verified_user', route: '/trust-safety' },
    { label: 'Notifications', icon: 'notifications', route: '/notifications' },
    { label: 'Chat', icon: 'chat', route: '/chat' },
    { label: 'Reports & Analytics', icon: 'bar_chart', route: '/reports' },
    { label: 'AI Analyst', icon: 'insights', route: '/ai-analytics' },
    { label: 'AI Chatbot', icon: 'smart_toy', route: '/ai-chatbot' },
    { label: 'Command Center', icon: 'monitoring', route: '/command-center' },
    { label: 'Cluster Management', icon: 'hub', route: '/clusters' },
    { label: 'Security', icon: 'security', route: '/security' },
    { label: 'Settings', icon: 'settings', route: '/settings' }
  ];

  async searchAll(query: string, limitPerType = 3): Promise<SearchGroup[]> {
    if (!query) return [];
    
    const req: PagedQuery = { pageNumber: 1, pageSize: limitPerType, stringSearch: query };
    const requests = [
      this.fetchGroup('PEOPLE', API_ENDPOINTS.CUSTOMER.GET_ALL, req, 
        (r) => ({ id: r.id, type: 'PEOPLE', title: r.name || 'Unknown', subtitle: `Customer - ${r.phoneNumber || r.email || ''}`, icon: 'person', route: `/customers?search=${encodeURIComponent(r.name || '')}` })),
      this.fetchGroup('WORKERS', API_ENDPOINTS.WORKER.GET_ALL, req,
        (r) => ({ id: r.id, type: 'WORKERS', title: r.name || 'Unknown', subtitle: `Worker - ${r.phoneNumber || r.email || ''}`, icon: 'engineering', route: `/workers?search=${encodeURIComponent(r.name || '')}` })),
      this.fetchGroup('BOOKINGS', API_ENDPOINTS.BOOKING.GET_ALL, req,
        (r) => ({ id: r.id, type: 'BOOKINGS', title: r.id || 'Booking', subtitle: `${r.customerName || 'Unknown'} - ${r.status || 'Pending'}`, icon: 'receipt_long', route: `/bookings?search=${encodeURIComponent(r.id || '')}` })),
      this.fetchGroup('SERVICES', API_ENDPOINTS.SERVICE.ADMIN_LIST, req,
        (r) => ({ id: r.id, type: 'SERVICES', title: r.name || 'Unknown', subtitle: `Service - ${r.categoryName || ''}`, icon: 'home_repair_service', route: `/services` })),
      this.fetchGroup('CATEGORIES', API_ENDPOINTS.SERVICE_CATEGORY.ADMIN_LIST, req,
        (r) => ({ id: r.id, type: 'CATEGORIES', title: r.name || 'Unknown', subtitle: `Category`, icon: 'category', route: `/service-categories` })),
      this.fetchGroup('PRODUCTS', API_ENDPOINTS.PRODUCT.GET_ALL, req,
        (r) => ({ id: r.id, type: 'PRODUCTS', title: r.name || 'Unknown', subtitle: `Product - ${r.sku || ''}`, icon: 'inventory_2', route: `/product-catalog` }))
    ];

    const results = await Promise.allSettled(requests);
    const groups: SearchGroup[] = [];
    
    // Add local modules search first
    const q = query.toLowerCase();
    const matchedModules = this.MODULES.filter(m => m.label.toLowerCase().includes(q) || m.route.toLowerCase().includes(q)).slice(0, 3);
    if (matchedModules.length > 0) {
      groups.push({
        type: 'MODULES',
        results: matchedModules.map(m => ({
          id: m.route,
          type: 'MODULES',
          title: m.label,
          subtitle: 'Admin Module',
          icon: m.icon,
          route: m.route
        }))
      });
    }

    for (const res of results) {
      if (res.status === 'fulfilled' && res.value.results.length > 0) {
        groups.push(res.value);
      }
    }
    
    return groups;
  }

  private async fetchGroup(type: string, url: string, query: PagedQuery, mapper: (item: any) => GlobalSearchResult): Promise<SearchGroup> {
    try {
      const res = await this.http.postPagedData<PagedQuery, any>(url, query);
      return {
        type,
        results: (res.data || []).map(mapper)
      };
    } catch (e) {
      return { type, results: [] };
    }
  }
}
