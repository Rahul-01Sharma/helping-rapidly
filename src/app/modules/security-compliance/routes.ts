import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/security-compliance/security-compliance').then(m => m.SecurityCompliance),
  },
];

export default routes;
