import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./pages/service/service').then(m => m.ServiceComponent)
  }
] as Routes;
