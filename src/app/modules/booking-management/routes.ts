import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/booking-management/booking-management').then(m => m.BookingManagement),
  },
];

export default routes;
