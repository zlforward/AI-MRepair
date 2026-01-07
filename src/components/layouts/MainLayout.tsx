import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { 
  Upload, 
  Activity, 
  CheckCircle2, 
  Wrench, 
  Eye, 
  Download,
  Video
} from 'lucide-react';

interface MainLayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: '/', label: '视频上传', icon: Upload },
  { path: '/detection-progress', label: '检测进度', icon: Activity },
  { path: '/detection-result', label: '检测结果', icon: CheckCircle2 },
  { path: '/repair', label: '智能修复', icon: Wrench },
  { path: '/review', label: '修复复核', icon: Eye },
  { path: '/report', label: '报告下载', icon: Download },
];

export default function MainLayout({ children }: MainLayoutProps) {
  const location = useLocation();

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* 侧边栏 */}
      <aside className="hidden lg:block w-64 border-r border-border bg-card shrink-0">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="h-16 flex items-center gap-3 px-6 border-b border-border">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <Video className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">视频穿帮检测</h1>
              <p className="text-xs text-muted-foreground">AI智能修复系统</p>
            </div>
          </div>

          {/* 导航菜单 */}
          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  )}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* 底部信息 */}
          <div className="p-4 border-t border-border">
            <p className="text-xs text-muted-foreground text-center">
              © 2026 视频穿帮检测与修复系统
            </p>
          </div>
        </div>
      </aside>

      {/* 主内容区 */}
      <div className="flex-1 flex flex-col">
        {/* 顶部栏（移动端） */}
        <header className="lg:hidden h-16 border-b border-border bg-card flex items-center px-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <Video className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-base font-bold text-foreground">视频穿帮检测</h1>
              <p className="text-xs text-muted-foreground">AI智能修复系统</p>
            </div>
          </div>
        </header>

        {/* 页面内容 */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
