import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./pages/service-type/service-type').then(m => m.ServiceTypeComponent)
  }
] as Routes;
