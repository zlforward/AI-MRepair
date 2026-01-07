import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { getVideoById, createDetectionResults } from '@/db/api';
import type { Video, DetectionResult } from '@/types/types';

export default function DetectionProgressPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const videoId = searchParams.get('videoId');

  const [video, setVideo] = useState<Video | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'detecting' | 'completed' | 'error'>('detecting');
  const [currentStep, setCurrentStep] = useState('正在解析视频...');

  useEffect(() => {
    if (!videoId) {
      navigate('/');
      return;
    }

    loadVideo();
    simulateDetection();
  }, [videoId]);

  const loadVideo = async () => {
    if (!videoId) return;
    
    try {
      const data = await getVideoById(videoId);
      setVideo(data);
    } catch (error) {
      console.error('加载视频失败:', error);
      setStatus('error');
    }
  };

  const simulateDetection = async () => {
    const steps = [
      { progress: 10, text: '正在解析视频元数据...' },
      { progress: 25, text: '正在提取关键帧序列...' },
      { progress: 40, text: '正在进行物理规则检测...' },
      { progress: 55, text: '正在分析时空一致性...' },
      { progress: 70, text: '正在检测道具着装问题...' },
      { progress: 85, text: '正在识别后期合成瑕疵...' },
      { progress: 95, text: '正在验证音视频同步...' },
      { progress: 100, text: '检测完成！' }
    ];

    for (const step of steps) {
      await new Promise(resolve => setTimeout(resolve, 1500));
      setProgress(step.progress);
      setCurrentStep(step.text);
    }

    // 模拟生成检测结果
    if (videoId) {
      await generateMockDetectionResults(videoId);
    }

    setStatus('completed');
  };

  const generateMockDetectionResults = async (videoId: string) => {
    const mockResults: Omit<DetectionResult, 'id' | 'created_at'>[] = [
      {
        video_id: videoId,
        defect_type: 'physics',
        severity: 'severe',
        start_frame: 120,
        end_frame: 145,
        start_time: 4.8,
        end_time: 5.8,
        bbox_x: 320,
        bbox_y: 180,
        bbox_width: 280,
        bbox_height: 200,
        description: '物体运动轨迹违背重力规律，杯子悬浮在空中',
        confidence: 0.92,
        status: 'detected'
      },
      {
        video_id: videoId,
        defect_type: 'temporal',
        severity: 'moderate',
        start_frame: 580,
        end_frame: 620,
        start_time: 23.2,
        end_time: 24.8,
        bbox_x: 150,
        bbox_y: 100,
        bbox_width: 180,
        bbox_height: 150,
        description: '古装场景中出现现代手表',
        confidence: 0.88,
        status: 'detected'
      },
      {
        video_id: videoId,
        defect_type: 'props',
        severity: 'minor',
        start_frame: 890,
        end_frame: 920,
        start_time: 35.6,
        end_time: 36.8,
        bbox_x: 450,
        bbox_y: 250,
        bbox_width: 120,
        bbox_height: 100,
        description: '人物手中道具突然消失',
        confidence: 0.85,
        status: 'detected'
      },
      {
        video_id: videoId,
        defect_type: 'compositing',
        severity: 'moderate',
        start_frame: 1250,
        end_frame: 1280,
        start_time: 50.0,
        end_time: 51.2,
        bbox_x: 200,
        bbox_y: 300,
        bbox_width: 350,
        bbox_height: 280,
        description: '绿幕抠像边缘残留，人物轮廓有绿色溢出',
        confidence: 0.90,
        status: 'detected'
      },
      {
        video_id: videoId,
        defect_type: 'audio_sync',
        severity: 'severe',
        start_frame: 1580,
        end_frame: 1650,
        start_time: 63.2,
        end_time: 66.0,
        description: '人物口型与台词音频不同步，延迟约0.5秒',
        confidence: 0.94,
        status: 'detected'
      }
    ];

    try {
      await createDetectionResults(mockResults);
    } catch (error) {
      console.error('创建检测结果失败:', error);
    }
  };

  const handleViewResults = () => {
    navigate(`/detection-result?videoId=${videoId}`);
  };

  return (
    <MainLayout>
      <div className="container max-w-4xl mx-auto p-6 xl:p-8">
        <div className="space-y-6">
          {/* 页面标题 */}
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">智能检测进行中</h1>
            <p className="text-muted-foreground">
              {video?.filename || '正在加载视频信息...'}
            </p>
          </div>

          {/* 检测进度卡片 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {status === 'detecting' && <Loader2 className="w-5 h-5 animate-spin text-primary" />}
                {status === 'completed' && <CheckCircle2 className="w-5 h-5 text-tech-green" />}
                {status === 'error' && <AlertCircle className="w-5 h-5 text-destructive" />}
                {status === 'detecting' && '正在检测'}
                {status === 'completed' && '检测完成'}
                {status === 'error' && '检测失败'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* 进度条 */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{currentStep}</span>
                  <span className="font-semibold text-primary">{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>

              {/* 视频信息 */}
              {video && (
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">格式</p>
                    <p className="font-medium">{video.format.toUpperCase()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">分辨率</p>
                    <p className="font-medium">{video.resolution || '1920x1080'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">帧率</p>
                    <p className="font-medium">{video.frame_rate || 25} fps</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">时长</p>
                    <p className="font-medium">{video.duration ? `${Math.floor(video.duration)}s` : '-'}</p>
                  </div>
                </div>
              )}

              {/* 完成后的操作按钮 */}
              {status === 'completed' && (
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => navigate('/')}>
                    返回首页
                  </Button>
                  <Button onClick={handleViewResults} className="gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    查看检测结果
                  </Button>
                </div>
              )}

              {/* 错误提示 */}
              {status === 'error' && (
                <div className="flex justify-end">
                  <Button onClick={() => navigate('/')}>
                    返回首页
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 检测说明 */}
          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle className="text-base">检测内容说明</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span><strong>物理规则检测：</strong>分析物体运动轨迹、光影一致性、力学状态合理性</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span><strong>时空逻辑检测：</strong>识别不符合场景时空背景的元素</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span><strong>道具着装检测：</strong>跟踪关键道具和人物着装状态变化</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span><strong>后期合成检测：</strong>识别抠像残留、特效融合、字幕水印问题</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span><strong>音视频同步检测：</strong>检测口型、动作音效、背景音匹配度</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
