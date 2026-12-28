import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/supplier-requests-list').then(m => m.SupplierRequestsList),
  },
];

export default routes;
