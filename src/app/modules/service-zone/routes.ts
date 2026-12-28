import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/service-zone/service-zone').then(m => m.ServiceZonePage),
  },
  {
    path: 'create',
    loadComponent: () => import('./pages/service-zone-form/service-zone-form').then(m => m.ServiceZoneFormPage),
  },
  {
    path: 'edit/:id',
    loadComponent: () => import('./pages/service-zone-form/service-zone-form').then(m => m.ServiceZoneFormPage),
  }
];

export default routes;
