import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () =>
      import('./pages/service-category/service-category').then((m) => m.ServiceCategoryComponent),
  },
] as Routes;
