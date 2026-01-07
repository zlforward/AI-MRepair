# 任务：视频穿帮检测与修复系统

## 计划
- [x] 步骤1：项目基础配置
  - [x] 读取并分析现有配置文件（index.css, tailwind.config.js, routes.tsx）
  - [x] 设计深色科技感主题配色系统
  - [x] 初始化Supabase数据库
- [x] 步骤2：数据库设计与实现
  - [x] 创建视频记录表（videos）
  - [x] 创建检测结果表（detection_results）
  - [x] 创建修复历史表（repair_history）
  - [x] 创建类型定义文件
  - [x] 实现数据库API封装
- [x] 步骤3：布局与路由配置
  - [x] 创建主布局组件
  - [x] 配置所有页面路由
- [x] 步骤4：核心页面开发
  - [x] 首页/上传页面
  - [x] 检测进度页面
  - [x] 检测结果页面
  - [x] 修复页面
  - [x] 复核页面
  - [x] 下载报告页面
- [x] 步骤5：业务组件开发
  - [x] 视频上传组件
  - [x] 视频播放器组件
  - [x] 时间轴组件
  - [x] 标注框组件
  - [x] 对比查看器组件
  - [x] 统计图表组件
  - [x] 穿帮列表组件
  - [x] 流程展示组件
- [x] 步骤6：豆包API集成
  - [x] 配置豆包API环境变量
  - [x] 创建豆包API服务文件
  - [x] 集成视频检测功能
  - [x] 实现自动降级机制
  - [x] 编写API使用文档
- [x] 步骤7：云存储集成
  - [x] 创建Supabase Storage Bucket
  - [x] 配置存储策略（公开访问）
  - [x] 更新VideoUploader组件实现真实上传
  - [x] 获取视频公网URL
  - [x] 默认启用真实API检测
- [x] 步骤8：代码验证与优化
  - [x] 运行lint检查
  - [x] 更新README文档
  - [x] 更新API集成文档
- [x] 步骤9：界面显示API日志
  - [x] 修改doubao.ts添加日志回调
  - [x] 更新DetectionProgressPage添加日志状态
  - [x] 在界面显示请求和响应报文
  - [x] 更新文档说明界面显示功能
- [x] 步骤10：修复API参数格式
  - [x] 修复video_url参数格式（对象而非字符串）
  - [x] 更新文档说明正确格式
  - [x] 添加常见错误解决方案
  - [x] 参考官方图片API格式完善文档
  - [x] 添加curl命令示例
- [x] 步骤11：使用官方标准格式
  - [x] 修正video_url为对象格式（官方标准）
  - [x] 启用流式输出（stream: true）
  - [x] 实现流式响应处理逻辑
  - [x] 更新所有文档说明正确格式
  - [x] 统一视频API和图片API的对象格式
- [x] 步骤12：添加视频验证功能
  - [x] 实现视频文件验证逻辑
  - [x] 检查视频时长、体积、分辨率
  - [x] 显示平台限制提示
  - [x] 显示验证结果（错误/警告/通过）
  - [x] 根据验证结果禁用/启用上传按钮
  - [x] 添加FFmpeg压缩命令提示
  - [x] 更新README文档说明视频要求
- [x] 步骤13：添加视频拆帧和图片修复功能
  - [x] 创建FrameExtractor组件（视频拆帧）
  - [x] 使用canvas提取穿帮帧
  - [x] 在帧上绘制bbox标注框
  - [x] 显示错误帧网格和大图预览
  - [x] 创建image-repair Edge Function
  - [x] 集成图片生成与编辑API
  - [x] 生成修复提示词
  - [x] 部署Edge Function
- [x] 步骤14：优化侧边栏和深色主题
  - [x] 合并路由（检测、修复与复核、报告）
  - [x] 创建统一的DetectionPage
  - [x] 集成视频预览和错误帧显示
  - [x] 增强深色背景渐变效果
  - [x] 添加炫酷卡片光晕效果
  - [x] 添加渐变文字和按钮效果
  - [x] 自定义滚动条样式
- [x] 步骤15：整合为统一Agent界面
  - [x] 创建AgentPage（统一的AI Agent风格界面）
  - [x] 合并所有修复流程为一个页面
  - [x] 实现对话式交互（上传→检测→提取→修复→导出）
  - [x] 左侧流程步骤展示
  - [x] 右侧主工作区动态切换
  - [x] 集成API日志显示
  - [x] 实现批量修复功能
  - [x] 修复前后对比展示
  - [x] 简化路由为单一入口
  - [x] 移除侧边栏导航
  - [x] 移除冗余页面（HomePage、DetectionPage、RepairPage、ReviewPage、ReportPage）
  - [x] 优化FrameExtractor支持从数据库自动加载

## 完成总结
✅ 已完成所有功能模块的开发
✅ 数据库表结构设计完成并应用
✅ 统一的AI Agent风格界面
✅ 豆包1.8 API已成功集成（官方标准格式）
✅ 视频云存储功能已实现（Supabase Storage）
✅ 支持真实视频上传并获取公网URL
✅ 使用流式输出提升响应速度
✅ 完整的流式响应处理逻辑
✅ 视频自动验证功能（时长/体积/分辨率）
✅ 平台限制提示和FFmpeg优化建议
✅ 视频拆帧功能（canvas提取关键帧）
✅ 错误帧bbox标注和可视化
✅ 图片修复Edge Function（集成图片生成API）
✅ 智能修复提示词生成
✅ 批量修复功能（一键修复所有错误帧）
✅ 修复前后对比展示
✅ 对话式交互流程（上传→检测→提取→修复→导出）
✅ 炫酷深色主题（渐变背景、光晕效果、渐变文字）
✅ 完整的API调用日志系统（输入输出报文可见）
✅ 单页面应用（移除冗余页面和侧边栏）
✅ 代码通过 lint 检查
✅ 文档完善（README.md + DOUBAO_API.md + API_DEBUG_GUIDE.md + API_QUICK_REFERENCE.md）

## 真实检测功能说明

### 云存储配置
- **Bucket名称**: videos
- **公开访问**: 是
- **文件大小限制**: 500MB
- **支持格式**: MP4、MOV、AVI、MKV

### 工作流程
1. 用户上传视频 → 自动上传到Supabase Storage
2. 获取视频公网URL（无防盗链）
3. 使用公网URL调用豆包1.8 API进行检测
4. 解析API返回结果并保存到数据库
5. 可视化展示检测结果

### 豆包API配置
- API密钥：684dd00f-7035-4642-8428-8d42389e2c10
- 模型：doubao-seed-1-8-251228
- 服务文件：src/services/doubao.ts
- 默认启用真实API检测（useRealAPI=true）
- 自动降级：API失败时回退到模拟检测

### API调用日志
- **完整的输入输出报文**：在浏览器Console和界面中可见
- **界面实时显示**：检测进度页面显示"豆包API调用日志"卡片
- **请求报文**：包含model、messages、temperature等完整参数
- **响应报文**：包含choices、usage等完整响应
- **详细日志**：包含API配置、请求状态、耗时、错误信息等
- **查看方法1**：在检测进度页面向下滚动查看日志卡片
- **查看方法2**：按F12打开开发者工具 → Console标签
- **文档**：docs/API_DEBUG_GUIDE.md

### 关键文件
- VideoUploader.tsx：实现真实上传到云端
- DetectionProgressPage.tsx：调用豆包API进行检测
- doubao.ts：豆包API服务封装（含详细日志）
- ApiDebugLog.tsx：API调试日志组件
- docs/DOUBAO_API.md：完整的API集成文档
- docs/API_DEBUG_GUIDE.md：API调试指南
