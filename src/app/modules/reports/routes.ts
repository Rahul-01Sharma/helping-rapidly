import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/reports/reports').then((m) => m.ReportsPage),
  },
];

export default routes;
