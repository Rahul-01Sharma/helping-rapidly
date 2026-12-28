import { Routes } from '@angular/router';
import { SupportTicketsComponent } from './support-tickets.component';

export default [
  {
    path: '',
    component: SupportTicketsComponent,
  },
  {
    path: ':id',
    redirectTo: '',
  }
] as Routes;
