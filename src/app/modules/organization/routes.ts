import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/organization/organization').then(m => m.OrganizationPage),
  },
];

export default routes;
