import { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertCircle, ZoomIn, Download } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DefectFrame {
  frameNumber: number;
  timestamp: number;
  imageData: string; // base64
  defectType: string;
  severity: string;
  bbox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  description: string;
  confidence: number;
}

interface FrameExtractorProps {
  videoUrl: string;
  defects?: Array<{
    defect_type: string;
    severity: string;
    start_time: number;
    end_time: number;
    start_frame: number;
    end_frame: number;
    description: string;
    confidence: number;
    bbox?: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  }>;
  videoId?: string; // 新增：用于从数据库加载
  onFramesExtracted?: (frames: DefectFrame[]) => void;
}

const DEFECT_TYPE_LABELS: Record<string, string> = {
  physics: '物理规则违背',
  temporal: '时空逻辑问题',
  props: '道具着装一致性',
  compositing: '后期合成瑕疵',
  audio_sync: '音视频同步'
};

const SEVERITY_COLORS: Record<string, string> = {
  minor: 'bg-yellow-500/20 text-yellow-600 border-yellow-500/50',
  moderate: 'bg-orange-500/20 text-orange-600 border-orange-500/50',
  severe: 'bg-red-500/20 text-red-600 border-red-500/50'
};

export default function FrameExtractor({ videoUrl, defects, videoId, onFramesExtracted }: FrameExtractorProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [frames, setFrames] = useState<DefectFrame[]>([]);
  const [extracting, setExtracting] = useState(false);
  const [selectedFrame, setSelectedFrame] = useState<DefectFrame | null>(null);
  const [progress, setProgress] = useState(0);
  const [loadedDefects, setLoadedDefects] = useState<typeof defects>([]);

  // 从数据库加载defects（如果提供了videoId）
  useEffect(() => {
    const loadDefects = async () => {
      if (videoId && !defects) {
        const { getDetectionResultsByVideoId } = await import('@/db/api');
        const results = await getDetectionResultsByVideoId(videoId);
        if (results) {
          setLoadedDefects(results.map(r => ({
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
          })));
        }
      } else if (defects) {
        setLoadedDefects(defects);
      }
    };
    loadDefects();
  }, [videoId, defects]);

  useEffect(() => {
    if (videoUrl && loadedDefects && loadedDefects.length > 0) {
      extractFrames();
    }
  }, [videoUrl, loadedDefects]);

  const extractFrames = async () => {
    if (!videoRef.current || !canvasRef.current || !loadedDefects) return;

    setExtracting(true);
    setProgress(0);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    // 等待视频加载
    await new Promise<void>((resolve) => {
      video.onloadedmetadata = () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        resolve();
      };
      video.load();
    });

    const extractedFrames: DefectFrame[] = [];
    const totalDefects = loadedDefects.length;

    // 为每个穿帮提取中间帧
    for (let i = 0; i < loadedDefects.length; i++) {
      const defect = loadedDefects[i];
      const middleTime = (defect.start_time + defect.end_time) / 2;
      const middleFrame = Math.floor((defect.start_frame + defect.end_frame) / 2);

      // 跳转到指定时间
      video.currentTime = middleTime;

      // 等待视频跳转完成
      await new Promise<void>((resolve) => {
        video.onseeked = () => resolve();
      });

      // 绘制当前帧到canvas
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // 如果有bbox，绘制标注框
      if (defect.bbox) {
        const { x, y, width, height } = defect.bbox;
        
        // 绘制半透明红色矩形
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
        ctx.fillRect(x, y, width, height);
        
        // 绘制边框
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, width, height);
        
        // 绘制标签背景
        const label = DEFECT_TYPE_LABELS[defect.defect_type] || defect.defect_type;
        ctx.font = 'bold 16px sans-serif';
        const textWidth = ctx.measureText(label).width;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x, y - 30, textWidth + 20, 30);
        
        // 绘制标签文字
        ctx.fillStyle = '#ffffff';
        ctx.fillText(label, x + 10, y - 8);
      }

      // 获取图片数据
      const imageData = canvas.toDataURL('image/jpeg', 0.9);

      extractedFrames.push({
        frameNumber: middleFrame,
        timestamp: middleTime,
        imageData,
        defectType: defect.defect_type,
        severity: defect.severity,
        bbox: defect.bbox,
        description: defect.description,
        confidence: defect.confidence
      });

      setProgress(Math.round(((i + 1) / totalDefects) * 100));
    }

    setFrames(extractedFrames);
    setExtracting(false);
    
    if (onFramesExtracted) {
      onFramesExtracted(extractedFrames);
    }
  };

  const downloadFrame = (frame: DefectFrame) => {
    const link = document.createElement('a');
    link.href = frame.imageData;
    link.download = `defect_frame_${frame.frameNumber}.jpg`;
    link.click();
  };

  return (
    <div className="space-y-4">
      {/* 隐藏的视频和canvas元素 */}
      <video ref={videoRef} src={videoUrl} className="hidden" crossOrigin="anonymous" />
      <canvas ref={canvasRef} className="hidden" />

      {/* 提取进度 */}
      {extracting && (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center animate-pulse">
                <AlertCircle className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">正在提取穿帮帧...</p>
                <p className="text-xs text-muted-foreground mt-1">进度: {progress}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 错误帧网格 */}
      {frames.length > 0 && (
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
          {frames.map((frame, index) => (
            <Card 
              key={index}
              className="group cursor-pointer hover:border-primary transition-all overflow-hidden"
              onClick={() => setSelectedFrame(frame)}
            >
              <div className="relative aspect-video bg-muted">
                <img 
                  src={frame.imageData} 
                  alt={`错误帧 ${frame.frameNumber}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                  <ZoomIn className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="absolute top-2 right-2">
                  <Badge className={cn('text-xs', SEVERITY_COLORS[frame.severity])}>
                    {frame.severity}
                  </Badge>
                </div>
              </div>
              <CardContent className="p-3">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-foreground truncate">
                    {DEFECT_TYPE_LABELS[frame.defectType]}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    帧数: {frame.frameNumber} | 时间: {frame.timestamp.toFixed(2)}s
                  </p>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {frame.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* 大图查看对话框 */}
      <Dialog open={!!selectedFrame} onOpenChange={() => setSelectedFrame(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>错误帧详情</DialogTitle>
          </DialogHeader>
          {selectedFrame && (
            <div className="space-y-4">
              <div className="relative rounded-lg overflow-hidden bg-muted">
                <img 
                  src={selectedFrame.imageData} 
                  alt={`错误帧 ${selectedFrame.frameNumber}`}
                  className="w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">错误类型</p>
                  <p className="text-base font-medium">{DEFECT_TYPE_LABELS[selectedFrame.defectType]}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">严重程度</p>
                  <Badge className={cn('mt-1', SEVERITY_COLORS[selectedFrame.severity])}>
                    {selectedFrame.severity}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">帧数</p>
                  <p className="text-base font-medium">{selectedFrame.frameNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">时间戳</p>
                  <p className="text-base font-medium">{selectedFrame.timestamp.toFixed(2)}s</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-muted-foreground">问题描述</p>
                  <p className="text-base">{selectedFrame.description}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">置信度</p>
                  <p className="text-base font-medium">{(selectedFrame.confidence * 100).toFixed(1)}%</p>
                </div>
              </div>
              <Button onClick={() => selectedFrame && downloadFrame(selectedFrame)} className="w-full gap-2">
                <Download className="w-4 h-4" />
                下载错误帧
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
