import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/supplier-management/supplier-management').then(m => m.SupplierManagement),
  },
];

export default routes;
