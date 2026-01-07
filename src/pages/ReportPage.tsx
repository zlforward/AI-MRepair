// 炫酷的导出结果页面
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Download, Home, CheckCircle2, AlertTriangle, Info,
  FileVideo, Image as ImageIcon, Clock, Zap, TrendingUp,
  Award, Target, Sparkles
} from 'lucide-react';
import { getVideoById, getDetectionResultsByVideoId } from '@/db/api';
import Logo from '@/components/ui/Logo';
import type { Video, DetectionResult } from '@/types/types';

export default function ReportPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const videoId = searchParams.get('videoId');

  const [video, setVideo] = useState<Video | null>(null);
  const [results, setResults] = useState<DetectionResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (videoId) {
      loadData();
    }
  }, [videoId]);

  const loadData = async () => {
    if (!videoId) return;
    
    setLoading(true);
    const videoData = await getVideoById(videoId);
    const resultsData = await getDetectionResultsByVideoId(videoId);
    
    if (videoData) setVideo(videoData);
    if (resultsData) setResults(resultsData);
    setLoading(false);
  };

  const stats = {
    total: results.length,
    severe: results.filter(r => r.severity === 'severe').length,
    moderate: results.filter(r => r.severity === 'moderate').length,
    minor: results.filter(r => r.severity === 'minor').length,
    repaired: results.filter(r => r.status === 'repaired').length
  };

  const repairRate = stats.total > 0 ? Math.round((stats.repaired / stats.total) * 100) : 0;

  const handleDownloadReport = () => {
    const reportData = {
      video: {
        filename: video?.filename,
        duration: video?.duration,
        resolution: video?.resolution,
        processedAt: new Date().toISOString()
      },
      statistics: stats,
      repairRate,
      defects: results.map(r => ({
        type: r.defect_type,
        severity: r.severity,
        startTime: r.start_time,
        endTime: r.end_time,
        description: r.description,
        status: r.status
      }))
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `repair-report-${videoId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Logo size={80} animated />
          <p className="text-muted-foreground">加载报告中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      {/* 动态背景粒子效果 */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-tech-cyan/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-tech-green/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      <div className="relative z-10 container mx-auto p-4 xl:p-8 space-y-8">
        {/* 顶部标题 */}
        <div className="text-center space-y-6 py-8">
          <div className="flex justify-center">
            <Logo size={100} animated />
          </div>
          <div>
            <h1 className="text-4xl xl:text-5xl font-bold gradient-text mb-3">
              处理报告
            </h1>
            <p className="text-xl text-muted-foreground">
              影视AI修复大师 · CineAI Repair
            </p>
          </div>
          <div className="flex gap-3 justify-center">
            <Button onClick={() => navigate('/')} variant="outline" className="gap-2">
              <Home className="w-4 h-4" />
              返回首页
            </Button>
            <Button onClick={handleDownloadReport} className="gap-2 btn-glow">
              <Download className="w-4 h-4" />
              下载报告
            </Button>
          </div>
        </div>

        {/* 视频信息卡片 */}
        <Card className="border-primary/20 bg-card/50 backdrop-blur card-glow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileVideo className="w-5 h-5 text-primary" />
              视频信息
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-6">
              <div className="text-center p-4 rounded-lg bg-gradient-to-br from-primary/10 to-primary/5">
                <p className="text-sm text-muted-foreground mb-1">文件名</p>
                <p className="font-semibold truncate">{video?.filename}</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-gradient-to-br from-tech-cyan/10 to-tech-cyan/5">
                <p className="text-sm text-muted-foreground mb-1">时长</p>
                <p className="font-semibold">{video?.duration?.toFixed(1)}秒</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-gradient-to-br from-tech-green/10 to-tech-green/5">
                <p className="text-sm text-muted-foreground mb-1">分辨率</p>
                <p className="font-semibold">{video?.resolution}</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-gradient-to-br from-tech-blue/10 to-tech-blue/5">
                <p className="text-sm text-muted-foreground mb-1">帧率</p>
                <p className="font-semibold">{video?.frame_rate} fps</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 统计数据 */}
        <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
          <Card className="border-primary/20 bg-gradient-to-br from-primary/10 to-primary/5 backdrop-blur">
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <Target className="w-8 h-8 mx-auto text-primary" />
                <p className="text-3xl font-bold">{stats.total}</p>
                <p className="text-sm text-muted-foreground">检测问题</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-red-500/20 bg-gradient-to-br from-red-500/10 to-red-500/5 backdrop-blur">
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <AlertTriangle className="w-8 h-8 mx-auto text-red-500" />
                <p className="text-3xl font-bold text-red-500">{stats.severe}</p>
                <p className="text-sm text-muted-foreground">严重问题</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-orange-500/20 bg-gradient-to-br from-orange-500/10 to-orange-500/5 backdrop-blur">
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <Info className="w-8 h-8 mx-auto text-orange-500" />
                <p className="text-3xl font-bold text-orange-500">{stats.moderate}</p>
                <p className="text-sm text-muted-foreground">中等问题</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-yellow-500/20 bg-gradient-to-br from-yellow-500/10 to-yellow-500/5 backdrop-blur">
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <Zap className="w-8 h-8 mx-auto text-yellow-500" />
                <p className="text-3xl font-bold text-yellow-500">{stats.minor}</p>
                <p className="text-sm text-muted-foreground">轻微问题</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-green-500/20 bg-gradient-to-br from-green-500/10 to-green-500/5 backdrop-blur">
            <CardContent className="pt-6">
              <div className="text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 mx-auto text-green-500" />
                <p className="text-3xl font-bold text-green-500">{stats.repaired}</p>
                <p className="text-sm text-muted-foreground">已修复</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 修复率展示 */}
        <Card className="border-primary/20 bg-card/50 backdrop-blur card-glow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              修复进度
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">整体修复率</span>
              <span className="text-2xl font-bold gradient-text">{repairRate}%</span>
            </div>
            <Progress value={repairRate} className="h-3" />
            <div className="grid grid-cols-3 gap-4 text-center text-sm">
              <div>
                <p className="text-muted-foreground">已修复</p>
                <p className="font-semibold text-green-600">{stats.repaired}</p>
              </div>
              <div>
                <p className="text-muted-foreground">待修复</p>
                <p className="font-semibold text-orange-600">{stats.total - stats.repaired}</p>
              </div>
              <div>
                <p className="text-muted-foreground">总计</p>
                <p className="font-semibold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 问题详情列表 */}
        <Card className="border-primary/20 bg-card/50 backdrop-blur">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-primary" />
              问题详情
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {results.map((result, idx) => (
                <div 
                  key={result.id}
                  className="p-4 rounded-lg border border-border bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline">#{idx + 1}</Badge>
                        <Badge className={
                          result.severity === 'severe' ? 'bg-red-500/20 text-red-600' :
                          result.severity === 'moderate' ? 'bg-orange-500/20 text-orange-600' :
                          'bg-yellow-500/20 text-yellow-600'
                        }>
                          {result.severity === 'severe' ? '严重' :
                           result.severity === 'moderate' ? '中等' : '轻微'}
                        </Badge>
                        <Badge variant="secondary">{result.defect_type}</Badge>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          {result.start_time.toFixed(1)}s - {result.end_time.toFixed(1)}s
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">{result.description}</p>
                    </div>
                    <div>
                      {result.status === 'repaired' ? (
                        <Badge className="bg-green-500/20 text-green-600">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          已修复
                        </Badge>
                      ) : (
                        <Badge variant="outline">待修复</Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 底部成就徽章 */}
        <Card className="border-primary/20 bg-gradient-to-br from-primary/10 via-tech-cyan/10 to-tech-green/10 backdrop-blur">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <Award className="w-16 h-16 mx-auto text-primary" />
              <div>
                <h3 className="text-2xl font-bold gradient-text">处理完成</h3>
                <p className="text-muted-foreground mt-2">
                  感谢使用影视AI修复大师，您的视频已完成智能检测与修复
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Sparkles className="w-4 h-4 text-primary" />
                <span>由豆包1.8 AI驱动</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 底部版权 */}
        <div className="text-center text-sm text-muted-foreground py-8">
          <p>© 2026 影视AI修复大师 · CineAI Repair</p>
          <p className="mt-1">Powered by Doubao 1.8 AI</p>
        </div>
      </div>
    </div>
  );
}
