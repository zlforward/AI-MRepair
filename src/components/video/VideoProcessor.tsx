// 视频预处理组件 - 自动处理不符合要求的视频
import { useState, useRef, useEffect } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle, CheckCircle2, Loader2, Scissors, 
  Maximize2, FileVideo, Play, X 
} from 'lucide-react';

interface VideoInfo {
  duration: number;
  width: number;
  height: number;
  size: number;
  needsProcessing: boolean;
  issues: string[];
}

interface VideoProcessorProps {
  file: File;
  onProcessed: (processedFile: File, videoInfo: VideoInfo) => void;
  onCancel: () => void;
}

export default function VideoProcessor({ file, onProcessed, onCancel }: VideoProcessorProps) {
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [loaded, setLoaded] = useState(false);
  const ffmpegRef = useRef(new FFmpeg());

  useEffect(() => {
    loadFFmpeg();
  }, []);

  useEffect(() => {
    if (loaded) {
      analyzeVideo();
    }
  }, [loaded, file]);

  const loadFFmpeg = async () => {
    const ffmpeg = ffmpegRef.current;
    
    ffmpeg.on('log', ({ message }) => {
      console.log('[FFmpeg]', message);
    });

    ffmpeg.on('progress', ({ progress: p }) => {
      setProgress(Math.round(p * 100));
    });

    try {
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      setLoaded(true);
    } catch (error) {
      console.error('FFmpeg加载失败:', error);
    }
  };

  const analyzeVideo = async () => {
    setCurrentStep('分析视频信息...');
    
    // 创建video元素分析视频
    const video = document.createElement('video');
    video.preload = 'metadata';
    
    const url = URL.createObjectURL(file);
    video.src = url;

    video.onloadedmetadata = () => {
      const duration = video.duration;
      const width = video.videoWidth;
      const height = video.videoHeight;
      const size = file.size;

      const issues: string[] = [];
      let needsProcessing = false;

      // 检查时长（>5分钟）
      if (duration > 300) {
        issues.push(`视频时长 ${Math.round(duration)}秒 超过5分钟限制`);
        needsProcessing = true;
      }

      // 检查体积（>2GB）
      if (size > 2 * 1024 * 1024 * 1024) {
        issues.push(`视频体积 ${(size / 1024 / 1024 / 1024).toFixed(2)}GB 超过2GB限制`);
        needsProcessing = true;
      }

      // 检查分辨率（>1080P）
      if (height > 1080) {
        issues.push(`视频分辨率 ${width}x${height} 超过1080P限制`);
        needsProcessing = true;
      }

      const info: VideoInfo = {
        duration,
        width,
        height,
        size,
        needsProcessing,
        issues
      };

      setVideoInfo(info);
      URL.revokeObjectURL(url);
    };
  };

  const processVideo = async () => {
    if (!videoInfo || !loaded) return;

    setProcessing(true);
    setProgress(0);

    const ffmpeg = ffmpegRef.current;

    try {
      // 写入输入文件
      setCurrentStep('加载视频文件...');
      await ffmpeg.writeFile('input.mp4', await fetchFile(file));

      let outputFile = 'output.mp4';
      const commands: string[] = ['-i', 'input.mp4'];

      // 降低分辨率
      if (videoInfo.height > 1080) {
        setCurrentStep('降低分辨率到1080P...');
        commands.push('-vf', 'scale=-2:1080');
      }

      // 如果视频时长>5分钟，只处理前5分钟
      if (videoInfo.duration > 300) {
        setCurrentStep('截取前5分钟...');
        commands.push('-t', '300');
      }

      // 降低码率（如果体积过大）
      if (videoInfo.size > 2 * 1024 * 1024 * 1024) {
        setCurrentStep('压缩视频体积...');
        commands.push('-b:v', '2M', '-b:a', '128k');
      }

      // 保持帧率和编码
      commands.push(
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-c:a', 'aac',
        '-avoid_negative_ts', 'make_zero',
        outputFile
      );

      setCurrentStep('处理中...');
      await ffmpeg.exec(commands);

      setCurrentStep('读取处理结果...');
      const data = await ffmpeg.readFile(outputFile);
      
      // 创建新的File对象
      // @ts-ignore - FFmpeg返回类型兼容性问题
      const processedBlob = new Blob([data], { type: 'video/mp4' });
      const processedFile = new File(
        [processedBlob], 
        `processed_${file.name}`, 
        { type: 'video/mp4' }
      );

      // 更新视频信息
      const newInfo: VideoInfo = {
        ...videoInfo,
        duration: Math.min(videoInfo.duration, 300),
        height: Math.min(videoInfo.height, 1080),
        width: videoInfo.height > 1080 ? Math.round(videoInfo.width * 1080 / videoInfo.height) : videoInfo.width,
        size: processedFile.size,
        needsProcessing: false,
        issues: []
      };

      setCurrentStep('处理完成！');
      setProgress(100);
      
      // 清理
      await ffmpeg.deleteFile('input.mp4');
      await ffmpeg.deleteFile(outputFile);

      setTimeout(() => {
        onProcessed(processedFile, newInfo);
      }, 500);

    } catch (error) {
      console.error('视频处理失败:', error);
      setCurrentStep('处理失败，请重试');
      setProcessing(false);
    }
  };

  const handleSkip = () => {
    if (videoInfo) {
      onProcessed(file, videoInfo);
    }
  };

  if (!loaded) {
    return (
      <Card className="border-white/10 bg-white/5 backdrop-blur">
        <CardContent className="pt-6">
          <div className="text-center space-y-4">
            <Loader2 className="w-12 h-12 mx-auto animate-spin text-primary" />
            <p className="text-gray-400">正在加载视频处理引擎...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!videoInfo) {
    return (
      <Card className="border-white/10 bg-white/5 backdrop-blur">
        <CardContent className="pt-6">
          <div className="text-center space-y-4">
            <Loader2 className="w-12 h-12 mx-auto animate-spin text-primary" />
            <p className="text-gray-400">正在分析视频...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-white/10 bg-white/5 backdrop-blur">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <FileVideo className="w-5 h-5 text-primary" />
          视频预处理
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 视频信息 */}
        <div className="p-4 rounded-lg bg-white/5 border border-white/10">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-gray-400">时长：</span>
              <span className="text-white">{Math.round(videoInfo.duration)}秒</span>
            </div>
            <div>
              <span className="text-gray-400">分辨率：</span>
              <span className="text-white">{videoInfo.width}x{videoInfo.height}</span>
            </div>
            <div>
              <span className="text-gray-400">体积：</span>
              <span className="text-white">{(videoInfo.size / 1024 / 1024).toFixed(2)}MB</span>
            </div>
            <div>
              <span className="text-gray-400">状态：</span>
              {videoInfo.needsProcessing ? (
                <Badge className="bg-orange-500/20 text-orange-400">需要处理</Badge>
              ) : (
                <Badge className="bg-green-500/20 text-green-400">符合要求</Badge>
              )}
            </div>
          </div>
        </div>

        {/* 问题列表 */}
        {videoInfo.needsProcessing && videoInfo.issues.length > 0 && (
          <Alert className="border-orange-500/20 bg-orange-500/10">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
            <AlertDescription className="text-gray-300">
              <p className="font-semibold mb-2">检测到以下问题：</p>
              <ul className="list-disc list-inside space-y-1 text-sm">
                {videoInfo.issues.map((issue, idx) => (
                  <li key={idx}>{issue}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* 处理建议 */}
        {videoInfo.needsProcessing && !processing && (
          <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
            <p className="text-white font-medium mb-2">🤖 AI建议</p>
            <p className="text-gray-300 text-sm mb-3">
              系统可以自动处理视频以符合检测要求：
            </p>
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-300 mb-4">
              {videoInfo.duration > 300 && (
                <li>截取前5分钟内容进行分析</li>
              )}
              {videoInfo.height > 1080 && (
                <li>降低分辨率到1080P（保持宽高比）</li>
              )}
              {videoInfo.size > 2 * 1024 * 1024 * 1024 && (
                <li>压缩视频体积到2GB以内</li>
              )}
            </ul>
            <p className="text-xs text-gray-400">
              ⚠️ 注意：处理过程会保持帧序列顺序和帧号不变
            </p>
          </div>
        )}

        {/* 处理进度 */}
        {processing && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-300">{currentStep}</span>
              <span className="text-sm font-semibold text-primary">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>正在处理，请稍候...</span>
            </div>
          </div>
        )}

        {/* 操作按钮 */}
        {!processing && (
          <div className="flex gap-3">
            {videoInfo.needsProcessing ? (
              <>
                <Button 
                  onClick={processVideo}
                  className="flex-1 gap-2 btn-glow"
                >
                  <Play className="w-4 h-4" />
                  自动处理
                </Button>
                <Button 
                  onClick={handleSkip}
                  variant="outline"
                  className="flex-1 gap-2"
                >
                  <X className="w-4 h-4" />
                  跳过处理
                </Button>
              </>
            ) : (
              <Button 
                onClick={handleSkip}
                className="w-full gap-2 btn-glow"
              >
                <CheckCircle2 className="w-4 h-4" />
                继续上传
              </Button>
            )}
            <Button 
              onClick={onCancel}
              variant="ghost"
              className="gap-2"
            >
              取消
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
