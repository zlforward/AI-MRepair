import AgentPage from './pages/AgentPage';
import type { ReactNode } from 'react';

interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: 'AI Agent',
    path: '/',
    element: <AgentPage />
  }
];

export default routes;
