import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { DetectionResult } from '@/types/types';

interface ComparisonViewerProps {
  result: DetectionResult;
}

export default function ComparisonViewer({ result }: ComparisonViewerProps) {
  // 模拟修复前后的帧图片
  const beforeImage = 'https://images.unsplash.com/photo-1574267432644-f610f5b45ad4?w=800&h=450&fit=crop';
  const afterImage = 'https://images.unsplash.com/photo-1574267432644-f610f5b45ad4?w=800&h=450&fit=crop&brightness=1.1';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">修复前后对比</CardTitle>
        <p className="text-xs text-muted-foreground">
          时间: {result.start_time.toFixed(1)}s - {result.end_time.toFixed(1)}s
        </p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="comparison" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="comparison">对比视图</TabsTrigger>
            <TabsTrigger value="before">修复前</TabsTrigger>
            <TabsTrigger value="after">修复后</TabsTrigger>
          </TabsList>

          <TabsContent value="comparison" className="mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-center text-muted-foreground">修复前</p>
                <div className="relative aspect-video bg-muted rounded-lg overflow-hidden border border-border">
                  <img
                    src={beforeImage}
                    alt="修复前"
                    className="w-full h-full object-cover"
                  />
                  {/* 标注框 */}
                  {result.bbox_x !== undefined && (
                    <div
                      className="absolute border-2 border-destructive bg-destructive/10"
                      style={{
                        left: `${(result.bbox_x / 1920) * 100}%`,
                        top: `${(result.bbox_y! / 1080) * 100}%`,
                        width: `${(result.bbox_width! / 1920) * 100}%`,
                        height: `${(result.bbox_height! / 1080) * 100}%`
                      }}
                    />
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-center text-tech-green">修复后</p>
                <div className="relative aspect-video bg-muted rounded-lg overflow-hidden border border-tech-green">
                  <img
                    src={afterImage}
                    alt="修复后"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="before" className="mt-4">
            <div className="space-y-2">
              <div className="relative aspect-video bg-muted rounded-lg overflow-hidden border border-border">
                <img
                  src={beforeImage}
                  alt="修复前"
                  className="w-full h-full object-cover"
                />
                {result.bbox_x !== undefined && (
                  <div
                    className="absolute border-2 border-destructive bg-destructive/10"
                    style={{
                      left: `${(result.bbox_x / 1920) * 100}%`,
                      top: `${(result.bbox_y! / 1080) * 100}%`,
                      width: `${(result.bbox_width! / 1920) * 100}%`,
                      height: `${(result.bbox_height! / 1080) * 100}%`
                    }}
                  />
                )}
              </div>
              <p className="text-sm text-muted-foreground text-center">
                问题区域已用红框标注
              </p>
            </div>
          </TabsContent>

          <TabsContent value="after" className="mt-4">
            <div className="space-y-2">
              <div className="relative aspect-video bg-muted rounded-lg overflow-hidden border border-tech-green">
                <img
                  src={afterImage}
                  alt="修复后"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-sm text-muted-foreground text-center">
                问题已修复，画面自然融合
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
