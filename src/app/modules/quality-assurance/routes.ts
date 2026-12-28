import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/quality-assurance/quality-assurance').then(m => m.QualityAssurance),
  },
];

export default routes;
