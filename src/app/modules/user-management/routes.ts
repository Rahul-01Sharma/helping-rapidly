import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/user-management/user-management').then(m => m.UserManagement),
  },
];

export default routes;
