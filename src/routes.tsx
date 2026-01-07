import AgentPage from './pages/AgentPage';
import ReportPage from './pages/ReportPage';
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
  },
  {
    name: '处理报告',
    path: '/report',
    element: <ReportPage />
  }
];

export default routes;
