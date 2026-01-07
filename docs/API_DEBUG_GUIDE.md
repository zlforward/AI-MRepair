# 如何查看豆包API调用的输入输出报文

## 方法1：浏览器开发者工具（推荐）

### 步骤：

1. **打开浏览器开发者工具**
   - Chrome/Edge: 按 `F12` 或 `Ctrl+Shift+I` (Windows) / `Cmd+Option+I` (Mac)
   - Firefox: 按 `F12` 或 `Ctrl+Shift+K`

2. **切换到 Console（控制台）标签**

3. **上传视频并开始检测**

4. **查看详细日志输出**

### 日志内容说明：

#### 检测开始
```
=== 开始真实API检测 ===
视频信息: {
  id: "xxx",
  filename: "test.mp4",
  storage_path: "https://...",
  format: "mp4",
  file_size: 1234567
}
```

#### API配置信息
```
=== 豆包API调用开始 ===
视频URL: https://backend.appmiaoda.com/...
API配置: {
  url: "https://ark.cn-beijing.volces.com/api/v3/chat/completions",
  model: "doubao-seed-1-8-251228",
  apiKey: "684dd00f-7..."
}
```

#### 请求报文（完整的JSON）
```json
=== 请求报文 ===
{
  "model": "doubao-seed-1-8-251228",
  "messages": [
    {
      "role": "user",
      "content": [
        {
          "type": "video_url",
          "video_url": "https://..."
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
  "stream": false
}
```

#### 请求状态
```
发送请求到豆包API...
请求耗时: 2345ms
响应状态: 200 OK
响应头: {...}
```

#### 响应报文（完整的JSON）
```json
=== 响应报文 ===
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

#### API返回内容
```
=== API返回内容 ===
{
  "defects": [
    {
      "defect_type": "physics",
      "severity": "severe",
      "start_time": 4.8,
      "end_time": 5.8,
      ...
    }
  ]
}
```

#### 解析结果
```
=== 解析后的检测结果 ===
检测到 5 个穿帮问题
```

#### 保存到数据库
```
转换后的数据库记录: [...]
保存检测结果到数据库...
✓ 检测结果已保存
```

#### 检测完成
```
=== 真实API检测完成 ===
```

## 方法2：Network（网络）标签查看

### 步骤：

1. **打开开发者工具，切换到 Network 标签**

2. **开始检测视频**

3. **找到豆包API的请求**
   - 查找 `ark.cn-beijing.volces.com` 的请求
   - 或搜索 `chat/completions`

4. **查看请求详情**
   - **Headers（请求头）**：查看Authorization、Content-Type等
   - **Payload（请求体）**：查看完整的请求JSON
   - **Response（响应）**：查看API返回的完整响应

### 示例截图位置：

```
Network 标签
├── Name: chat/completions
├── Status: 200
├── Type: fetch
├── Size: 2.3 KB
└── Time: 2.34s

点击该请求后，右侧显示：
├── Headers（请求头）
│   ├── Request URL: https://ark.cn-beijing.volces.com/api/v3/chat/completions
│   ├── Request Method: POST
│   ├── Status Code: 200 OK
│   └── Request Headers:
│       ├── Authorization: Bearer 684dd00f-...
│       └── Content-Type: application/json
├── Payload（请求体）
│   └── 完整的JSON请求数据
└── Response（响应）
    └── 完整的JSON响应数据
```

## 方法3：导出日志

### 在Console中执行：

```javascript
// 复制所有日志
copy(console.log.history)

