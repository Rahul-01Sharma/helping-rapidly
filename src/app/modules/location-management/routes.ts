import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/location-management/location-management').then(m => m.LocationManagement),
  },
];

export default routes;
