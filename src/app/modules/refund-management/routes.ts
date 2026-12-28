import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/refund-management/refund-management').then(m => m.RefundManagement),
  },
];

export default routes;
