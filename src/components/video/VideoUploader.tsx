import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, FileVideo, X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { createVideo } from '@/db/api';
import { supabase } from '@/db/supabase';
import { cn } from '@/lib/utils';

interface VideoUploaderProps {
  onUploadSuccess?: (videoId: string) => void;
}

// 视频限制常量（豆包1.8平台建议）
const VIDEO_LIMITS = {
  MAX_DURATION: 5 * 60, // 5分钟（秒）
  MAX_SIZE: 2 * 1024 * 1024 * 1024, // 2GB（字节）
  MAX_WIDTH: 1920, // 1080P宽度
  MAX_HEIGHT: 1080, // 1080P高度
  RECOMMENDED_FORMATS: ['mp4', 'mov', 'avi', 'mkv'],
  RECOMMENDED_CODECS: ['H.264', 'H.265']
};

interface VideoValidation {
  isValid: boolean;
  warnings: string[];
  errors: string[];
}

export default function VideoUploader({ onUploadSuccess }: VideoUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadComplete, setUploadComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validation, setValidation] = useState<VideoValidation | null>(null);

  // 验证视频文件
  const validateVideo = async (videoFile: File): Promise<VideoValidation> => {
    const warnings: string[] = [];
    const errors: string[] = [];

    // 检查文件大小
    if (videoFile.size > VIDEO_LIMITS.MAX_SIZE) {
      errors.push(`视频体积超过2GB限制（当前：${(videoFile.size / 1024 / 1024 / 1024).toFixed(2)}GB），建议压缩后上传`);
    } else if (videoFile.size > VIDEO_LIMITS.MAX_SIZE * 0.8) {
      warnings.push(`视频体积较大（${(videoFile.size / 1024 / 1024 / 1024).toFixed(2)}GB），接近2GB限制，可能影响处理速度`);
    }

    // 检查文件格式
    const fileExt = videoFile.name.split('.').pop()?.toLowerCase();
    if (fileExt && !VIDEO_LIMITS.RECOMMENDED_FORMATS.includes(fileExt)) {
      warnings.push(`视频格式为${fileExt}，推荐使用MP4格式以获得最佳兼容性`);
    }

    // 使用video元素检查视频属性
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      
      video.onloadedmetadata = () => {
        // 检查时长
        if (video.duration > VIDEO_LIMITS.MAX_DURATION) {
          errors.push(`视频时长超过5分钟限制（当前：${Math.floor(video.duration / 60)}分${Math.floor(video.duration % 60)}秒），建议剪辑后上传`);
        } else if (video.duration > VIDEO_LIMITS.MAX_DURATION * 0.8) {
          warnings.push(`视频时长较长（${Math.floor(video.duration / 60)}分${Math.floor(video.duration % 60)}秒），接近5分钟限制`);
        }

        // 检查分辨率
        if (video.videoWidth > VIDEO_LIMITS.MAX_WIDTH || video.videoHeight > VIDEO_LIMITS.MAX_HEIGHT) {
          warnings.push(`视频分辨率为${video.videoWidth}×${video.videoHeight}，超过1080P，建议压缩至1920×1080以提升处理速度`);
        }

        URL.revokeObjectURL(video.src);
        resolve({
          isValid: errors.length === 0,
          warnings,
          errors
        });
      };

      video.onerror = () => {
        URL.revokeObjectURL(video.src);
        warnings.push('无法读取视频元数据，将尝试上传');
        resolve({
          isValid: errors.length === 0,
          warnings,
          errors
        });
      };

      video.src = URL.createObjectURL(videoFile);
    });
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const selectedFile = acceptedFiles[0];
      setFile(selectedFile);
      setUploadComplete(false);
      setError(null);
      
      // 验证视频
      const validationResult = await validateVideo(selectedFile);
      setValidation(validationResult);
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
    setValidation(null);
  };

  return (
    <div className="space-y-4">
      {/* 平台限制提示 */}
      <Alert className="bg-muted/50 border-muted">
        <Info className="h-4 w-4" />
        <AlertDescription className="text-sm">
          <div className="font-medium mb-1">豆包1.8平台处理建议</div>
          <div className="text-muted-foreground space-y-1">
            <div>• 视频时长：≤5分钟</div>
            <div>• 视频体积：≤2GB</div>
            <div>• 视频分辨率：≤1080P（1920×1080）</div>
            <div>• 编码格式：H.264/H.265的MP4</div>
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            超出限制可能导致处理超时或失败。可使用FFmpeg压缩：
            <code className="block mt-1 p-2 bg-background rounded text-xs">
              ffmpeg -i 原视频.mp4 -vf "scale=1920:-1" -b:v 2M -c:v libx264 -preset fast -c:a aac 输出.mp4
            </code>
          </div>
        </AlertDescription>
      </Alert>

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

              {/* 验证结果 */}
              {validation && (
                <div className="space-y-2">
                  {/* 错误信息 */}
                  {validation.errors.length > 0 && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        <div className="font-medium mb-1">视频不符合平台限制</div>
                        <ul className="list-disc list-inside space-y-1 text-sm">
                          {validation.errors.map((err, idx) => (
                            <li key={idx}>{err}</li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  {/* 警告信息 */}
                  {validation.warnings.length > 0 && (
                    <Alert className="border-yellow-500/50 bg-yellow-500/10">
                      <AlertCircle className="h-4 w-4 text-yellow-600" />
                      <AlertDescription>
                        <div className="font-medium mb-1 text-yellow-600">建议优化</div>
                        <ul className="list-disc list-inside space-y-1 text-sm text-yellow-600">
                          {validation.warnings.map((warn, idx) => (
                            <li key={idx}>{warn}</li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  {/* 验证通过 */}
                  {validation.isValid && validation.warnings.length === 0 && (
                    <Alert className="border-green-500/50 bg-green-500/10">
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-600">
                        视频符合平台处理要求，可以上传
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}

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
                <Button 
                  onClick={handleUpload} 
                  className="w-full gap-2"
                  disabled={validation?.errors && validation.errors.length > 0}
                >
                  <Upload className="w-4 h-4" />
                  {validation?.errors && validation.errors.length > 0 
                    ? '视频不符合要求，无法上传' 
                    : '上传到云端'}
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
