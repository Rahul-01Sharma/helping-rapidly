import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/role-management/role-management').then(m => m.RoleManagement),
  },
];

export default routes;
