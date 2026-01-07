import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle2, Download, ArrowLeft, ArrowRight } from 'lucide-react';
import { 
  getVideoById, 
  getDetectionResultsByVideoId,
  updateDetectionStatus 
} from '@/db/api';
import type { Video, DetectionResult } from '@/types/types';
import { DEFECT_TYPE_LABELS, SEVERITY_LABELS } from '@/types/types';
import ComparisonViewer from '@/components/video/ComparisonViewer';

export default function ReviewPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const videoId = searchParams.get('videoId');

  const [video, setVideo] = useState<Video | null>(null);
  const [results, setResults] = useState<DetectionResult[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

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
      const [videoData, resultsData] = await Promise.all([
        getVideoById(videoId),
        getDetectionResultsByVideoId(videoId)
      ]);

      setVideo(videoData);
      setResults(resultsData.filter(r => r.status === 'repaired'));
    } catch (error) {
      console.error('加载数据失败:', error);
    }
  };

  const handleVerify = async (resultId: string) => {
    try {
      await updateDetectionStatus(resultId, 'verified');
      // 重新加载数据
      await loadData();
    } catch (error) {
      console.error('验证失败:', error);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (currentIndex < results.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleCompleteReview = () => {
    navigate(`/report?videoId=${videoId}`);
  };

  const currentResult = results[currentIndex];
  const verifiedCount = results.filter(r => r.status === 'verified').length;

  return (
    <MainLayout>
      <div className="container max-w-7xl mx-auto p-6 xl:p-8 space-y-6">
        {/* 页面标题 */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">修复复核</h1>
            <p className="text-muted-foreground">
              {video?.filename || '正在加载...'}
            </p>
          </div>
          <Button size="lg" onClick={handleCompleteReview} className="gap-2">
            <Download className="w-5 h-5" />
            完成复核，生成报告
          </Button>
        </div>

        {/* 复核进度 */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col xl:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="text-center">
                  <p className="text-3xl font-bold text-foreground">{verifiedCount}</p>
                  <p className="text-xs text-muted-foreground">已验证</p>
                </div>
                <div className="text-muted-foreground">/</div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-muted-foreground">{results.length}</p>
                  <p className="text-xs text-muted-foreground">总计</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrevious}
                  disabled={currentIndex === 0}
                >
                  <ArrowLeft className="w-4 h-4" />
                </Button>
                <span className="text-sm text-muted-foreground px-4">
                  {currentIndex + 1} / {results.length}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNext}
                  disabled={currentIndex === results.length - 1}
                >
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 对比查看器 */}
        {currentResult && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* 左侧：对比视图 */}
            <div className="xl:col-span-2">
              <ComparisonViewer result={currentResult} />
            </div>

            {/* 右侧：详情和操作 */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">问题详情</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">类型</p>
                    <Badge variant="outline">
                      {DEFECT_TYPE_LABELS[currentResult.defect_type]}
                    </Badge>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-2">严重程度</p>
                    <Badge>
                      {SEVERITY_LABELS[currentResult.severity]}
                    </Badge>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">时间范围</p>
                    <p className="text-sm font-medium">
                      {currentResult.start_time.toFixed(1)}s - {currentResult.end_time.toFixed(1)}s
                    </p>
                  </div>

                  {currentResult.description && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">问题描述</p>
                      <p className="text-sm">{currentResult.description}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">修复状态</p>
                    <Badge variant={currentResult.status === 'verified' ? 'default' : 'secondary'}>
                      {currentResult.status === 'verified' ? '已验证' : '待验证'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">复核操作</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {currentResult.status !== 'verified' ? (
                    <>
                      <Button 
                        className="w-full gap-2"
                        onClick={() => handleVerify(currentResult.id)}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        确认修复效果
                      </Button>
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => navigate(`/repair?videoId=${videoId}`)}
                      >
                        重新修复
                      </Button>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 p-3 bg-tech-green/10 rounded-lg border border-tech-green/20">
                      <CheckCircle2 className="w-5 h-5 text-tech-green" />
                      <span className="text-sm font-medium text-foreground">已验证通过</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-muted/50">
                <CardHeader>
                  <CardTitle className="text-sm">复核提示</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    <li>• 仔细对比修复前后的画面差异</li>
                    <li>• 检查修复区域是否自然融合</li>
                    <li>• 确认没有引入新的问题</li>
                    <li>• 验证音视频同步是否正常</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {results.length === 0 && (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">
                暂无待复核的修复结果
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
}
