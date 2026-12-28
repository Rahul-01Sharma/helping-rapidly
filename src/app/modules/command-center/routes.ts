import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/command-center/command-center').then(m => m.CommandCenter),
  },
];

export default routes;
