import { Routes } from '@angular/router';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/ai-chatbot/ai-chatbot').then(m => m.AiChatbot),
  },
];

export default routes;
