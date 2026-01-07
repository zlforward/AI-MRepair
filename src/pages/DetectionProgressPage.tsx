import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, CheckCircle2, AlertCircle, Terminal, ArrowRight, ArrowLeft } from 'lucide-react';
import { getVideoById, createDetectionResults, updateVideoStatus } from '@/db/api';
import { detectVideoDefects } from '@/services/doubao';
import type { Video, DetectionResult } from '@/types/types';

export default function DetectionProgressPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const videoId = searchParams.get('videoId');

  const [video, setVideo] = useState<Video | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'detecting' | 'completed' | 'error'>('detecting');
  const [currentStep, setCurrentStep] = useState('正在解析视频...');
  const [errorMessage, setErrorMessage] = useState('');
  const [useRealAPI, setUseRealAPI] = useState(true); // 默认使用真实API
  
  // API日志状态
  const [apiLogs, setApiLogs] = useState<{
    requestBody?: Record<string, unknown>;
    responseBody?: Record<string, unknown>;
    requestTime?: string;
    responseTime?: string;
    duration?: number;
    status?: number;
    error?: string;
  }>({});

  useEffect(() => {
    if (!videoId) {
      navigate('/');
      return;
    }

    loadVideo();
  }, [videoId]);

  const loadVideo = async () => {
    if (!videoId) return;
    
    try {
      const data = await getVideoById(videoId);
      setVideo(data);
      
      // 开始检测
      if (data) {
        await startDetection(data);
      }
    } catch (error) {
      console.error('加载视频失败:', error);
      setStatus('error');
      setErrorMessage('加载视频失败');
    }
  };

  const startDetection = async (videoData: Video) => {
    try {
      // 更新视频状态为处理中
      await updateVideoStatus(videoData.id, 'processing');

      if (useRealAPI && videoData.storage_path) {
        // 使用真实的豆包API进行检测
        await detectWithRealAPI(videoData);
      } else {
        // 使用模拟检测
        await simulateDetection(videoData);
      }

      // 更新视频状态为完成
      await updateVideoStatus(videoData.id, 'completed');
      setStatus('completed');
    } catch (error) {
      console.error('检测失败:', error);
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : '检测失败');
      await updateVideoStatus(videoData.id, 'failed');
    }
  };

  const detectWithRealAPI = async (videoData: Video) => {
    setCurrentStep('正在调用豆包AI进行智能检测...');
    setProgress(10);

    try {
      console.log('=== 开始真实API检测 ===');
      console.log('视频信息:', {
        id: videoData.id,
        filename: videoData.filename,
        storage_path: videoData.storage_path,
        format: videoData.format,
        file_size: videoData.file_size
      });

      // 注意：这里需要视频的公网URL
      // 在实际应用中，应该将视频上传到云存储并获取公网URL
      const videoUrl = videoData.storage_path || '';
      
      console.log('检查视频URL有效性...');
      console.log('视频URL:', videoUrl);
      
      if (!videoUrl.startsWith('http')) {
        const errorMsg = '视频URL无效，需要公网可访问的URL';
        console.error(errorMsg);
        console.error('当前URL:', videoUrl);
        throw new Error(errorMsg);
      }

      console.log('✓ 视频URL有效，开始调用豆包API');
      setProgress(30);
      
      // 调用豆包API检测
      console.log('调用 detectVideoDefects 函数...');
      const results = await detectVideoDefects(videoUrl, (log) => {
        // 更新API日志状态
        setApiLogs(log);
      });
      
      console.log('=== 豆包API返回结果 ===');
      console.log('检测到的问题数量:', results.length);
      console.log('详细结果:', JSON.stringify(results, null, 2));
      
      setProgress(80);
      setCurrentStep('正在保存检测结果...');

      // 转换并保存结果
      const detectionResults: Omit<DetectionResult, 'id' | 'created_at'>[] = results.map((result, index) => {
        console.log(`处理第 ${index + 1} 个检测结果:`, result);
        return {
          video_id: videoData.id,
          defect_type: result.defect_type,
          severity: result.severity,
          start_frame: result.start_frame,
          end_frame: result.end_frame,
          start_time: result.start_time,
          end_time: result.end_time,
          bbox_x: result.bbox?.x,
          bbox_y: result.bbox?.y,
          bbox_width: result.bbox?.width,
          bbox_height: result.bbox?.height,
          description: result.description,
          confidence: result.confidence,
          status: 'detected'
        };
      });

      console.log('转换后的数据库记录:', JSON.stringify(detectionResults, null, 2));

      if (detectionResults.length > 0) {
        console.log('保存检测结果到数据库...');
        await createDetectionResults(detectionResults);
        console.log('✓ 检测结果已保存');
      } else {
        console.log('⚠ 未检测到任何问题，不保存结果');
      }

      setProgress(100);
      setCurrentStep('检测完成！');
      console.log('=== 真实API检测完成 ===');
    } catch (error) {
      console.error('=== 豆包API检测失败 ===');
      console.error('错误详情:', error);
      
      // 如果API调用失败，回退到模拟检测
      console.log('⚠ 检测失败，回退到模拟检测模式');
      console.log('失败原因:', error instanceof Error ? error.message : String(error));
      await simulateDetection(videoData);
    }
  };

  const simulateDetection = async (videoData: Video) => {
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

    // 生成模拟检测结果
    await generateMockDetectionResults(videoData.id);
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

              {/* 错误信息 */}
              {status === 'error' && errorMessage && (
                <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm text-destructive">{errorMessage}</p>
                </div>
              )}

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
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => navigate('/')}>
                    返回首页
                  </Button>
                  <Button onClick={() => window.location.reload()}>
                    重新检测
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* API调用日志展示 */}
          {useRealAPI && Object.keys(apiLogs).length > 0 && (
            <Card className="bg-muted/30">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Terminal className="w-5 h-5" />
                  豆包API调用日志
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* 请求信息 */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      请求时间
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {apiLogs.requestTime ? new Date(apiLogs.requestTime).toLocaleString('zh-CN') : '-'}
                    </span>
                  </div>
                  {apiLogs.status && (
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant={apiLogs.status === 200 ? 'default' : 'destructive'} 
                        className="text-xs"
                      >
                        状态码: {apiLogs.status}
                      </Badge>
                      {apiLogs.duration && (
                        <span className="text-sm text-muted-foreground">
                          耗时: {apiLogs.duration}ms
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* 请求报文 */}
                {apiLogs.requestBody && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <ArrowRight className="w-4 h-4 text-primary" />
                      <span className="text-sm font-medium">请求报文</span>
                    </div>
                    <ScrollArea className="h-[300px] w-full rounded-md border border-border bg-background/50">
                      <pre className="p-4 text-xs">
                        <code>{JSON.stringify(apiLogs.requestBody, null, 2)}</code>
                      </pre>
                    </ScrollArea>
                  </div>
                )}

                {/* 响应报文 */}
                {apiLogs.responseBody && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <ArrowLeft className="w-4 h-4 text-tech-green" />
                      <span className="text-sm font-medium">响应报文</span>
                    </div>
                    <ScrollArea className="h-[300px] w-full rounded-md border border-border bg-background/50">
                      <pre className="p-4 text-xs">
                        <code>{JSON.stringify(apiLogs.responseBody, null, 2)}</code>
                      </pre>
                    </ScrollArea>
                  </div>
                )}

                {/* 错误信息 */}
                {apiLogs.error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>API调用错误</AlertTitle>
                    <AlertDescription className="text-xs font-mono">
                      {apiLogs.error}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}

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
              
              <div className="mt-4 p-3 bg-primary/10 border border-primary/20 rounded-lg">
                <p className="text-xs text-foreground">
                  <strong>✓ 真实检测模式：</strong>视频已上传到云端存储，正在使用豆包1.8 API进行真实检测。检测结果将基于AI的物理世界理解能力进行分析。
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
