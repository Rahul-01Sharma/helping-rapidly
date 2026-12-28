import { Routes } from '@angular/router';

export default [
  {
    path: '',
    loadComponent: () => import('./pages/worker-skill/worker-skill').then(m => m.WorkerSkillComponent)
  }
] as Routes;