// 或者手动复制控制台内容
// 右键 -> Save as... 保存日志
```

## 常见问题排查

### 1. 看到"回退到模拟检测模式"

**原因：** API调用失败

**查看错误信息：**
```
=== 豆包API调用失败 ===
错误类型: Error
错误信息: API调用失败: 401 Unauthorized
错误堆栈: ...
```

**可能的原因：**
- API密钥无效或过期
- 视频URL无法访问
- 网络连接问题
- API服务异常

### 2. 看到"视频URL无效"

**错误信息：**
```
视频URL无效，需要公网可访问的URL
当前URL: /videos/xxx
```

**解决方法：**
- 确保视频已上传到Supabase Storage
- 检查storage_path字段是否为完整的HTTP(S) URL
- 确认Supabase Storage bucket配置为公开访问

### 3. API返回空结果

**日志显示：**
```
⚠ 未检测到任何问题，不保存结果
```

**可能原因：**
- 视频质量很好，确实没有穿帮
- API无法访问视频URL
- 视频格式不支持
- 视频内容无法解析

## 调试技巧

### 1. 过滤日志

在Console中使用过滤器：
- 输入 `豆包` 只看豆包相关日志
- 输入 `===` 只看重要的分隔日志
- 输入 `error` 只看错误信息

### 2. 保存日志

```javascript
// 右键Console -> Save as... 
// 保存为 api-debug.log
```

### 3. 清空日志

```javascript
// 点击Console左上角的 🚫 图标
// 或按 Ctrl+L (Windows) / Cmd+K (Mac)
```

## 验证真实API调用

### 确认是真实API而非模拟：

1. **查看日志中是否有：**
   ```
   === 豆包API调用开始 ===
   发送请求到豆包API...
   ```

2. **查看Network标签是否有：**
   - 请求到 `ark.cn-beijing.volces.com`
   - 请求耗时 > 1秒（真实API需要时间）

3. **查看返回结果是否：**
   - 每次检测结果不同（模拟检测结果固定）
   - 包含真实的置信度和坐标信息

## 示例：完整的成功调用日志

```
=== 开始真实API检测 ===
视频信息: {...}
检查视频URL有效性...
视频URL: https://backend.appmiaoda.com/projects/supabase267140506666975232/storage/v1/object/public/videos/videos/1736256789123_abc123.mp4
✓ 视频URL有效，开始调用豆包API

=== 豆包API调用开始 ===
API配置: {...}
=== 请求报文 ===
{...完整JSON...}
发送请求到豆包API...
请求耗时: 3456ms
响应状态: 200 OK
=== 响应报文 ===
{...完整JSON...}
=== API返回内容 ===
{...检测结果...}
成功解析JSON格式响应
=== 解析后的检测结果 ===
检测到 3 个穿帮问题
转换后的数据库记录: [...]
保存检测结果到数据库...
✓ 检测结果已保存
=== 真实API检测完成 ===
```

## 联系支持

如果遇到问题，请提供：
1. 完整的Console日志
2. Network标签的请求详情截图
3. 视频文件信息（大小、格式、时长）
4. 错误发生的具体步骤

## 界面实时显示

除了浏览器控制台，系统还在检测进度页面提供了可视化的API日志展示。

### 显示位置

在**检测进度页面**（`/detection-progress`），检测过程中会自动显示"豆包API调用日志"卡片。

### 显示内容

#### 1. 请求信息
- **请求时间**：API调用的时间戳
- **状态码**：HTTP响应状态码（200表示成功）
- **耗时**：API调用的总耗时（毫秒）

#### 2. 请求报文
完整的JSON格式请求体，包括：
- `model`: 使用的模型名称
- `messages`: 包含视频URL和检测指令
- `temperature`: 温度参数
- `max_tokens`: 最大token数
- `stream`: 是否流式输出

#### 3. 响应报文
完整的JSON格式响应体，包括：
- `id`: 请求ID
- `choices`: AI返回的内容
- `usage`: token使用情况
- `created`: 创建时间戳

#### 4. 错误信息
如果API调用失败，会显示详细的错误信息。

### 使用方法

1. **上传视频**：在首页上传视频文件
2. **开始检测**：点击"开始智能检测"按钮
3. **查看日志**：在检测进度页面向下滚动，即可看到"豆包API调用日志"卡片
4. **查看报文**：
   - 点击"请求报文"区域查看发送给API的完整数据
   - 点击"响应报文"区域查看API返回的完整数据
   - 报文区域支持滚动查看完整内容

### 界面特点

- ✅ **实时更新**：API调用过程中实时显示日志
- ✅ **格式化显示**：JSON自动格式化，易于阅读
- ✅ **状态标识**：不同状态用不同颜色的Badge标识
- ✅ **可滚动查看**：长内容支持滚动查看
- ✅ **错误高亮**：错误信息用红色警告框显示

### 示例截图说明

```
┌─────────────────────────────────────────┐
│ 豆包API调用日志                          │
├─────────────────────────────────────────┤
│ 请求时间  2026-01-07 14:30:25          │
│ 状态码: 200  耗时: 2345ms               │
│                                         │
│ → 请求报文                              │
│ ┌─────────────────────────────────────┐ │
│ │ {                                   │ │
│ │   "model": "doubao-seed-1-8-251228",│ │
│ │   "messages": [...]                 │ │
│ │ }                                   │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ ← 响应报文                              │
│ ┌─────────────────────────────────────┐ │
│ │ {                                   │ │
│ │   "choices": [...]                  │ │
│ │   "usage": {...}                    │ │
│ │ }                                   │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

