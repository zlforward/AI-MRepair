// 统一的检测页面（合并检测进度和结果）
import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Play, CheckCircle2, AlertCircle, ArrowRight, ArrowLeft, 
  Terminal, Clock, FileVideo, Sparkles 
} from 'lucide-react';
import { getVideoById, getDetectionResultsByVideoId, createDetectionResult } from '@/db/api';
import { detectVideoDefects, type DoubaoApiLog } from '@/services/doubao';
import ProcessFlow from '@/components/video/ProcessFlow';
import IssueList from '@/components/video/IssueList';
import Timeline from '@/components/video/Timeline';
import FrameExtractor from '@/components/video/FrameExtractor';
import type { Video, DetectionResult } from '@/types/types';

export default function DetectionPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const videoId = searchParams.get('videoId');

  const [video, setVideo] = useState<Video | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'detecting' | 'completed' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<DetectionResult[]>([]);
  const [apiLogs, setApiLogs] = useState<DoubaoApiLog[]>([]);

  useEffect(() => {
    if (videoId) {
      loadVideo();
      loadResults();
    }
  }, [videoId]);

  const loadVideo = async () => {
    if (!videoId) return;
    const videoData = await getVideoById(videoId);
    if (videoData) {
      setVideo(videoData);
    }
  };

  const loadResults = async () => {
    if (!videoId) return;
    const resultsData = await getDetectionResultsByVideoId(videoId);
    if (resultsData && resultsData.length > 0) {
      setResults(resultsData);
      setStatus('completed');
    }
  };

  const handleStartDetection = async () => {
    if (!video || !video.storage_path) {
      setError('视频信息不完整');
      return;
    }

    setDetecting(true);
    setStatus('detecting');
    setProgress(0);
    setError(null);
    setApiLogs([]);

    try {
      setProgress(20);

      // 调用豆包API检测
      const requestBodyPreview = {
        model: import.meta.env.VITE_DOUBAO_MODEL,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'video_url',
                video_url: { url: video.storage_path }
              },
              {
                type: 'text',
                text: '请检测该视频中的穿帮镜头，并以JSON格式输出结果。'
              }
            ]
          }
        ],
        temperature: 0.1,
        stream: true
      };
      setApiLogs(prev => [
        ...prev,
        { requestBody: requestBodyPreview, requestTime: new Date().toISOString() }
      ]);
      const defects = await detectVideoDefects(
        video.storage_path,
        (log) => {
          setApiLogs(prev => [...prev, log]);
        }
      );

      setProgress(60);

      // 保存检测结果到数据库
      const savedResults: DetectionResult[] = [];
      for (const defect of defects) {
        const result = await createDetectionResult({
          video_id: video.id,
          defect_type: defect.defect_type,
          severity: defect.severity,
          start_time: defect.start_time,
          end_time: defect.end_time,
          start_frame: defect.start_frame,
          end_frame: defect.end_frame,
          bbox_x: defect.bbox?.x,
          bbox_y: defect.bbox?.y,
          bbox_width: defect.bbox?.width,
          bbox_height: defect.bbox?.height,
          description: defect.description,
          confidence: defect.confidence,
          status: 'detected'
        });
        if (result) {
          savedResults.push(result);
        }
      }

      setProgress(100);
      setResults(savedResults);
      setStatus('completed');
    } catch (err) {
      console.error('检测失败:', err);
      setError(err instanceof Error ? err.message : '检测失败');
      setStatus('error');
    } finally {
      setDetecting(false);
    }
  };

  if (!videoId) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>错误</AlertTitle>
          <AlertDescription>未指定视频ID</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto p-4 xl:p-6 space-y-6">
        {/* 页面标题 */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary via-tech-cyan to-tech-green bg-clip-text text-transparent">
              AI智能检测
            </h1>
            <p className="text-muted-foreground mt-1">基于豆包1.8物理世界理解能力</p>
          </div>
          <Button variant="outline" onClick={() => navigate('/')}>
            返回首页
          </Button>
        </div>

        {/* 流程指示 */}
        <ProcessFlow />

        {/* 视频信息 */}
        {video && (
          <Card className="border-primary/20 bg-card/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileVideo className="w-5 h-5 text-primary" />
                视频信息
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">文件名</p>
                  <p className="font-medium truncate">{video.filename}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">时长</p>
                  <p className="font-medium">{video.duration?.toFixed(1)}秒</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">分辨率</p>
                  <p className="font-medium">{video.resolution}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">帧率</p>
                  <p className="font-medium">{video.frame_rate} fps</p>
                </div>
              </div>

              {/* 视频预览 */}
              {video.storage_path && status !== 'idle' && (
                <div className="mt-4">
                  <video 
                    src={video.storage_path} 
                    controls 
                    className="w-full max-w-2xl mx-auto rounded-lg"
                    crossOrigin="anonymous"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* 检测控制 */}
        {status === 'idle' && (
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-tech-cyan/5">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold">准备开始AI检测</h3>
                  <p className="text-muted-foreground mt-2">
                    系统将使用豆包1.8 API分析视频中的穿帮镜头
                  </p>
                </div>
                <Button 
                  onClick={handleStartDetection} 
                  size="lg" 
                  className="gap-2"
                  disabled={detecting}
                >
                  <Play className="w-5 h-5" />
                  开始智能检测
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 检测进度 */}
        {detecting && (
          <Card className="border-primary/20 bg-card/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary animate-spin" />
                正在检测中...
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">检测进度</span>
                  <span className="font-semibold text-primary">{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>

              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-2xl font-bold text-primary">1</p>
                  <p className="text-xs text-muted-foreground mt-1">上传完成</p>
                </div>
                <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                  <p className="text-2xl font-bold text-primary">2</p>
                  <p className="text-xs text-muted-foreground mt-1">AI分析中</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-2xl font-bold text-muted-foreground">3</p>
                  <p className="text-xs text-muted-foreground mt-1">等待完成</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* API调用日志 */}
        {apiLogs.length > 0 && (
          <Card className="border-primary/20 bg-card/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-tech-cyan" />
                豆包API调用日志
              </CardTitle>
            </CardHeader>
            <CardContent>
              {apiLogs.map((log, index) => (
                <div key={index} className="space-y-3 mb-4 last:mb-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline">{log.requestTime}</Badge>
                    {log.status && (
                      <Badge className={log.status === 200 ? 'bg-green-500/20 text-green-600' : 'bg-red-500/20 text-red-600'}>
                        状态码: {log.status}
                      </Badge>
                    )}
                    {log.duration && (
                      <Badge variant="secondary">耗时: {log.duration}ms</Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <ArrowRight className="w-4 h-4 text-tech-cyan" />
                        <span className="text-sm font-medium">请求报文</span>
                      </div>
                      <ScrollArea className="h-32 rounded border bg-muted/50 p-3">
                        <pre className="text-xs">{JSON.stringify(log.requestBody, null, 2)}</pre>
                      </ScrollArea>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <ArrowLeft className="w-4 h-4 text-tech-green" />
                        <span className="text-sm font-medium">响应报文</span>
                      </div>
                      <ScrollArea className="h-32 rounded border bg-muted/50 p-3">
                        <pre className="text-xs">{JSON.stringify(log.responseBody, null, 2)}</pre>
                      </ScrollArea>
                    </div>
                  </div>

                  {log.error && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{log.error}</AlertDescription>
                    </Alert>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* 检测完成 */}
        {status === 'completed' && results.length > 0 && (
          <>
            <Card className="border-green-500/20 bg-green-500/5">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-10 h-10 text-green-600" />
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold">检测完成</h3>
                    <p className="text-sm text-muted-foreground">
                      共检测到 {results.length} 个穿帮问题
                    </p>
                  </div>
                  <Button onClick={() => navigate(`/repair?videoId=${videoId}`)} className="gap-2">
                    开始修复
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* 时间轴 */}
            <Timeline results={results} duration={video?.duration || 0} />

            {/* 问题列表 */}
            <IssueList results={results} />

            {/* 错误帧提取 */}
            {video?.storage_path && (
              <Card className="border-primary/20 bg-card/50 backdrop-blur">
                <CardHeader>
                  <CardTitle>错误帧预览</CardTitle>
                </CardHeader>
                <CardContent>
                  <FrameExtractor 
                    videoUrl={video.storage_path}
                    defects={results.map(r => ({
                      defect_type: r.defect_type as string,
                      severity: r.severity as string,
                      start_time: r.start_time,
                      end_time: r.end_time,
                      start_frame: r.start_frame,
                      end_frame: r.end_frame,
                      description: r.description || '',
                      confidence: r.confidence || 0,
                      bbox: (r.bbox_x !== null && r.bbox_x !== undefined && 
                             r.bbox_y !== null && r.bbox_y !== undefined) ? {
                        x: r.bbox_x,
                        y: r.bbox_y,
                        width: r.bbox_width || 0,
                        height: r.bbox_height || 0
                      } : undefined
                    }))}
                  />
                </CardContent>
              </Card>
            )}
          </>
        )}

        {/* 错误状态 */}
        {status === 'error' && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>检测失败</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}
