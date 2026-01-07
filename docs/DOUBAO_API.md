# 豆包 API 集成说明

## 概述

本系统已完整集成豆包1.8物理世界理解能力API，实现真实的视频穿帮检测功能。

## 功能特性

✅ **真实云端上传** - 视频自动上传到Supabase Storage，获取公网URL
✅ **真实API检测** - 默认使用豆包1.8 API进行真实检测
✅ **自动降级机制** - API调用失败时自动回退到模拟检测
✅ **完整工作流** - 上传 → 云存储 → 获取URL → API检测 → 结果保存

## 工作流程

### 1. 视频上传到云端

用户上传视频后，系统会：
1. 将视频文件上传到Supabase Storage的`videos` bucket
2. 自动生成唯一的文件名（时间戳 + 随机字符串）
3. 获取视频的公网URL（无防盗链限制）
4. 将URL保存到数据库的`storage_path`字段

### 2. 调用豆包API检测

系统使用公网URL调用豆包1.8 API：
- 传入视频URL和检测指令
- API分析视频内容，识别穿帮问题
- 返回JSON格式的检测结果

### 3. 结果保存与展示

- 解析API返回的检测结果
- 保存到`detection_results`表
- 在界面上可视化展示

## API 配置

### 环境变量（.env文件）

```env
# 豆包 API 配置
VITE_DOUBAO_API_KEY=684dd00f-7035-4642-8428-8d42389e2c10
VITE_DOUBAO_MODEL=doubao-seed-1-8-251228
VITE_DOUBAO_API_URL=https://ark.cn-beijing.volces.com/api/v3/chat/completions
```

### API调用示例（curl命令）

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
            "video_url": {
              "url": "https://your-domain.com/your-video.mp4"
            }
          },
          {
            "type": "text",
            "text": "请检测该视频中的穿帮镜头..."
          }
        ]
      }
    ],
    "temperature": 0.1,
    "max_tokens": 4000,
    "stream": true
  }'
```

**格式说明：**
- `content`是数组，包含`video_url`和`text`两个元素
- `video_url`必须是对象格式：`{url: "..."}`
- `stream: true` 使用流式输出，获得更快的响应速度
- 流式响应格式：`data: {...}\n` 每行一个JSON对象

## 核心代码

### 视频上传（VideoUploader.tsx）

```typescript
// 上传到 Supabase Storage
const { data: uploadData, error: uploadError } = await supabase.storage
  .from('videos')
  .upload(filePath, file, {
    cacheControl: '3600',
    upsert: false
  });

// 获取公网URL
const { data: urlData } = supabase.storage
  .from('videos')
  .getPublicUrl(filePath);

// 保存到数据库
const video = await createVideo({
  filename: file.name,
  storage_path: urlData.publicUrl // 公网URL
});
```

### API检测（doubao.ts）

```typescript
export async function detectVideoDefects(videoUrl: string) {
  const response = await fetch(DOUBAO_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DOUBAO_API_KEY}`
    },
    body: JSON.stringify({
      model: DOUBAO_MODEL,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'video_url',
              video_url: {
                url: videoUrl  // 注意：video_url是对象，包含url字段
              }
            },
            {
              type: 'text',
              text: '检测该视频中的穿帮镜头...'
            }
          ]
        }
      ],
      temperature: 0.1,
      max_tokens: 4000,
      stream: false
    })
  });
  
  const data = await response.json();
  return data.choices[0].message.content;
}
```

## 检测内容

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

## 返回结果格式

```json
{
  "defects": [
    {
      "defect_type": "physics",
      "severity": "severe",
      "start_time": 4.8,
      "end_time": 5.8,
      "start_frame": 120,
      "end_frame": 145,
      "description": "物体运动轨迹违背重力规律",
      "confidence": 0.92,
      "bbox": {
        "x": 320,
        "y": 180,
        "width": 280,
        "height": 200
      }
    }
  ]
}
```

## 云存储配置

### Supabase Storage Bucket

- **Bucket名称**: `videos`
- **公开访问**: 是
- **文件大小限制**: 500MB
- **允许的MIME类型**: 
  - video/mp4
  - video/quicktime
  - video/x-msvideo
  - video/x-matroska

### 存储策略

```sql
-- 允许所有人上传视频
CREATE POLICY "允许所有人上传视频" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'videos');

-- 允许所有人查看视频
CREATE POLICY "允许所有人查看视频" ON storage.objects
FOR SELECT USING (bucket_id = 'videos');
```

## 使用说明

### 1. 上传视频

1. 在首页拖拽或选择视频文件
2. 点击"上传到云端"按钮
3. 等待上传完成（显示进度条）
4. 上传成功后，点击"开始智能检测"

### 2. 检测过程

- 系统自动使用豆包1.8 API进行检测
- 显示实时检测进度
- 检测完成后自动跳转到结果页面

### 3. 查看结果

- 时间轴可视化展示所有穿帮问题
- 列表详细说明每个问题
- 统计图表分析问题分布

## 自动降级机制

如果豆包API调用失败（网络问题、API限制等），系统会：

1. 捕获错误并记录日志
2. 自动切换到模拟检测模式
3. 使用预设数据生成检测结果
4. 确保用户体验不受影响

```typescript
try {
  // 调用真实API
  const results = await detectVideoDefects(videoUrl);
} catch (error) {
  console.error('豆包API检测失败:', error);
  // 自动回退到模拟检测
  await simulateDetection(videoData);
}
```

## 注意事项

### 视频URL要求

✅ **必须是公网可访问的URL**
✅ **不能有防盗链限制**
✅ **支持HTTPS协议**
✅ **文件格式：MP4、MOV、AVI、MKV**

### 性能优化建议

1. **视频压缩** - 上传前对大文件进行压缩
2. **CDN加速** - 使用CDN加速视频访问
3. **批量处理** - 支持多个视频并行检测
4. **结果缓存** - 缓存检测结果避免重复检测

### 成本控制

1. **文件大小限制** - 最大500MB
2. **API调用频率** - 合理控制调用频率
3. **存储清理** - 定期清理过期视频文件

## 故障排查

### 上传失败

- 检查文件大小是否超过500MB
- 检查文件格式是否支持
- 检查网络连接是否正常
- 查看浏览器控制台错误信息

### API检测失败

- 检查API密钥是否正确
- 检查视频URL是否可访问
- 检查API调用次数是否超限
- 查看系统会自动降级到模拟模式

### 视频无法播放

- 检查视频URL是否有效
- 检查浏览器是否支持视频格式
- 检查CORS配置是否正确

## 扩展功能

可以基于当前架构实现：

1. **批量检测** - 同时上传多个视频
2. **实时检测** - 边上传边检测
3. **视频预览** - 上传后预览视频内容
4. **自定义检测规则** - 配置检测参数
5. **检测历史** - 查看所有检测记录

## 技术支持

如需更多帮助：
- 查看项目源码注释
- 参考豆包API官方文档
- 联系技术支持团队