### 对比：控制台 vs 界面显示

| 特性 | 浏览器控制台 | 界面显示 |
|------|------------|---------|
| 查看方式 | 需要按F12打开 | 直接在页面显示 |
| 格式化 | 需要手动展开 | 自动格式化 |
| 保存 | 需要手动复制 | 可直接截图 |
| 用户友好度 | 技术人员 | 所有用户 |
| 详细程度 | 非常详细 | 关键信息 |

### 最佳实践

1. **普通用户**：查看界面显示的日志即可
2. **技术人员**：同时查看控制台获取更详细的调试信息
3. **问题反馈**：截图界面日志 + 复制控制台日志
4. **性能分析**：关注"耗时"指标，评估API响应速度

### 注意事项

- 只有使用真实API检测时才会显示日志
- 模拟检测模式不会显示API日志
- 日志在检测完成后会保留，可随时查看
- 刷新页面后日志会清空

## 常见API错误及解决方案

### 错误1: InvalidParameter - video_url格式错误

**错误信息：**
```json
{
  "error": {
    "code": "InvalidParameter",
    "message": "The parameter `messages.content.video_url` specified in the request are not valid: expected an object, but got \"https://...\" instead.",
    "param": "messages.content.video_url",
    "type": "BadRequest"
  }
}
```

**原因：**
这个错误信息具有误导性。实际上，视频API的`video_url`参数应该是字符串，而不是对象。

**正确格式（官方标准）：**
```json
{
  "type": "video_url",
  "video_url": "https://example.com/video.mp4"  // ✅ 正确：直接传字符串
}
```

**错误格式：**
```json
{
  "type": "video_url",
  "video_url": {
    "url": "https://example.com/video.mp4"  // ❌ 错误：不需要对象包装
  }
}
```

**重要说明：**
- 视频API：`video_url`直接使用字符串
- 图片API：`image_url`需要对象格式 `{url: "..."}`
- 两者格式不同，请注意区分

**解决方案：**
系统已修复此问题，确保`video_url`参数格式正确。

### 错误2: 401 Unauthorized

**原因：**
- API密钥无效或过期
- API密钥格式错误

**解决方案：**
1. 检查`.env`文件中的`VITE_DOUBAO_API_KEY`
2. 确认API密钥是否有效
3. 联系管理员获取新的API密钥

### 错误3: 视频URL无法访问

**原因：**
- 视频URL不是公网可访问
- 视频URL有防盗链限制
- 网络连接问题

**解决方案：**
1. 确认视频已上传到Supabase Storage
2. 检查Storage bucket是否设置为公开访问
3. 在浏览器中直接访问视频URL测试

### 错误4: 超时错误

**原因：**
- 视频文件过大
- 网络速度慢
- API服务繁忙

**解决方案：**
1. 压缩视频文件
2. 检查网络连接
3. 稍后重试
