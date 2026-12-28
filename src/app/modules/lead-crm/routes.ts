import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/lead-crm/lead-crm').then(m => m.LeadCrm),
  },
];

export default routes;
