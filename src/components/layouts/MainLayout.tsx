// 简化的布局组件 - 无侧边栏
interface MainLayoutProps {
  children: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen w-full">
      {children}
    </div>
  );
}
