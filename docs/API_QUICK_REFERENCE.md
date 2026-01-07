# 豆包API快速参考

## 正确的API调用格式（官方标准）

### 视频检测（流式输出）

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
              "url": "https://example.com/video.mp4"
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

**JSON格式：**
```json
{
  "model": "doubao-seed-1-8-251228",
  "messages": [
    {
      "role": "user",
      "content": [
        {
          "type": "video_url",
          "video_url": {
            "url": "https://example.com/video.mp4"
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
}
```

### 图片分析（官方示例）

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
            "type": "image_url",
            "image_url": {
              "url": "https://ark-project.tos-cn-beijing.ivolces.com/images/view.jpeg"
            }
          },
          {
            "type": "text",
            "text": "图片主要讲了什么?"
          }
        ]
      }
    ]
  }'
```

**JSON格式：**
```json
{
  "model": "doubao-seed-1-8-251228",
  "messages": [
    {
      "role": "user",
      "content": [
        {
          "type": "image_url",
          "image_url": {
            "url": "https://example.com/image.jpg"
          }
        },
        {
          "type": "text",
          "text": "分析这张图片..."
        }
      ]
    }
  ],
  "temperature": 0.1,
  "max_tokens": 1000,
  "stream": false
}
```

## 关键要点

### ✅ 正确格式（官方标准）

```javascript
// 视频URL - 使用对象格式
{
  type: 'video_url',
  video_url: {
    url: 'https://...'  // ✅ 正确：对象包装
  }
}

// 图片URL - 使用对象格式
{
  type: 'image_url',
  image_url: {
    url: 'https://...'  // ✅ 正确：对象包装
  }
}

// 流式输出
{
  stream: true  // ✅ 推荐：使用流式输出获得更快响应
}
```

### ❌ 错误格式

```javascript
// 视频URL直接使用字符串 - 错误
{
  type: 'video_url',
  video_url: 'https://...'  // ❌ 错误：需要对象包装
}

// 非流式输出 - 不推荐
{
  stream: false  // ⚠️ 不推荐：响应较慢
}
```

### 重要说明

1. **视频URL格式**：必须使用对象格式 `{url: "..."}`
2. **图片URL格式**：必须使用对象格式 `{url: "..."}`
3. **流式输出**：推荐使用 `stream: true` 获得更快的响应速度
4. **响应处理**：流式输出需要逐块读取 `data:` 开头的行

## 环境变量配置

```env
# .env文件
VITE_DOUBAO_API_KEY=684dd00f-7035-4642-8428-8d42389e2c10
VITE_DOUBAO_MODEL=doubao-seed-1-8-251228
VITE_DOUBAO_API_URL=https://ark.cn-beijing.volces.com/api/v3/chat/completions
```

## 响应格式

### 成功响应

```json
{
  "id": "xxx",
  "object": "chat.completion",
  "created": 1234567890,
  "model": "doubao-seed-1-8-251228",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "{\"defects\": [...]}"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 123,
    "completion_tokens": 456,
    "total_tokens": 579
  }
}
```

### 错误响应

```json
{
  "error": {
    "code": "InvalidParameter",
    "message": "错误描述",
    "param": "参数名",
    "type": "BadRequest"
  }
}
```

## 常见错误码

| 错误码 | 说明 | 解决方案 |
|--------|------|----------|
| 400 | 请求参数错误 | 检查参数格式 |
| 401 | 认证失败 | 检查API密钥 |
| 403 | 权限不足 | 联系管理员 |
| 404 | 资源不存在 | 检查URL |
| 429 | 请求过多 | 降低请求频率 |
| 500 | 服务器错误 | 稍后重试 |

## 调试技巧

1. **查看界面日志**
   - 在检测进度页面查看"豆包API调用日志"卡片
   - 查看完整的请求和响应报文

2. **查看控制台日志**
   - 按F12打开开发者工具
   - 切换到Console标签
   - 查看详细的调试信息

3. **验证视频URL**
   - 在浏览器中直接访问视频URL
   - 确认可以正常播放
   - 确认没有防盗链限制

## 性能优化建议

1. **视频大小**：建议不超过100MB
2. **视频时长**：建议不超过5分钟
3. **视频格式**：推荐MP4格式
4. **网络环境**：确保稳定的网络连接

## 技术支持

如遇问题，请提供：
1. 完整的错误信息
2. 请求报文（从界面或控制台复制）
3. 响应报文（从界面或控制台复制）
4. 视频URL和文件信息
