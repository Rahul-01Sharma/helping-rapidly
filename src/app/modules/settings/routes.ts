import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/settings/settings').then((m) => m.SettingsPage),
  },
];

export default routes;
