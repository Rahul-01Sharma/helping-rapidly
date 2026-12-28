import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./pages/service-charge-sheet/service-charge-sheet').then(m => m.ServiceChargeSheetComponent),
  },
] satisfies Routes;
