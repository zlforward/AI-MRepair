import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { DetectionResult } from '@/types/types';
import { DEFECT_TYPE_LABELS, SEVERITY_COLORS } from '@/types/types';
import { cn } from '@/lib/utils';

interface TimelineProps {
  results: DetectionResult[];
  duration: number;
  onSelectResult?: (result: DetectionResult) => void;
}

export default function Timeline({ results, duration, onSelectResult }: TimelineProps) {
  // 将时间转换为百分比位置
  const getPosition = (time: number) => {
    return (time / duration) * 100;
  };

  // 将时间转换为宽度百分比
  const getWidth = (startTime: number, endTime: number) => {
    return ((endTime - startTime) / duration) * 100;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">时间轴视图</CardTitle>
        <p className="text-xs text-muted-foreground">
          视频总时长: {duration.toFixed(1)}s
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* 时间刻度 */}
          <div className="relative h-8 bg-muted rounded">
            <div className="absolute inset-0 flex justify-between items-center px-2 text-xs text-muted-foreground">
              <span>0s</span>
              <span>{(duration / 4).toFixed(0)}s</span>
              <span>{(duration / 2).toFixed(0)}s</span>
              <span>{(duration * 3 / 4).toFixed(0)}s</span>
              <span>{duration.toFixed(0)}s</span>
            </div>
          </div>

          {/* 问题标记 */}
          <div className="relative h-32 bg-muted/30 rounded border border-border">
            {results.map((result) => {
              const left = getPosition(result.start_time);
              const width = getWidth(result.start_time, result.end_time);

              return (
                <div
                  key={result.id}
                  className={cn(
                    'absolute h-8 rounded cursor-pointer transition-all hover:h-10 hover:z-10',
                    'flex items-center justify-center text-xs font-medium',
                    SEVERITY_COLORS[result.severity],
                    'bg-current/20 border-2 border-current'
                  )}
                  style={{
                    left: `${left}%`,
                    width: `${Math.max(width, 2)}%`,
                    top: '50%',
                    transform: 'translateY(-50%)'
                  }}
                  onClick={() => onSelectResult?.(result)}
                  title={result.description}
                >
                  {width > 5 && (
                    <span className="truncate px-1">
                      {DEFECT_TYPE_LABELS[result.defect_type]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* 图例 */}
          <div className="flex flex-wrap gap-4 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-destructive/20 border-2 border-destructive" />
              <span className="text-muted-foreground">严重</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-chart-5/20 border-2 border-chart-5" />
              <span className="text-muted-foreground">中等</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-chart-4/20 border-2 border-chart-4" />
              <span className="text-muted-foreground">轻微</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
