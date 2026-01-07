// 统一的Agent风格界面 - 视频穿帮检测与修复系统
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { 
  Upload, Sparkles, Search, Wrench, Download, CheckCircle2, 
  AlertCircle, Play, Pause, RotateCw, FileVideo, Image as ImageIcon,
  Zap, Terminal, ArrowRight, Clock, History, Home, FileText
} from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { createVideo, createDetectionResult, getVideoById, getDetectionResultsByVideoId, getVideos } from '@/db/api';
import { supabase } from '@/db/supabase';
import { detectVideoDefects, type DoubaoApiLog } from '@/services/doubao';
import FrameExtractor from '@/components/video/FrameExtractor';
import Logo from '@/components/ui/Logo';
import { cn } from '@/lib/utils';
import type { Video } from '@/types/types';

type StepStatus = 'idle' | 'processing' | 'completed' | 'error';

interface Step {
  id: string;
  title: string;
  description: string;
  status: StepStatus;
  icon: React.ComponentType<{ className?: string }>;
  progress?: number;
  error?: string;
  data?: any;
}

interface DefectFrame {
  frameNumber: number;
  timestamp: number;
  imageData: string;
  defectType: string;
  severity: string;
  description: string;
  confidence: number;
  repairStatus?: 'pending' | 'repairing' | 'completed' | 'failed';
  repairedImageUrl?: string;
}

