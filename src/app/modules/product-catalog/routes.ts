import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/product-list').then(m => m.ProductList),
  },
];

export default routes;
