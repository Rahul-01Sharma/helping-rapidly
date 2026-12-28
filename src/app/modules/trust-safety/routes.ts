import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/trust-safety/trust-safety').then(m => m.TrustSafety),
  },
];

export default routes;
