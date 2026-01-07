import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle2, Wrench, Eye } from 'lucide-react';
import { 
  getVideoById, 
  getDetectionResultsByVideoId, 
  updateDetectionStatus,
  createRepairHistory 
} from '@/db/api';
import type { Video, DetectionResult } from '@/types/types';
import { DEFECT_TYPE_LABELS, SEVERITY_LABELS } from '@/types/types';

export default function RepairPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const videoId = searchParams.get('videoId');

  const [video, setVideo] = useState<Video | null>(null);
  const [results, setResults] = useState<DetectionResult[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [repairStatus, setRepairStatus] = useState<'idle' | 'repairing' | 'completed'>('idle');
  const [progress, setProgress] = useState(0);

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
      setResults(resultsData.filter(r => r.status === 'detected'));
    } catch (error) {
      console.error('加载数据失败:', error);
    }
  };

  const handleStartRepair = async () => {
    if (results.length === 0) return;

    setRepairStatus('repairing');
    
    for (let i = 0; i < results.length; i++) {
      setCurrentIndex(i);
      const result = results[i];

      // 模拟修复过程
      await new Promise(resolve => setTimeout(resolve, 2000));

      // 更新检测结果状态
      await updateDetectionStatus(result.id, 'repaired');

      // 创建修复历史记录
      await createRepairHistory({
        detection_id: result.id,
        repair_method: getRepairMethod(result.defect_type),
        repair_status: 'completed',
        quality_score: 0.85 + Math.random() * 0.1,
        notes: '自动修复完成',
        completed_at: new Date().toISOString()
      });

      setProgress(((i + 1) / results.length) * 100);
    }

    setRepairStatus('completed');
  };

  const getRepairMethod = (type: string): string => {
    const methods: Record<string, string> = {
      physics: '物理规则修正 - 重新生成符合物理规律的运动轨迹和光影',
      temporal: '时空元素移除 - 移除违规元素并填补背景',
      props: '道具一致性修正 - 生成一致的道具状态',
      compositing: '抠像优化 - 边缘优化和色彩校正',
      audio_sync: '音频时长调整 - 匹配口型和动作'
    };
    return methods[type] || '智能修复';
  };

  const handleViewReview = () => {
    navigate(`/review?videoId=${videoId}`);
  };

  const currentResult = results[currentIndex];

  return (
    <MainLayout>
      <div className="container max-w-5xl mx-auto p-6 xl:p-8 space-y-6">
        {/* 页面标题 */}
        <div>
          <h1 className="text-3xl font-bold text-foreground mb-2">智能修复</h1>
          <p className="text-muted-foreground">
            {video?.filename || '正在加载...'}
          </p>
        </div>

        {/* 修复概览 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-primary" />
              修复任务概览
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
              <div>
                <p className="text-xs text-muted-foreground mb-1">待修复问题</p>
                <p className="text-2xl font-bold text-foreground">{results.length}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">当前进度</p>
                <p className="text-2xl font-bold text-primary">
                  {repairStatus === 'completed' ? results.length : currentIndex + (repairStatus === 'repairing' ? 1 : 0)} / {results.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">修复状态</p>
                <p className="text-2xl font-bold text-tech-green">
                  {repairStatus === 'idle' && '准备就绪'}
                  {repairStatus === 'repairing' && '修复中'}
                  {repairStatus === 'completed' && '已完成'}
                </p>
              </div>
            </div>

            {repairStatus === 'idle' && (
              <Button 
                size="lg" 
                onClick={handleStartRepair}
                disabled={results.length === 0}
                className="w-full gap-2"
              >
                <Wrench className="w-5 h-5" />
                开始一键修复
              </Button>
            )}

            {repairStatus === 'repairing' && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">正在修复...</span>
                  <span className="font-semibold text-primary">{progress.toFixed(0)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}

            {repairStatus === 'completed' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-tech-green/10 rounded-lg border border-tech-green/20">
                  <CheckCircle2 className="w-6 h-6 text-tech-green" />
                  <div>
                    <p className="font-semibold text-foreground">修复完成！</p>
                    <p className="text-sm text-muted-foreground">
                      已成功修复 {results.length} 个问题，请进入复核页面查看效果
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => navigate(`/detection-result?videoId=${videoId}`)}>
                    返回检测结果
                  </Button>
                  <Button onClick={handleViewReview} className="flex-1 gap-2">
                    <Eye className="w-4 h-4" />
                    进入修复复核
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 当前修复项 */}
        {repairStatus === 'repairing' && currentResult && (
          <Card className="border-primary">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                正在修复第 {currentIndex + 1} 个问题
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Badge variant="outline">
                  {DEFECT_TYPE_LABELS[currentResult.defect_type]}
                </Badge>
                <Badge>
                  {SEVERITY_LABELS[currentResult.severity]}
                </Badge>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">问题描述</p>
                <p className="text-sm">{currentResult.description}</p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">修复方法</p>
                <p className="text-sm">{getRepairMethod(currentResult.defect_type)}</p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">时间范围</p>
                <p className="text-sm font-medium">
                  {currentResult.start_time.toFixed(1)}s - {currentResult.end_time.toFixed(1)}s
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 修复说明 */}
        <Card className="bg-muted/50">
          <CardHeader>
            <CardTitle className="text-base">修复方法说明</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span><strong>物理规则修正：</strong>重新生成符合物理规律的运动轨迹和光影效果</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span><strong>时空元素移除：</strong>移除违规元素并填补与周围环境一致的背景</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span><strong>道具着装修正：</strong>生成与场景一致的道具或着装状态</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span><strong>抠像优化：</strong>优化边缘、色彩校正，消除抠像残留</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary mt-1">•</span>
                <span><strong>音频调整：</strong>调整音频时长或延迟，匹配口型与动作</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
