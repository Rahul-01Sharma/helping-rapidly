import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/employee-management/employee-management').then(m => m.EmployeeManagement),
  },
];

export default routes;
