import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Wrench } from 'lucide-react';
import { getVideoById, getDetectionResultsByVideoId, getDetectionStats } from '@/db/api';
import type { Video, DetectionResult, DetectionStats } from '@/types/types';
import { DEFECT_TYPE_LABELS, SEVERITY_LABELS, SEVERITY_COLORS } from '@/types/types';
import IssueList from '@/components/video/IssueList';
import Timeline from '@/components/video/Timeline';
import StatisticsChart from '@/components/video/StatisticsChart';

export default function DetectionResultPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const videoId = searchParams.get('videoId');

  const [video, setVideo] = useState<Video | null>(null);
  const [results, setResults] = useState<DetectionResult[]>([]);
  const [stats, setStats] = useState<DetectionStats | null>(null);
  const [selectedResult, setSelectedResult] = useState<DetectionResult | null>(null);

  useEffect(() => {
    if (!videoId) {
      navigate('/');
      return;
    }

    loadData();
  }, [videoId]);

  const loadData = async () => {
    if (!videoId) return;

    try {
      const [videoData, resultsData, statsData] = await Promise.all([
        getVideoById(videoId),
        getDetectionResultsByVideoId(videoId),
        getDetectionStats(videoId)
      ]);

      setVideo(videoData);
      setResults(resultsData);
      setStats(statsData);
    } catch (error) {
      console.error('加载数据失败:', error);
    }
  };

  const handleStartRepair = () => {
    navigate(`/repair?videoId=${videoId}`);
  };

  return (
    <MainLayout>
      <div className="container max-w-7xl mx-auto p-6 xl:p-8 space-y-6">
        {/* 页面标题 */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">检测结果</h1>
            <p className="text-muted-foreground">
              {video?.filename || '正在加载...'}
            </p>
          </div>
          <Button size="lg" onClick={handleStartRepair} className="gap-2">
            <Wrench className="w-5 h-5" />
            开始智能修复
          </Button>
        </div>

        {/* 统计概览 */}
        {stats && (
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  检测到的问题
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-foreground">{stats.total_defects}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  严重问题
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-destructive">{stats.by_severity.severe}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  待修复
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-chart-4">{stats.pending_count}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  已修复
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-tech-green">{stats.repaired_count}</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* 主内容区 */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* 左侧：问题列表和时间轴 */}
          <div className="xl:col-span-2 space-y-6">
            <Tabs defaultValue="list" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="list">问题列表</TabsTrigger>
                <TabsTrigger value="timeline">时间轴</TabsTrigger>
              </TabsList>

              <TabsContent value="list" className="mt-4">
                <IssueList 
                  results={results} 
                  onSelectResult={setSelectedResult}
                  selectedId={selectedResult?.id}
                />
              </TabsContent>

              <TabsContent value="timeline" className="mt-4">
                <Timeline 
                  results={results}
                  duration={video?.duration || 100}
                  onSelectResult={setSelectedResult}
                />
              </TabsContent>
            </Tabs>
          </div>

          {/* 右侧：详情和统计 */}
          <div className="space-y-6">
            {/* 选中问题详情 */}
            {selectedResult ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">问题详情</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">类型</p>
                    <Badge variant="outline" className="text-sm">
                      {DEFECT_TYPE_LABELS[selectedResult.defect_type]}
                    </Badge>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">严重程度</p>
                    <Badge className={SEVERITY_COLORS[selectedResult.severity]}>
                      {SEVERITY_LABELS[selectedResult.severity]}
                    </Badge>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">时间范围</p>
                    <p className="text-sm font-medium">
                      {selectedResult.start_time.toFixed(1)}s - {selectedResult.end_time.toFixed(1)}s
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">帧范围</p>
                    <p className="text-sm font-medium">
                      第 {selectedResult.start_frame} - {selectedResult.end_frame} 帧
                    </p>
                  </div>

                  {selectedResult.description && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">问题描述</p>
                      <p className="text-sm">{selectedResult.description}</p>
                    </div>
                  )}

                  {selectedResult.confidence && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">置信度</p>
                      <p className="text-sm font-medium">
                        {(selectedResult.confidence * 100).toFixed(0)}%
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground text-center">
                    点击左侧问题查看详情
                  </p>
                </CardContent>
              </Card>
            )}

            {/* 统计图表 */}
            {stats && <StatisticsChart stats={stats} />}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
