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
import VideoProcessor from '@/components/video/VideoProcessor';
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
  const [showProcessor, setShowProcessor] = useState(false);
  const [processingFile, setProcessingFile] = useState<File | null>(null);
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
    setShowProcessor(false);
    setProcessingFile(null);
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
    
    // 显示视频处理器
    setProcessingFile(file);
    setShowProcessor(true);
  };

  // 视频处理完成后上传
  const handleVideoProcessed = async (processedFile: File, videoInfo: any) => {
    setShowProcessor(false);
    setVideoFile(processedFile);
    
    updateStep('upload', 'processing', 0);
    
    try {
      // 上传到Supabase Storage
      const timestamp = Date.now();
      const fileExt = processedFile.name.split('.').pop();
      const fileName = `${timestamp}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `videos/${fileName}`;

      updateStep('upload', 'processing', 30, '正在上传到云端...');

      const { error: uploadError } = await supabase.storage
        .from('videos')
        .upload(filePath, processedFile, {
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
        filename: processedFile.name,
        file_size: processedFile.size,
        format: fileExt || 'mp4',
        duration: videoInfo.duration || 0,
        resolution: `${videoInfo.width}x${videoInfo.height}`,
        frame_rate: 25,
        upload_status: 'completed',
        storage_path: urlData.publicUrl
      });

      if (video) {
        setVideoId(video.id);
      }

      updateStep('upload', 'completed', 100, '上传完成');
      setCurrentStepIndex(1);
      loadHistory(); // 刷新历史记录
    } catch (err) {
      updateStep('upload', 'error', 0, err instanceof Error ? err.message : '上传失败');
    }
  };

  // 取消视频处理
  const handleCancelProcessing = () => {
    setShowProcessor(false);
    setProcessingFile(null);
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
       const requestBodyPreview = {
        model: import.meta.env.VITE_DOUBAO_MODEL,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'video_url',
                video_url: { url: videoUrl }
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
    <div className="min-h-screen bg-[#0a0e1a]">
      {/* 动态背景 */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-tech-cyan/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-tech-green/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      {/* 顶部标题栏 */}
      <div className="relative z-10 border-b border-white/5 bg-[#0f1419]/80 backdrop-blur-xl sticky top-0">
        <div className="container mx-auto px-4 xl:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 cursor-pointer" onClick={handleReset}>
              <Logo size={40} animated />
              <div>
                <h1 className="text-lg font-bold gradient-text">影视AI修复大师</h1>
                <p className="text-xs text-gray-400">CineAI Repair · 豆包1.8驱动</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleReset}
                className="gap-2 text-gray-300 hover:text-white hover:bg-white/5"
              >
                <Home className="w-4 h-4" />
                <span className="hidden xl:inline">返回首页</span>
              </Button>
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2 text-gray-300 hover:text-white hover:bg-white/5">
                    <History className="w-4 h-4" />
                    <span className="hidden xl:inline">历史记录</span>
                  </Button>
                </SheetTrigger>
                <SheetContent className="w-full xl:w-[400px] overflow-y-auto bg-[#0f1419] border-white/10">
                  <SheetHeader>
                    <SheetTitle className="flex items-center gap-2 text-white">
                      <History className="w-5 h-5" />
                      历史记录
                    </SheetTitle>
                  </SheetHeader>
                  <div className="mt-6 space-y-3">
                    {historyVideos.length === 0 ? (
                      <div className="text-center py-8 text-gray-400">
                        <FileVideo className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p>暂无历史记录</p>
                      </div>
                    ) : (
                      historyVideos.map((video) => (
                        <Card 
                          key={video.id}
                          className="cursor-pointer hover:border-primary transition-colors bg-white/5 border-white/10"
                          onClick={() => handleLoadHistory(video)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded bg-primary/20 flex items-center justify-center shrink-0">
                                <FileVideo className="w-5 h-5 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium truncate text-white">{video.filename}</p>
                                <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
                                  <Clock className="w-3 h-3" />
                                  {new Date(video.created_at).toLocaleDateString('zh-CN')}
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge variant="outline" className="text-xs border-white/20 text-gray-300">
                                    {video.resolution}
                                  </Badge>
                                  <Badge variant="outline" className="text-xs border-white/20 text-gray-300">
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
                variant="ghost" 
                size="sm" 
                onClick={() => setShowLogs(!showLogs)}
                className="gap-2 text-gray-300 hover:text-white hover:bg-white/5"
              >
                <Terminal className="w-4 h-4" />
                <span className="hidden xl:inline">{showLogs ? '隐藏' : '显示'}日志</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 container mx-auto p-4 xl:p-6">
        {/* 页面标题 */}
        <div className="mb-8">
          <h2 className="text-2xl xl:text-3xl font-bold text-white mb-2">智能检测与修复演示</h2>
          <p className="text-gray-400">基于豆包1.8物理世界理解能力，自动识别并修复穿帮镜头</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* 左侧：流程步骤 */}
          <div className="xl:col-span-5 space-y-4">
            <Card className="border-white/10 bg-white/5 backdrop-blur">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2 text-white">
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
                        'p-4 rounded-xl border-2 transition-all relative overflow-hidden',
                        isActive && 'border-primary bg-primary/10',
                        isCompleted && 'border-green-500/50 bg-green-500/10',
                        isError && 'border-red-500/50 bg-red-500/10',
                        !isActive && !isCompleted && !isError && 'border-white/10 bg-white/5'
                      )}
                    >
                      {/* 背景光效 */}
                      {isActive && (
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-transparent animate-pulse" />
                      )}
                      
                      <div className="relative flex items-start gap-4">
                        <div className={cn(
                          'w-12 h-12 rounded-full flex items-center justify-center shrink-0 text-xl font-bold',
                          isActive && 'bg-primary text-white',
                          isCompleted && 'bg-green-500 text-white',
                          isError && 'bg-red-500 text-white',
                          !isActive && !isCompleted && !isError && 'bg-white/10 text-gray-400'
                        )}>
                          {isCompleted ? (
                            <CheckCircle2 className="w-6 h-6" />
                          ) : isError ? (
                            <AlertCircle className="w-6 h-6" />
                          ) : (
                            <span>{index + 1}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-base font-semibold text-white mb-1">{step.title}</p>
                          <p className="text-sm text-gray-400 line-clamp-2">
                            {step.description}
                          </p>
                          {isProcessing && step.progress !== undefined && (
                            <div className="mt-3">
                              <Progress value={step.progress} className="h-2" />
                            </div>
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
              <Card className="border-tech-cyan/20 bg-white/5 backdrop-blur">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2 text-white">
                    <Terminal className="w-4 h-4 text-tech-cyan" />
                    API调用日志
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-64">
                    <div className="space-y-3 text-xs font-mono">
                      {apiLogs.map((log, idx) => (
                        <div key={idx} className="p-3 rounded bg-white/5 border border-white/10">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="text-xs border-white/20 text-gray-300">
                              {log.requestTime}
                            </Badge>
                            {log.status && (
                              <Badge className={log.status === 200 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}>
                                {log.status}
                              </Badge>
                            )}
                            {typeof log.duration === 'number' && (
                              <Badge variant="secondary">耗时: {log.duration}ms</Badge>
                            )}
                          </div>

                          {log.requestBody && (
                            <div className="mb-2">
                              <div className="text-gray-300 mb-1">请求报文</div>
                              <div className="rounded border border-white/10 bg-white/5 p-2">
                                <pre className="whitespace-pre-wrap break-words">
                                  {JSON.stringify(log.requestBody, null, 2)}
                                </pre>
                              </div>
                            </div>
                          )}

                          {log.responseBody && (
                            <div className="mb-2">
                              <div className="text-gray-300 mb-1">响应报文</div>
                              <div className="rounded border border-white/10 bg-white/5 p-2">
                                <pre className="whitespace-pre-wrap break-words">
                                  {JSON.stringify(log.responseBody, null, 2)}
                                </pre>
                              </div>
                            </div>
                          )}

                          {log.error && (
                            <Alert>
                              <AlertDescription className="text-red-400">{log.error}</AlertDescription>
                            </Alert>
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
          <div className="xl:col-span-7 space-y-6">
            {/* 步骤1：上传视频 */}
            {currentStepIndex === 0 && !showProcessor && (
              <Card className="border-white/10 bg-white/5 backdrop-blur">
                <CardContent className="pt-6">
                  <div
                    {...getRootProps()}
                    className={cn(
                      'border-2 border-dashed rounded-2xl p-16 text-center cursor-pointer transition-all',
                      isDragActive ? 'border-primary bg-primary/10' : 'border-white/20 hover:border-primary hover:bg-white/5'
                    )}
                  >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center gap-6">
                      <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary via-tech-cyan to-tech-green flex items-center justify-center">
                        <Upload className="w-12 h-12 text-white" />
                      </div>
                      <div>
                        <p className="text-2xl font-semibold gradient-text mb-3">
                          {isDragActive ? '释放以上传文件' : '拖拽视频文件到此处'}
                        </p>
                        <p className="text-base text-gray-300 mb-2">
                          或点击选择文件，支持 MP4、MOV、AVI、MKV 格式
                        </p>
                        <p className="text-sm text-gray-400">
                          建议：≤5分钟、≤2GB、≤1080P
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 视频预处理 */}
            {showProcessor && processingFile && (
              <VideoProcessor 
                file={processingFile}
                onProcessed={handleVideoProcessed}
                onCancel={handleCancelProcessing}
              />
            )}

            {/* 步骤2：AI检测 */}
            {currentStepIndex === 1 && videoUrl && (
              <Card className="border-white/10 bg-white/5 backdrop-blur">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Search className="w-5 h-5 text-primary" />
                    AI智能检测
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="aspect-video bg-white/5 rounded-lg overflow-hidden">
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
              <Card className="border-white/10 bg-white/5 backdrop-blur">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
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
              <Card className="border-white/10 bg-white/5 backdrop-blur">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-white">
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
                      <Card key={idx} className="overflow-hidden border-white/10 bg-white/5">
                        <div className="grid grid-cols-2 gap-2 p-3">
                          <div>
                            <p className="text-xs text-gray-400 mb-2">原始帧</p>
                            <img src={frame.imageData} alt="原始" className="w-full rounded" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-2">修复后</p>
                            {frame.repairStatus === 'completed' && frame.repairedImageUrl ? (
                              <img src={frame.repairedImageUrl} alt="修复后" className="w-full rounded" />
                            ) : frame.repairStatus === 'repairing' ? (
                              <div className="w-full aspect-video bg-white/5 rounded flex items-center justify-center">
                                <RotateCw className="w-6 h-6 animate-spin text-primary" />
                              </div>
                            ) : frame.repairStatus === 'failed' ? (
                              <div className="w-full aspect-video bg-red-500/10 rounded flex items-center justify-center">
                                <AlertCircle className="w-6 h-6 text-red-500" />
                              </div>
                            ) : (
                              <div className="w-full aspect-video bg-white/5 rounded flex items-center justify-center">
                                <Clock className="w-6 h-6 text-gray-400" />
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="px-3 pb-3">
                          <p className="text-xs text-gray-400 line-clamp-2">{frame.description}</p>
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
                      <p className="text-gray-400 mt-2">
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
