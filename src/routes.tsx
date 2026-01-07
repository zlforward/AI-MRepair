import HomePage from './pages/HomePage';
import DetectionPage from './pages/DetectionPage';
import RepairPage from './pages/RepairPage';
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
    name: '首页',
    path: '/',
    element: <HomePage />
  },
  {
    name: '检测',
    path: '/detection',
    element: <DetectionPage />
  },
  {
    name: '修复与复核',
    path: '/repair',
    element: <RepairPage />
  },
  {
    name: '报告',
    path: '/report',
    element: <ReportPage />
  }
];

export default routes;
