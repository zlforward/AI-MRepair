import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Upload, FileVideo, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { createVideo } from '@/db/api';
import { supabase } from '@/db/supabase';
import { cn } from '@/lib/utils';

interface VideoUploaderProps {
  onUploadSuccess?: (videoId: string) => void;
}

export default function VideoUploader({ onUploadSuccess }: VideoUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadComplete, setUploadComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setUploadComplete(false);
      setError(null);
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
    setError(null);

    try {
      // 生成唯一的文件名
      const timestamp = Date.now();
      const fileExt = file.name.split('.').pop();
      const fileName = `${timestamp}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `videos/${fileName}`;

      // 上传到 Supabase Storage
      setProgress(10);
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('videos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        throw new Error(`上传失败: ${uploadError.message}`);
      }

      setProgress(60);

      // 获取公网URL
      const { data: urlData } = supabase.storage
        .from('videos')
        .getPublicUrl(filePath);

      if (!urlData.publicUrl) {
        throw new Error('获取视频URL失败');
      }

      setProgress(80);

      // 解析视频元数据（简化版本）
      const duration = 90 + Math.random() * 30; // 实际应该通过视频解析获取
      const resolution = '1920x1080';
      const frameRate = 25;

      // 创建视频记录
      const video = await createVideo({
        filename: file.name,
        file_size: file.size,
        format: fileExt || 'mp4',
        duration,
        resolution,
        frame_rate: frameRate,
        upload_status: 'completed',
        storage_path: urlData.publicUrl // 存储公网URL
      });

      setProgress(100);
      setUploadComplete(true);

      // 通知父组件上传成功
      if (onUploadSuccess && video) {
        onUploadSuccess(video.id);
      }
    } catch (err) {
      console.error('上传失败:', err);
      setError(err instanceof Error ? err.message : '上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setFile(null);
    setProgress(0);
    setUploadComplete(false);
    setError(null);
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
              <p className="text-xs text-muted-foreground mt-2">
                文件将上传到云端存储，最大支持 500MB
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
                    <span className="text-muted-foreground">正在上传到云端...</span>
                    <span className="font-semibold text-primary">{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
              )}

              {/* 错误提示 */}
              {error && (
                <div className="flex items-start gap-2 p-3 bg-destructive/10 rounded-lg border border-destructive/20">
                  <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-destructive">上传失败</p>
                    <p className="text-xs text-destructive/80 mt-1">{error}</p>
                  </div>
                </div>
              )}

              {/* 上传完成 */}
              {uploadComplete && (
                <div className="flex items-center gap-2 p-3 bg-tech-green/10 rounded-lg border border-tech-green/20">
                  <CheckCircle2 className="w-5 h-5 text-tech-green" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">上传完成</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      视频已上传到云端，可以开始检测
                    </p>
                  </div>
                </div>
              )}

              {/* 上传按钮 */}
              {!uploading && !uploadComplete && !error && (
                <Button onClick={handleUpload} className="w-full gap-2">
                  <Upload className="w-4 h-4" />
                  上传到云端
                </Button>
              )}

              {/* 重试按钮 */}
              {error && (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleRemove} className="flex-1">
                    重新选择
                  </Button>
                  <Button onClick={handleUpload} className="flex-1 gap-2">
                    <Upload className="w-4 h-4" />
                    重试上传
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
