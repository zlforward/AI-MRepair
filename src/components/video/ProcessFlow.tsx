import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const steps = [
  {
    number: 1,
    title: '上传视频',
    description: '支持 4K 分辨率，MP4/MOV/AVI 等主流格式',
    color: 'bg-tech-cyan',
    textColor: 'text-tech-cyan'
  },
  {
    number: 2,
    title: 'AI 智能检测',
    description: '基于物理规则、时空逻辑、场景一致性多维度分析',
    color: 'bg-tech-green',
    textColor: 'text-tech-green'
  },
  {
    number: 3,
    title: '穿帮定位',
    description: '精准标注时间轴与画面位置，分级显示严重程度',
    color: 'bg-chart-4',
    textColor: 'text-chart-4'
  },
  {
    number: 4,
    title: '一键修复',
    description: '生成式 AI 自动修复，保持原片质量与格式',
    color: 'bg-primary',
    textColor: 'text-primary'
  }
];

export default function ProcessFlow() {
  return (
    <Card className="bg-gradient-to-br from-card to-muted/30">
      <CardHeader>
        <CardTitle className="text-center">智能检测与修复演示</CardTitle>
        <p className="text-center text-sm text-muted-foreground">
          基于豆包1.8物理世界理解能力，自动识别并修复穿帮镜头
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          {steps.map((step, index) => (
            <div key={step.number} className="relative">
              {/* 连接线 */}
              {index < steps.length - 1 && (
                <div className="hidden xl:block absolute top-12 left-[calc(50%+2rem)] w-[calc(100%-4rem)] h-0.5 bg-border" />
              )}

              {/* 步骤卡片 */}
              <div className="relative bg-card rounded-lg p-6 border border-border hover:border-primary transition-colors">
                {/* 步骤编号 */}
                <div className={cn(
                  'w-12 h-12 rounded-full flex items-center justify-center mb-4 mx-auto',
                  step.color,
                  'text-white font-bold text-lg'
                )}>
                  {step.number}
                </div>

                {/* 步骤内容 */}
                <div className="text-center space-y-2">
                  <h3 className={cn('font-semibold text-base', step.textColor)}>
                    {step.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
