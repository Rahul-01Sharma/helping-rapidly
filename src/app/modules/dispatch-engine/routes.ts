import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/dispatch-engine/dispatch-engine').then(m => m.DispatchEngine),
  },
];

export default routes;
