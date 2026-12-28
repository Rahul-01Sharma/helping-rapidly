import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/amc-management/amc-management').then(m => m.AmcManagement),
  },
];

export default routes;
