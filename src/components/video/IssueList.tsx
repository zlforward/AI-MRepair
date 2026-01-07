import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Clock, MapPin } from 'lucide-react';
import type { DetectionResult } from '@/types/types';
import { DEFECT_TYPE_LABELS, SEVERITY_LABELS, SEVERITY_COLORS } from '@/types/types';
import { cn } from '@/lib/utils';

interface IssueListProps {
  results: DetectionResult[];
  onSelectResult?: (result: DetectionResult) => void;
  selectedId?: string;
}

export default function IssueList({ results, onSelectResult, selectedId }: IssueListProps) {
  if (results.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">暂无检测结果</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <ScrollArea className="h-[600px]">
      <div className="space-y-3">
        {results.map((result) => (
          <Card
            key={result.id}
            className={cn(
              'cursor-pointer transition-all hover:shadow-md',
              selectedId === result.id && 'border-primary ring-2 ring-primary/20'
            )}
            onClick={() => onSelectResult?.(result)}
          >
            <CardContent className="pt-4">
              <div className="space-y-3">
                {/* 标题和标签 */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="text-xs">
                      {DEFECT_TYPE_LABELS[result.defect_type]}
                    </Badge>
                    <Badge className={cn('text-xs', SEVERITY_COLORS[result.severity])}>
                      {SEVERITY_LABELS[result.severity]}
                    </Badge>
                  </div>
                  {result.confidence && (
                    <span className="text-xs text-muted-foreground">
                      {(result.confidence * 100).toFixed(0)}%
                    </span>
                  )}
                </div>

                {/* 描述 */}
                {result.description && (
                  <p className="text-sm text-foreground line-clamp-2">
                    {result.description}
                  </p>
                )}

                {/* 时间和位置信息 */}
                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>
                      {result.start_time.toFixed(1)}s - {result.end_time.toFixed(1)}s
                    </span>
                  </div>
                  {result.bbox_x !== undefined && (
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      <span>
                        ({result.bbox_x}, {result.bbox_y})
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </ScrollArea>
  );
}
