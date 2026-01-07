import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DetectionStats } from '@/types/types';
import { DEFECT_TYPE_LABELS } from '@/types/types';

interface StatisticsChartProps {
  stats: DetectionStats;
}

export default function StatisticsChart({ stats }: StatisticsChartProps) {
  const typeData = Object.entries(stats.by_type)
    .filter(([_, count]) => count > 0)
    .map(([type, count]) => ({
      type: DEFECT_TYPE_LABELS[type as keyof typeof DEFECT_TYPE_LABELS],
      count,
      percentage: (count / stats.total_defects) * 100
    }));

  const severityData = [
    { label: '严重', count: stats.by_severity.severe, color: 'bg-destructive' },
    { label: '中等', count: stats.by_severity.moderate, color: 'bg-chart-5' },
    { label: '轻微', count: stats.by_severity.minor, color: 'bg-chart-4' }
  ].filter(item => item.count > 0);

  return (
    <div className="space-y-6">
      {/* 问题类型分布 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">问题类型分布</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {typeData.map((item) => (
            <div key={item.type} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-foreground">{item.type}</span>
                <span className="font-semibold text-muted-foreground">{item.count}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${item.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 严重程度分布 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">严重程度分布</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {severityData.map((item) => (
            <div key={item.label} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded ${item.color}`} />
                <span className="text-sm text-foreground">{item.label}</span>
              </div>
              <span className="font-semibold text-foreground">{item.count}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 修复进度 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">修复进度</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-foreground">已修复</span>
              <span className="font-semibold text-tech-green">{stats.repaired_count}</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-tech-green transition-all"
                style={{ width: `${(stats.repaired_count / stats.total_defects) * 100}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-foreground">待修复</span>
              <span className="font-semibold text-chart-4">{stats.pending_count}</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-chart-4 transition-all"
                style={{ width: `${(stats.pending_count / stats.total_defects) * 100}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
