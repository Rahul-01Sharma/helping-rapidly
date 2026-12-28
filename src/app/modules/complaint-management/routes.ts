import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/complaint-management/complaint-management').then(m => m.ComplaintManagement),
  },
];

export default routes;
