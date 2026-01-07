# 豆包 API 集成说明

## 概述

本系统已集成豆包1.8物理世界理解能力API，用于视频穿帮检测。

## API 配置

### 环境变量配置（.env文件）

```env
VITE_DOUBAO_API_KEY=684dd00f-7035-4642-8428-8d42389e2c10
VITE_DOUBAO_MODEL=doubao-seed-1-8-251228
VITE_DOUBAO_API_URL=https://ark.cn-beijing.volces.com/api/v3/chat/completions
```

## 使用方式

### 1. 视频检测

系统提供两种检测模式：

#### 模拟检测模式（默认）
- 使用预设的模拟数据进行演示
- 无需真实API调用
- 适合开发和测试

#### 真实API检测模式
- 调用豆包1.8 API进行真实检测
- 需要视频的公网URL（无防盗链）
- 在 `DetectionProgressPage.tsx` 中设置 `useRealAPI = true`

### 2. API 服务文件

位置：`src/services/doubao.ts`

提供的功能：
- `detectVideoDefects(videoUrl)` - 检测视频穿帮
- `analyzeFrame(imageUrl, prompt)` - 分析单帧图片
- `generateRepairSuggestion(defectType, description)` - 生成修复建议

### 3. 使用示例

```typescript
import { detectVideoDefects } from '@/services/doubao';

// 检测视频
const results = await detectVideoDefects('https://your-domain.com/video.mp4');

// 结果格式
[
  {
    defect_type: 'physics',
    severity: 'severe',
    start_time: 4.8,
    end_time: 5.8,
    start_frame: 120,
    end_frame: 145,
    description: '物体运动轨迹违背重力规律',
    confidence: 0.92,
    bbox: { x: 320, y: 180, width: 280, height: 200 }
  }
]
```

## API 调用格式

### 请求示例

```bash
curl https://ark.cn-beijing.volces.com/api/v3/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer 684dd00f-7035-4642-8428-8d42389e2c10" \
  -d '{
    "model": "doubao-seed-1-8-251228",
    "messages": [
      {
        "role": "user",
        "content": [
          {
            "type": "video_url",
            "video_url": "https://your-domain.com/your-video.mp4"
          },
          {
            "type": "text",
            "text": "检测该视频中的穿帮镜头..."
          }
        ]
      }
    ],
    "temperature": 0.1,
    "max_tokens": 4000,
    "stream": false
  }'
```

### 检测内容

API会检测以下类型的穿帮：

1. **物理规则违背** (physics)
   - 运动轨迹不合理
   - 光影一致性问题
   - 力学状态异常

2. **时空逻辑问题** (temporal)
   - 不符合场景的元素
   - 时代错误

3. **道具着装问题** (props)
   - 道具突然消失/出现
   - 着装状态变化

4. **后期合成瑕疵** (compositing)
   - 抠像残留
   - 特效融合问题
   - 字幕水印错位

5. **音视频不同步** (audio_sync)
   - 口型不匹配
   - 动作音效不同步

## 注意事项

### 视频URL要求
- 必须是公网可访问的URL
- 不能有防盗链限制
- 建议使用云存储服务（如阿里云OSS、腾讯云COS等）

### 实际部署建议

1. **视频上传流程**
   ```
   用户上传 → 临时存储 → 上传到云存储 → 获取公网URL → 调用API检测
   ```

2. **云存储配置**
   - 配置CORS允许跨域访问
   - 设置合理的过期时间
   - 使用CDN加速访问

3. **成本优化**
   - 对视频进行压缩和预处理
   - 缓存检测结果
   - 批量处理降低API调用次数

## 切换到真实API模式

修改 `src/pages/DetectionProgressPage.tsx`：

```typescript
// 第22行，将 false 改为 true
const [useRealAPI, setUseRealAPI] = useState(true);
```

或者添加一个开关让用户选择：

```typescript
<Switch 
  checked={useRealAPI}
  onCheckedChange={setUseRealAPI}
  label="使用真实API检测"
/>
```

## 错误处理

系统已实现自动降级机制：
- 如果真实API调用失败，会自动回退到模拟检测模式
- 所有错误都会被捕获并显示友好的错误提示
- 支持重试机制

## 扩展功能

可以基于豆包API实现更多功能：

1. **单帧分析** - 分析特定帧的问题
2. **修复建议** - 生成针对性的修复方案
3. **批量检测** - 同时检测多个视频
4. **实时预览** - 边上传边检测

## 技术支持

如需更多帮助，请参考：
- 豆包API官方文档
- 项目源码中的注释
- 联系技术支持团队
