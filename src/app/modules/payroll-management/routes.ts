import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/payroll-management/payroll-management').then(m => m.PayrollManagement),
  },
];

export default routes;
