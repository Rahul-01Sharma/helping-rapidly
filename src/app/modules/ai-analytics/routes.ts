import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: 'ai-analyst',
    children: [
      { path: 'overview', loadComponent: () => import('./pages/overview/overview.component').then(m => m.OverviewComponent) },
      { path: 'revenue-finance', loadComponent: () => import('./pages/revenue-finance/revenue-finance.component').then(m => m.RevenueFinanceComponent) },
      { path: 'bookings', loadComponent: () => import('./pages/bookings/bookings.component').then(m => m.BookingsComponent) },
      { path: 'workers', loadComponent: () => import('./pages/workers/workers.component').then(m => m.WorkersComponent) },
      { path: 'customers', loadComponent: () => import('./pages/customers/customers.component').then(m => m.CustomersComponent) },
      { path: 'services-zones', loadComponent: () => import('./pages/services-zones/services-zones.component').then(m => m.ServicesZonesComponent) },
      { path: 'ai-insights', loadComponent: () => import('./pages/ai-insights/ai-insights.component').then(m => m.AiInsightsComponent) },
      { path: 'forecasts', loadComponent: () => import('./pages/forecasts/forecasts.component').then(m => m.ForecastsComponent) },
      { path: '', redirectTo: 'overview', pathMatch: 'full' }
    ]
  },
  {
    path: '',
    redirectTo: 'ai-analyst/overview',
    pathMatch: 'full'
  }
];

export default routes;
