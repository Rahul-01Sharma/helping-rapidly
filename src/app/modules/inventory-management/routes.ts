import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/inventory-management/inventory-management').then(m => m.InventoryManagement),
  },
];

export default routes;
