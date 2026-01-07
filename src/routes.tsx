import HomePage from './pages/HomePage';
import DetectionProgressPage from './pages/DetectionProgressPage';
import DetectionResultPage from './pages/DetectionResultPage';
import RepairPage from './pages/RepairPage';
import ReviewPage from './pages/ReviewPage';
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
    name: '视频上传',
    path: '/',
    element: <HomePage />
  },
  {
    name: '检测进度',
    path: '/detection-progress',
    element: <DetectionProgressPage />
  },
  {
    name: '检测结果',
    path: '/detection-result',
    element: <DetectionResultPage />
  },
  {
    name: '智能修复',
    path: '/repair',
    element: <RepairPage />
  },
  {
    name: '修复复核',
    path: '/review',
    element: <ReviewPage />
  },
  {
    name: '报告下载',
    path: '/report',
    element: <ReportPage />
  }
];

export default routes;
