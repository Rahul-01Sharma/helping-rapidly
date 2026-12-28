import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/worker-management/worker-management').then(m => m.WorkerManagement),
  },
  {
    path: 'onboarding',
    loadComponent: () => import('./pages/worker-onboarding/worker-onboarding').then(m => m.WorkerOnboarding),
  },
  {
    path: 'training',
    loadComponent: () => import('./pages/worker-training/worker-training').then(m => m.WorkerTraining),
  }
];

export default routes;
