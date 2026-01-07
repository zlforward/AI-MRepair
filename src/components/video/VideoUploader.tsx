import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, FileVideo, X, CheckCircle2 } from 'lucide-react';
import { createVideo } from '@/db/api';
import { cn } from '@/lib/utils';

interface VideoUploaderProps {
  onUploadSuccess?: (videoId: string) => void;
}

export default function VideoUploader({ onUploadSuccess }: VideoUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadComplete, setUploadComplete] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setUploadComplete(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/*': ['.mp4', '.mov', '.avi', '.mkv']
    },
    maxFiles: 1,
    disabled: uploading
  });

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setProgress(0);

    try {
      // 模拟上传进度
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 95) {
            clearInterval(progressInterval);
            return 95;
          }
          return prev + 5;
        });
      }, 200);

      // 模拟视频元数据解析
      const duration = 90 + Math.random() * 30; // 90-120秒
      const resolution = '1920x1080';
      const frameRate = 25;

      // 创建视频记录
      const video = await createVideo({
        filename: file.name,
        file_size: file.size,
        format: file.name.split('.').pop() || 'mp4',
        duration,
        resolution,
        frame_rate: frameRate,
        upload_status: 'completed',
        storage_path: `/videos/${Date.now()}_${file.name}`
      });

      clearInterval(progressInterval);
      setProgress(100);
      setUploadComplete(true);

      // 通知父组件上传成功
      if (onUploadSuccess && video) {
        onUploadSuccess(video.id);
      }
    } catch (error) {
      console.error('上传失败:', error);
      alert('上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setFile(null);
    setProgress(0);
    setUploadComplete(false);
  };

  return (
    <div className="space-y-4">
      {!file ? (
        <div
          {...getRootProps()}
          className={cn(
            'border-2 border-dashed rounded-lg p-8 xl:p-12 text-center cursor-pointer transition-colors',
            isDragActive
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary hover:bg-accent'
          )}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Upload className="w-8 h-8 text-primary" />
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground mb-1">
                {isDragActive ? '释放以上传文件' : '拖拽视频文件到此处'}
              </p>
              <p className="text-sm text-muted-foreground">
                或点击选择文件，支持 MP4、MOV、AVI、MKV 格式
              </p>
            </div>
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              {/* 文件信息 */}
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <FileVideo className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                {!uploading && !uploadComplete && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleRemove}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>

              {/* 上传进度 */}
              {uploading && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">上传中...</span>
                    <span className="font-semibold text-primary">{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
              )}

              {/* 上传完成 */}
              {uploadComplete && (
                <div className="flex items-center gap-2 p-3 bg-tech-green/10 rounded-lg border border-tech-green/20">
                  <CheckCircle2 className="w-5 h-5 text-tech-green" />
                  <span className="text-sm font-medium text-foreground">上传完成</span>
                </div>
              )}

              {/* 上传按钮 */}
              {!uploading && !uploadComplete && (
                <Button onClick={handleUpload} className="w-full gap-2">
                  <Upload className="w-4 h-4" />
                  开始上传
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
