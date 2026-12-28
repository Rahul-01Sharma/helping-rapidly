import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./pages/reviews-page/reviews-page').then(m => m.ReviewsPage)
  }
] as Routes;
