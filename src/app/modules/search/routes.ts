import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/global-search/global-search.component').then(m => m.GlobalSearchComponent),
  },
];

export default routes;
