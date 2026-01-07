import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, FileText, Image, Video, CheckCircle2, Home } from 'lucide-react';
import { 
  getVideoById, 
  getDetectionResultsByVideoId,
  getDetectionStats 
} from '@/db/api';
import type { Video as VideoType, DetectionResult, DetectionStats } from '@/types/types';
import { DEFECT_TYPE_LABELS, SEVERITY_LABELS } from '@/types/types';

export default function ReportPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const videoId = searchParams.get('videoId');

  const [video, setVideo] = useState<VideoType | null>(null);
  const [results, setResults] = useState<DetectionResult[]>([]);
  const [stats, setStats] = useState<DetectionStats | null>(null);

  useEffect(() => {
    if (!videoId) {
      navigate('/');
      return;
    }

    loadData();
  }, [videoId]);

  const loadData = async () => {
    if (!videoId) return;

    try {
      const [videoData, resultsData, statsData] = await Promise.all([
        getVideoById(videoId),
        getDetectionResultsByVideoId(videoId),
        getDetectionStats(videoId)
      ]);

      setVideo(videoData);
      setResults(resultsData);
      setStats(statsData);
    } catch (error) {
      console.error('加载数据失败:', error);
    }
  };

  const handleDownloadVideo = () => {
    // 模拟下载修复后的视频
    alert('开始下载修复后的视频文件...');
  };

  const handleDownloadReport = () => {
    // 模拟下载检测报告
    alert('开始下载检测报告（PDF格式）...');
  };

  const handleDownloadFrames = () => {
    // 模拟下载关键帧对比图
    alert('开始下载关键帧对比图（ZIP压缩包）...');
  };

  return (
    <MainLayout>
      <div className="container max-w-6xl mx-auto p-6 xl:p-8 space-y-6">
        {/* 页面标题 */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-full bg-tech-green/10 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-tech-green" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">处理完成！</h1>
          <p className="text-muted-foreground">
            视频检测与修复已全部完成，您可以下载相关文件
          </p>
        </div>

        {/* 视频信息 */}
        {video && (
          <Card>
            <CardHeader>
              <CardTitle>视频信息</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">文件名</p>
                  <p className="text-sm font-medium truncate">{video.filename}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">格式</p>
                  <p className="text-sm font-medium">{video.format.toUpperCase()}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">分辨率</p>
                  <p className="text-sm font-medium">{video.resolution || '1920x1080'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">时长</p>
                  <p className="text-sm font-medium">
                    {video.duration ? `${Math.floor(video.duration)}s` : '-'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 处理统计 */}
        {stats && (
          <Card>
            <CardHeader>
              <CardTitle>处理统计</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-6">
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-3xl font-bold text-foreground mb-1">{stats.total_defects}</p>
                  <p className="text-sm text-muted-foreground">检测到的问题</p>
                </div>
                <div className="text-center p-4 bg-destructive/10 rounded-lg">
                  <p className="text-3xl font-bold text-destructive mb-1">{stats.by_severity.severe}</p>
                  <p className="text-sm text-muted-foreground">严重问题</p>
                </div>
                <div className="text-center p-4 bg-chart-4/10 rounded-lg">
                  <p className="text-3xl font-bold text-chart-4 mb-1">{stats.by_severity.moderate}</p>
                  <p className="text-sm text-muted-foreground">中等问题</p>
                </div>
                <div className="text-center p-4 bg-tech-green/10 rounded-lg">
                  <p className="text-3xl font-bold text-tech-green mb-1">{stats.repaired_count}</p>
                  <p className="text-sm text-muted-foreground">已修复</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 问题类型分布 */}
        {stats && (
          <Card>
            <CardHeader>
              <CardTitle>问题类型分布</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(stats.by_type).map(([type, count]) => (
                  count > 0 && (
                    <div key={type} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {DEFECT_TYPE_LABELS[type as keyof typeof DEFECT_TYPE_LABELS]}
                        </Badge>
                      </div>
                      <span className="font-semibold">{count} 个</span>
                    </div>
                  )
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 下载选项 */}
        <Card>
          <CardHeader>
            <CardTitle>下载文件</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              className="w-full justify-start gap-3 h-auto py-4"
              onClick={handleDownloadVideo}
            >
              <div className="w-10 h-10 rounded-lg bg-primary-foreground/10 flex items-center justify-center">
                <Video className="w-5 h-5" />
              </div>
              <div className="text-left flex-1">
                <p className="font-semibold">修复后的视频</p>
                <p className="text-xs text-primary-foreground/70">
                  保留原视频的分辨率、帧率、编码格式
                </p>
              </div>
              <Download className="w-5 h-5" />
            </Button>

            <Button 
              variant="outline"
              className="w-full justify-start gap-3 h-auto py-4"
              onClick={handleDownloadReport}
            >
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div className="text-left flex-1">
                <p className="font-semibold">检测报告</p>
                <p className="text-xs text-muted-foreground">
                  包含穿帮位置、类型、修复说明（PDF格式）
                </p>
              </div>
              <Download className="w-5 h-5" />
            </Button>

            <Button 
              variant="outline"
              className="w-full justify-start gap-3 h-auto py-4"
              onClick={handleDownloadFrames}
            >
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <Image className="w-5 h-5" />
              </div>
              <div className="text-left flex-1">
                <p className="font-semibold">关键帧对比图</p>
                <p className="text-xs text-muted-foreground">
                  修复前后的关键帧对比（ZIP压缩包）
                </p>
              </div>
              <Download className="w-5 h-5" />
            </Button>
          </CardContent>
        </Card>

        {/* 操作按钮 */}
        <div className="flex flex-col xl:flex-row gap-3">
          <Button 
            variant="outline" 
            className="flex-1 gap-2"
            onClick={() => navigate(`/detection-result?videoId=${videoId}`)}
          >
            查看检测详情
          </Button>
          <Button 
            className="flex-1 gap-2"
            onClick={() => navigate('/')}
          >
            <Home className="w-4 h-4" />
            返回首页
          </Button>
        </div>
      </div>
    </MainLayout>
  );
}
