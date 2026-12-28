import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/finance-management/finance-management').then(m => m.FinanceManagement),
  },
];

export default routes;
