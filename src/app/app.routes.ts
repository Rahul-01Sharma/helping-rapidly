import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  {
    path: 'auth',
    loadChildren: () => import('./modules/auth/routes'),
  },
  {
    path: '',
    loadComponent: () => import('./layouts/admin-layout/admin-layout').then(m => m.AdminLayout),
    canMatch: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadChildren: () => import('./modules/dashboard/routes'),
      },
      {
        path: 'offers',
        loadChildren: () => import('./modules/offers-management/routes'),
      },
      {
        path: 'users',
        loadChildren: () => import('./modules/user-management/routes'),
      },
      {
        path: 'service-categories',
        loadChildren: () => import('./modules/service-category/routes'),
      },
      {
        path: 'sub-categories',
        loadChildren: () => import('./modules/sub-category/routes'),
      },
      {
        path: 'service-types',
        loadChildren: () => import('./modules/service-type/routes'),
      },
      {
        path: 'service-charge-sheets',
        loadChildren: () => import('./modules/service-charge-sheet/routes'),
      },
      {
        path: 'services',
        loadChildren: () => import('./modules/service/routes'),
      },
      {
        path: 'roles',
        loadChildren: () => import('./modules/role-management/routes'),
      },
      {
        path: 'locations',
        loadChildren: () => import('./modules/location-management/routes'),
      },
      {
        path: 'customers',
        loadChildren: () => import('./modules/customer-management/routes'),
      },
      {
        path: 'workers',
        loadChildren: () => import('./modules/worker-management/routes'),
      },
      {
        path: 'employees',
        loadChildren: () => import('./modules/employee-management/routes'),
      },
      {
        path: 'worker-skills',
        loadChildren: () => import('./modules/worker-skill/routes'),
      },
      {
        path: 'bookings',
        loadChildren: () => import('./modules/booking-management/routes'),
      },
      {
        path: 'dispatch',
        loadChildren: () => import('./modules/dispatch-engine/routes'),
      },
      {
        path: 'leads',
        loadChildren: () => import('./modules/lead-crm/routes'),
      },
      {
        path: 'suppliers',
        loadChildren: () => import('./modules/supplier-management/routes'),
      },
      {
        path: 'warehouses',
        loadChildren: () => import('./modules/warehouse-management/routes'),
      },
      {
        path: 'inventory',
        loadChildren: () => import('./modules/inventory-management/routes'),
      },
      {
        path: 'product-catalog',
        loadChildren: () => import('./modules/product-catalog/routes'),
      },
      {
        path: 'supplier-requests',
        loadChildren: () => import('./modules/supplier-requests/routes'),
      },
      {
        path: 'complaints',
        loadChildren: () => import('./modules/complaint-management/routes'),
      },
            {
        path: 'support',
        redirectTo: 'support-tickets',
        pathMatch: 'full'
      },
      {
        path: 'support-tickets',
        loadChildren: () => import('./modules/support-tickets/routes'),
      },
      {
        path: 'finance',
        loadChildren: () => import('./modules/finance-management/routes'),
      },
      {
        path: 'refunds',
        loadChildren: () => import('./modules/refund-management/routes'),
      },
      {
        path: 'payroll',
        loadChildren: () => import('./modules/payroll-management/routes'),
      },
      {
        path: 'amc',
        loadChildren: () => import('./modules/amc-management/routes'),
      },
      {
        path: 'trust-safety',
        loadChildren: () => import('./modules/trust-safety/routes'),
      },
      {
        path: 'quality-assurance',
        loadChildren: () => import('./modules/quality-assurance/routes'),
      },
      {
        path: 'ai-analytics',
        loadChildren: () => import('./modules/ai-analytics/routes'),
      },
      {
        path: 'ai-chatbot',
        loadChildren: () => import('./modules/ai-chatbot/routes'),
      },
      {
        path: 'command-center',
        loadChildren: () => import('./modules/command-center/routes'),
      },
      {
        path: 'security',
        loadChildren: () => import('./modules/security-compliance/routes'),
      },
      {
        path: 'settings',
        loadChildren: () => import('./modules/settings/routes'),
      },
      {
        path: 'reports',
        loadChildren: () => import('./modules/reports/routes'),
      },
      {
        path: 'service-zones',
        loadChildren: () => import('./modules/service-zone/routes'),
      },
      {
        path: 'clusters',
        loadChildren: () => import('./modules/organization/routes'),
      },
      {
        path: 'organization',
        redirectTo: 'clusters',
      },
            {
        path: 'notifications',
        loadChildren: () => import('./modules/notifications/routes'),
      },
      {
        path: 'reviews',
        loadChildren: () => import('./modules/reviews-management/routes'),
      },
      {
        path: 'chat',
        loadChildren: () => import('./modules/chat/routes').then(m => m.CHAT_ROUTES),
      },
      {
        path: '**',
        redirectTo: 'dashboard',
      }
    ],
  },
  {
    path: '**',
    redirectTo: 'auth/login',
  },
];



