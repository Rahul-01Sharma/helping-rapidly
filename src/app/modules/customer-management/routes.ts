import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/customer-management/customer-management').then(m => m.CustomerManagement),
  },
];

export default routes;