export default function AgentPage() {
  const navigate = useNavigate();
  const [steps, setSteps] = useState<Step[]>([
    { id: 'upload', title: '上传视频', description: '等待上传视频文件', status: 'idle', icon: Upload },
    { id: 'detect', title: 'AI检测', description: '使用豆包1.8分析穿帮镜头', status: 'idle', icon: Search },
    { id: 'extract', title: '提取错误帧', description: '精确定位并标注穿帮位置', status: 'idle', icon: ImageIcon },
    { id: 'repair', title: '智能修复', description: 'AI自动修复穿帮问题', status: 'idle', icon: Wrench },
    { id: 'export', title: '导出结果', description: '下载修复后的内容', status: 'idle', icon: Download }
  ]);

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [videoId, setVideoId] = useState<string>('');
  const [defectFrames, setDefectFrames] = useState<DefectFrame[]>([]);
  const [apiLogs, setApiLogs] = useState<DoubaoApiLog[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [historyVideos, setHistoryVideos] = useState<Video[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);

  // 加载历史记录
  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    const videos = await getVideos(20);
    if (videos) {
      setHistoryVideos(videos);
    }
  };

  // 重置到首页
  const handleReset = () => {
    setSteps(prev => prev.map(step => ({ ...step, status: 'idle', progress: 0 })));
    setCurrentStepIndex(0);
    setVideoFile(null);
    setVideoUrl('');
    setVideoId('');
    setDefectFrames([]);
    setApiLogs([]);
  };

  // 加载历史项目
  const handleLoadHistory = async (video: Video) => {
    handleReset();
    setVideoUrl(video.storage_path || '');
    setVideoId(video.id);
    setVideoFile(null);
    
    // 更新步骤状态
    updateStep('upload', 'completed', 100, '已加载历史视频');
    setCurrentStepIndex(1);

    // 检查是否有检测结果
    const results = await getDetectionResultsByVideoId(video.id);
    if (results && results.length > 0) {
      updateStep('detect', 'completed', 100, `已加载 ${results.length} 个检测结果`);
      setCurrentStepIndex(2);
    }
  };

  // 上传视频
  const onDrop = async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    
    const file = acceptedFiles[0];
    setVideoFile(file);
    
    updateStep('upload', 'processing', 0);
    
    try {
      // 上传到Supabase Storage
      const timestamp = Date.now();
      const fileExt = file.name.split('.').pop();
      const fileName = `${timestamp}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `videos/${fileName}`;

      updateStep('upload', 'processing', 30, '正在上传到云端...');

      const { error: uploadError } = await supabase.storage
        .from('videos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw new Error(`上传失败: ${uploadError.message}`);

      updateStep('upload', 'processing', 60, '获取视频URL...');

      const { data: urlData } = supabase.storage
        .from('videos')
        .getPublicUrl(filePath);

      if (!urlData.publicUrl) throw new Error('获取视频URL失败');

      setVideoUrl(urlData.publicUrl);

      updateStep('upload', 'processing', 80, '保存视频信息...');

      // 创建视频记录
      const video = await createVideo({
        filename: file.name,
        file_size: file.size,
        format: fileExt || 'mp4',
        duration: 0,
        resolution: '1920x1080',
        frame_rate: 25,
        upload_status: 'completed',
        storage_path: urlData.publicUrl
      });

      if (video) {
        setVideoId(video.id);
      }

      updateStep('upload', 'completed', 100, '上传完成');
      setCurrentStepIndex(1);
    } catch (err) {
      updateStep('upload', 'error', 0, err instanceof Error ? err.message : '上传失败');
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'video/*': ['.mp4', '.mov', '.avi', '.mkv'] },
    maxFiles: 1,
    disabled: steps[0].status === 'processing' || steps[0].status === 'completed'
  });

  // 开始检测
  const handleDetect = async () => {
    if (!videoUrl) return;

    updateStep('detect', 'processing', 0, '正在调用豆包API...');
    setApiLogs([]);

    try {
      const defects = await detectVideoDefects(videoUrl, (log) => {
        setApiLogs(prev => [...prev, log]);
      });

      updateStep('detect', 'processing', 80, `检测到 ${defects.length} 个穿帮问题`);

      // 保存检测结果
      for (const defect of defects) {
        await createDetectionResult({
          video_id: videoId,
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
      }

      updateStep('detect', 'completed', 100, `检测完成，发现 ${defects.length} 个问题`);
      
      // 自动进入下一步
      setCurrentStepIndex(2);
      setTimeout(() => handleExtractFrames(), 500);
    } catch (err) {
      updateStep('detect', 'error', 0, err instanceof Error ? err.message : '检测失败');
    }
  };

  // 提取错误帧
  const handleExtractFrames = async () => {
    if (!videoId) return;

    updateStep('extract', 'processing', 0, '正在提取错误帧...');

    try {
      const results = await getDetectionResultsByVideoId(videoId);
      if (!results || results.length === 0) {
        throw new Error('未找到检测结果');
      }

      updateStep('extract', 'processing', 50, '正在标注错误位置...');

      // 这里会由FrameExtractor组件自动处理
      updateStep('extract', 'completed', 100, `已提取 ${results.length} 个错误帧`);
      setCurrentStepIndex(3);
    } catch (err) {
      updateStep('extract', 'error', 0, err instanceof Error ? err.message : '提取失败');
    }
  };

  // 修复所有错误帧
  const handleRepairAll = async () => {
    if (defectFrames.length === 0) return;

    updateStep('repair', 'processing', 0, '开始批量修复...');

    try {
      const totalFrames = defectFrames.length;
      let completedFrames = 0;

      for (const frame of defectFrames) {
        // 更新单个帧的修复状态
        setDefectFrames(prev => prev.map(f => 
          f.frameNumber === frame.frameNumber 
            ? { ...f, repairStatus: 'repairing' }
            : f
        ));

        try {
          // 调用修复API
          const base64Data = frame.imageData.split(',')[1]; // 移除data:image前缀
          const mimeType = frame.imageData.match(/data:(image\/\w+);/)?.[1] || 'image/jpeg';

          const { data, error } = await supabase.functions.invoke('image-repair', {
            body: {
              imageBase64: base64Data,
              mimeType,
              defectDescription: frame.description,
              defectType: frame.defectType
            }
          });

          if (error) throw error;

          if (data.success) {
            setDefectFrames(prev => prev.map(f => 
              f.frameNumber === frame.frameNumber 
                ? { ...f, repairStatus: 'completed', repairedImageUrl: data.imageUrl }
                : f
            ));
          } else {
            throw new Error(data.error || '修复失败');
          }
        } catch (err) {
          console.error(`修复帧 ${frame.frameNumber} 失败:`, err);
          setDefectFrames(prev => prev.map(f => 
            f.frameNumber === frame.frameNumber 
              ? { ...f, repairStatus: 'failed' }
              : f
          ));
        }

        completedFrames++;
        const progress = Math.round((completedFrames / totalFrames) * 100);
        updateStep('repair', 'processing', progress, `已修复 ${completedFrames}/${totalFrames} 个错误帧`);
      }

      updateStep('repair', 'completed', 100, '所有错误帧修复完成');
      setCurrentStepIndex(4);
    } catch (err) {
      updateStep('repair', 'error', 0, err instanceof Error ? err.message : '修复失败');
    }
  };

  // 更新步骤状态
  const updateStep = (stepId: string, status: StepStatus, progress?: number, description?: string) => {
    setSteps(prev => prev.map(step => 
      step.id === stepId 
        ? { ...step, status, progress, description: description || step.description }
        : step
    ));
  };

  // 处理FrameExtractor提取完成
  const handleFramesExtracted = (frames: DefectFrame[]) => {
    setDefectFrames(frames.map(f => ({ ...f, repairStatus: 'pending' })));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      {/* 顶部标题栏 */}
      <div className="border-b border-border/50 bg-card/30 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 xl:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 cursor-pointer" onClick={handleReset}>
              <Logo size={48} animated />
              <div>
                <h1 className="text-xl font-bold gradient-text">影视AI修复大师</h1>
                <p className="text-xs text-muted-foreground">CineAI Repair · 豆包1.8驱动</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleReset}
                className="gap-2"
              >
                <Home className="w-4 h-4" />
                <span className="hidden xl:inline">返回首页</span>
              </Button>
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <History className="w-4 h-4" />
                    <span className="hidden xl:inline">历史记录</span>
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-full xl:w-[400px] overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle className="flex items-center gap-2">
                      <History className="w-5 h-5" />
                      历史记录
                    </SheetTitle>
                  </SheetHeader>
                  <div className="mt-6 space-y-3">
                    {historyVideos.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <FileVideo className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>暂无历史记录</p>
                      </div>
                    ) : (
                      historyVideos.map((video) => (
                        <Card 
                          key={video.id}
                          className="cursor-pointer hover:border-primary transition-colors"
                          onClick={() => handleLoadHistory(video)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded bg-primary/10 flex items-center justify-center shrink-0">
                                <FileVideo className="w-5 h-5 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium truncate">{video.filename}</p>
                                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                  <Clock className="w-3 h-3" />
                                  {new Date(video.created_at).toLocaleDateString('zh-CN')}
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge variant="outline" className="text-xs">
                                    {video.resolution}
                                  </Badge>
                                  <Badge variant="outline" className="text-xs">
                                    {video.duration?.toFixed(0)}s
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </SheetContent>
              </Sheet>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowLogs(!showLogs)}
                className="gap-2"
              >
                <Terminal className="w-4 h-4" />
                <span className="hidden xl:inline">{showLogs ? '隐藏' : '显示'}日志</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto p-4 xl:p-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* 左侧：流程步骤 */}
          <div className="xl:col-span-3 space-y-4">
            <Card className="border-primary/20 bg-card/50 backdrop-blur">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary" />
                  处理流程
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {steps.map((step, index) => {
                  const Icon = step.icon;
                  const isActive = index === currentStepIndex;
                  const isCompleted = step.status === 'completed';
                  const isError = step.status === 'error';
                  const isProcessing = step.status === 'processing';

                  return (
                    <div 
                      key={step.id}
                      className={cn(
                        'p-3 rounded-lg border transition-all',
                        isActive && 'border-primary bg-primary/5',
                        isCompleted && 'border-green-500/50 bg-green-500/5',
                        isError && 'border-red-500/50 bg-red-500/5',
                        !isActive && !isCompleted && !isError && 'border-border bg-muted/30'
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className={cn(
                          'w-8 h-8 rounded-full flex items-center justify-center shrink-0',
                          isActive && 'bg-primary/20',
                          isCompleted && 'bg-green-500/20',
                          isError && 'bg-red-500/20',
                          !isActive && !isCompleted && !isError && 'bg-muted'
                        )}>
                          {isCompleted ? (
                            <CheckCircle2 className="w-4 h-4 text-green-600" />
                          ) : isError ? (
                            <AlertCircle className="w-4 h-4 text-red-600" />
                          ) : isProcessing ? (
                            <Icon className="w-4 h-4 text-primary animate-pulse" />
                          ) : (
                            <Icon className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{step.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                            {step.description}
                          </p>
                          {isProcessing && step.progress !== undefined && (
                            <Progress value={step.progress} className="h-1 mt-2" />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* API日志 */}
            {showLogs && apiLogs.length > 0 && (
              <Card className="border-tech-cyan/20 bg-card/50 backdrop-blur">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-tech-cyan" />
                    API调用日志
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64">
                    <div className="space-y-2 text-xs font-mono">
                      {apiLogs.map((log, idx) => (
                        <div key={idx} className="p-2 rounded bg-muted/50">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className="text-xs">{log.requestTime}</Badge>
                            {log.status && (
                              <Badge className={log.status === 200 ? 'bg-green-500/20' : 'bg-red-500/20'}>
                                {log.status}
                              </Badge>
                            )}
                          </div>
                          {log.error && (
                            <p className="text-red-500">{log.error}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </div>

          {/* 右侧：主工作区 */}
          <div className="xl:col-span-9 space-y-6">
            {/* 步骤1：上传视频 */}
            {currentStepIndex === 0 && (
              <Card className="border-primary/20 bg-card/50 backdrop-blur card-glow">
                <CardContent className="pt-6">
                  <div
                    {...getRootProps()}
                    className={cn(
                      'border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-all',
                      isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary hover:bg-accent/50'
                    )}
                  >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary via-tech-cyan to-tech-green flex items-center justify-center">
                        <Upload className="w-10 h-10 text-white" />
                      </div>
                      <div>
                        <p className="text-xl font-semibold gradient-text mb-2">
                          {isDragActive ? '释放以上传文件' : '拖拽视频文件到此处'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          或点击选择文件，支持 MP4、MOV、AVI、MKV 格式
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          建议：≤5分钟、≤2GB、≤1080P
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 步骤2：AI检测 */}
            {currentStepIndex === 1 && videoUrl && (
              <Card className="border-primary/20 bg-card/50 backdrop-blur">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Search className="w-5 h-5 text-primary" />
                    AI智能检测
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                    <video 
                      ref={videoRef}
                      src={videoUrl} 
                      controls 
                      className="w-full h-full"
                      crossOrigin="anonymous"
                    />
                  </div>
                  <Button 
                    onClick={handleDetect} 
                    className="w-full gap-2 btn-glow"
                    disabled={steps[1].status === 'processing'}
                  >
                    {steps[1].status === 'processing' ? (
                      <>
                        <Clock className="w-4 h-4 animate-spin" />
                        检测中...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        开始AI检测
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* 步骤3：提取错误帧 */}
            {currentStepIndex >= 2 && videoUrl && videoId && (
              <Card className="border-primary/20 bg-card/50 backdrop-blur">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-primary" />
                    错误帧预览
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <FrameExtractor 
                    videoUrl={videoUrl}
                    videoId={videoId}
                    onFramesExtracted={handleFramesExtracted}
                  />
                </CardContent>
              </Card>
            )}

            {/* 步骤4：智能修复 */}
            {currentStepIndex >= 3 && defectFrames.length > 0 && (
              <Card className="border-primary/20 bg-card/50 backdrop-blur">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Wrench className="w-5 h-5 text-primary" />
                      智能修复
                    </CardTitle>
                    <Button 
                      onClick={handleRepairAll}
                      disabled={steps[3].status === 'processing'}
                      className="gap-2"
                    >
                      {steps[3].status === 'processing' ? (
                        <>
                          <RotateCw className="w-4 h-4 animate-spin" />
                          修复中...
                        </>
                      ) : (
                        <>
                          <Wrench className="w-4 h-4" />
                          一键修复全部
                        </>
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    {defectFrames.map((frame, idx) => (
                      <Card key={idx} className="overflow-hidden">
                        <div className="grid grid-cols-2 gap-2 p-3">
                          <div>
                            <p className="text-xs text-muted-foreground mb-2">原始帧</p>
                            <img src={frame.imageData} alt="原始" className="w-full rounded" />
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground mb-2">修复后</p>
                            {frame.repairStatus === 'completed' && frame.repairedImageUrl ? (
                              <img src={frame.repairedImageUrl} alt="修复后" className="w-full rounded" />
                            ) : frame.repairStatus === 'repairing' ? (
                              <div className="w-full aspect-video bg-muted rounded flex items-center justify-center">
                                <RotateCw className="w-6 h-6 animate-spin text-primary" />
                              </div>
                            ) : frame.repairStatus === 'failed' ? (
                              <div className="w-full aspect-video bg-red-500/10 rounded flex items-center justify-center">
                                <AlertCircle className="w-6 h-6 text-red-500" />
                              </div>
                            ) : (
                              <div className="w-full aspect-video bg-muted rounded flex items-center justify-center">
                                <Clock className="w-6 h-6 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="px-3 pb-3">
                          <p className="text-xs text-muted-foreground line-clamp-2">{frame.description}</p>
                        </div>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 步骤5：导出结果 */}
            {currentStepIndex >= 4 && (
              <Card className="border-green-500/20 bg-green-500/5">
                <CardContent className="pt-6">
                  <div className="text-center space-y-4">
                    <div className="w-16 h-16 mx-auto rounded-full bg-green-500/20 flex items-center justify-center">
                      <CheckCircle2 className="w-8 h-8 text-green-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold">处理完成</h3>
                      <p className="text-muted-foreground mt-2">
                        所有错误帧已修复完成，可以查看详细报告或下载结果
                      </p>
                    </div>
                    <div className="flex gap-3 justify-center flex-wrap">
                      <Button 
                        onClick={() => navigate(`/report?videoId=${videoId}`)}
                        className="gap-2 btn-glow"
                      >
                        <FileText className="w-4 h-4" />
                        查看详细报告
                      </Button>
                      <Button variant="outline" onClick={handleReset} className="gap-2">
                        <RotateCw className="w-4 h-4" />
                        处理新视频
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
