import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./pages/sub-category/sub-category').then(m => m.SubCategoryComponent)
  }
] as Routes;
