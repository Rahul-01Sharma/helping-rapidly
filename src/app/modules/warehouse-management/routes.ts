import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/warehouse-management/warehouse-management').then(m => m.WarehouseManagement),
  },
];

export default routes;
