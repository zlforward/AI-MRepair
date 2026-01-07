import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MainLayout from '@/components/layouts/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Upload, FileVideo, CheckCircle2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import VideoUploader from '@/components/video/VideoUploader';
import ProcessFlow from '@/components/video/ProcessFlow';

export default function HomePage() {
  const navigate = useNavigate();
  const [uploadedVideoId, setUploadedVideoId] = useState<string | null>(null);

  const handleUploadSuccess = (videoId: string) => {
    setUploadedVideoId(videoId);
  };

  const handleStartDetection = () => {
    if (uploadedVideoId) {
      navigate(`/detection-progress?videoId=${uploadedVideoId}`);
    }
  };

  return (
    <MainLayout>
      <div className="container max-w-7xl mx-auto p-6 xl:p-8 space-y-8">
        {/* 页面标题 */}
        <div className="space-y-2">
          <h1 className="text-3xl xl:text-4xl font-bold text-foreground">
            视频穿帮检测与修复
            <span className="text-primary ml-2">一站式解决方案</span>
          </h1>
          <p className="text-muted-foreground text-base xl:text-lg">
            基于豆包1.8物理世界理解能力，自动识别并修复穿帮镜头
          </p>
        </div>

        {/* 流程展示 */}
        <ProcessFlow />

        {/* 上传区域 */}
        <Card className="border-2 border-dashed border-border hover:border-primary transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5 text-primary" />
              上传视频
            </CardTitle>
            <CardDescription>
              支持 4K 分辨率，MP4/MOV/AVI 等主流格式
            </CardDescription>
          </CardHeader>
          <CardContent>
            <VideoUploader onUploadSuccess={handleUploadSuccess} />
          </CardContent>
        </Card>

        {/* 开始检测按钮 */}
        {uploadedVideoId && (
          <Card className="bg-primary/5 border-primary">
            <CardContent className="pt-6">
              <div className="flex flex-col xl:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">视频上传成功</h3>
                    <p className="text-sm text-muted-foreground">
                      点击开始检测，AI 将自动分析视频中的穿帮问题
                    </p>
                  </div>
                </div>
                <Button 
                  size="lg" 
                  onClick={handleStartDetection}
                  className="gap-2"
                >
                  <Sparkles className="w-5 h-5" />
                  开始智能检测
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 功能特性 */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <Card className="bg-card hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-tech-cyan/10 flex items-center justify-center mb-2">
                <FileVideo className="w-6 h-6 text-tech-cyan" />
              </div>
              <CardTitle className="text-lg">多格式支持</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                支持 MP4、MOV、AVI 等主流视频格式，自动解析元数据并优化处理
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-tech-green/10 flex items-center justify-center mb-2">
                <Sparkles className="w-6 h-6 text-tech-green" />
              </div>
              <CardTitle className="text-lg">AI 智能检测</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                基于物理规则、时空逻辑、场景一致性等多维度分析，精准定位穿帮问题
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-tech-blue/10 flex items-center justify-center mb-2">
                <CheckCircle2 className="w-6 h-6 text-tech-blue" />
              </div>
              <CardTitle className="text-lg">一键修复</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                生成式 AI 自动修复，保持原片质量与格式，支持人工复核与微调
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
