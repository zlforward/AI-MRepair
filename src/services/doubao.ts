// 豆包 API 服务
const DOUBAO_API_KEY = import.meta.env.VITE_DOUBAO_API_KEY;
const DOUBAO_MODEL = import.meta.env.VITE_DOUBAO_MODEL;
const DOUBAO_API_URL = import.meta.env.VITE_DOUBAO_API_URL;

export interface DoubaoDetectionResult {
  defect_type: 'physics' | 'temporal' | 'props' | 'compositing' | 'audio_sync';
  severity: 'minor' | 'moderate' | 'severe';
  start_time: number;
  end_time: number;
  start_frame: number;
  end_frame: number;
  description: string;
  confidence: number;
  bbox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface DoubaoApiLog {
  requestBody: Record<string, unknown>;
  responseBody?: Record<string, unknown>;
  requestTime: string;
  responseTime?: string;
  duration?: number;
  status?: number;
  error?: string;
}

/**
 * 调用豆包 API 检测视频穿帮
 * @param videoUrl 视频的公网URL（需无防盗链）
 * @param onLog 日志回调函数
 * @returns 检测结果数组
 */
export async function detectVideoDefects(
  videoUrl: string,
  onLog?: (log: DoubaoApiLog) => void
): Promise<DoubaoDetectionResult[]> {
  console.log('=== 豆包API调用开始 ===');
  console.log('视频URL:', videoUrl);
  console.log('API配置:', {
    url: DOUBAO_API_URL,
    model: DOUBAO_MODEL,
    apiKey: DOUBAO_API_KEY ? `${DOUBAO_API_KEY.substring(0, 10)}...` : '未配置'
  });

  const requestBody = {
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
            text: `请检测该视频中的穿帮镜头，并以JSON格式输出结果。要求：
1. 检测物理规则违背（运动轨迹、光影一致性、力学状态）
2. 检测时空逻辑问题（不符合场景的元素）
3. 检测道具着装一致性问题
4. 检测后期合成瑕疵（抠像残留、特效融合）
5. 检测音视频同步问题

请按以下JSON格式返回（返回数组，每个问题一个对象）：
{
  "defects": [
    {
      "defect_type": "physics|temporal|props|compositing|audio_sync",
      "severity": "minor|moderate|severe",
      "start_time": 开始时间（秒）,
      "end_time": 结束时间（秒）,
      "start_frame": 开始帧数,
      "end_frame": 结束帧数,
      "description": "详细描述问题",
      "confidence": 0.0-1.0之间的置信度,
      "bbox": {
        "x": 问题区域左上角X坐标（可选）,
        "y": 问题区域左上角Y坐标（可选）,
        "width": 问题区域宽度（可选）,
        "height": 问题区域高度（可选）
      }
    }
  ]
}`
          }
        ]
      }
    ],
    temperature: 0.1,
    max_tokens: 4000,
    stream: true  // 使用流式输出
  };

  console.log('=== 请求报文 ===');
  console.log(JSON.stringify(requestBody, null, 2));

  const requestTime = new Date().toISOString();
  const startTime = Date.now();

  // 初始化日志
  const apiLog: DoubaoApiLog = {
    requestBody,
    requestTime
  };

  try {
    console.log('发送请求到豆包API...');
    
    // 创建AbortController用于超时控制
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 600000); // 10分钟超时
    
    try {
      const response = await fetch(DOUBAO_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${DOUBAO_API_KEY}`
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });

      clearTimeout(timeoutId); // 清除超时定时器

      const requestDuration = Date.now() - startTime;
      const responseTime = new Date().toISOString();
      
      apiLog.duration = requestDuration;
      apiLog.responseTime = responseTime;
      apiLog.status = response.status;

      console.log(`请求耗时: ${requestDuration}ms`);
      console.log('响应状态:', response.status, response.statusText);
      console.log('响应头:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        const errorText = await response.text();
        console.error('=== API错误响应 ===');
        console.error('状态码:', response.status);
        console.error('错误内容:', errorText);
        
        apiLog.error = `${response.status} ${response.statusText}: ${errorText}`;
        
        // 调用日志回调
        if (onLog) {
          onLog(apiLog);
        }
        
        throw new Error(`API调用失败: ${response.status} ${response.statusText}\n${errorText}`);
      }

      // 处理流式响应
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      if (reader) {
        console.log('开始读取流式响应...');
        
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) {
            console.log('流式响应读取完成');
            break;
          }
          
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              
              if (data === '[DONE]') {
                console.log('收到结束标记');
                continue;
              }
              
              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content || '';
                fullContent += content;
              } catch (e) {
                // 忽略解析错误
              }
            }
          }
        }
      }

      console.log('=== 完整响应内容 ===');
      console.log(fullContent);
      
      // 构造响应体用于日志
      apiLog.responseBody = {
        content: fullContent,
        stream: true
      };
      
      // 调用日志回调
      if (onLog) {
        onLog(apiLog);
      }
      
      // 解析返回的内容
      if (!fullContent) {
        console.error('API返回内容为空');
        throw new Error('API返回内容为空');
      }

      console.log('=== API返回内容 ===');
      console.log(fullContent);

      // 尝试从返回内容中提取JSON
      let parsedResult;
      try {
        // 如果返回的是纯JSON
        parsedResult = JSON.parse(fullContent);
        console.log('成功解析JSON格式响应');
      } catch {
        // 如果返回的是包含JSON的文本，尝试提取
        console.log('尝试从文本中提取JSON...');
        const jsonMatch = fullContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedResult = JSON.parse(jsonMatch[0]);
          console.log('成功从文本中提取JSON');
        } else {
          console.error('无法从返回内容中解析JSON');
          throw new Error('无法从返回内容中解析JSON');
        }
      }

      console.log('=== 解析后的检测结果 ===');
      console.log(JSON.stringify(parsedResult, null, 2));

      const defects = parsedResult.defects || [];
      console.log(`检测到 ${defects.length} 个穿帮问题`);
      console.log('=== 豆包API调用结束 ===');

      return defects;
      
    } catch (fetchError) {
      clearTimeout(timeoutId); // 确保清除超时定时器
      
      // 处理超时错误
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        const timeoutError = new Error('API调用超时（10分钟），请尝试使用较短的视频或联系技术支持');
        apiLog.error = timeoutError.message;
        if (onLog) {
          onLog(apiLog);
        }
        throw timeoutError;
      }
      
      throw fetchError;
    }
  } catch (error) {
    console.error('=== 豆包API调用失败 ===');
    console.error('错误类型:', error instanceof Error ? error.constructor.name : typeof error);
    console.error('错误信息:', error instanceof Error ? error.message : String(error));
    console.error('错误堆栈:', error instanceof Error ? error.stack : '无堆栈信息');
    
    // 更新错误日志
    if (!apiLog.error) {
      apiLog.error = error instanceof Error ? error.message : String(error);
    }
    
    // 调用日志回调
    if (onLog) {
      onLog(apiLog);
    }
    
    throw error;
  }
}

/**
 * 调用豆包 API 分析单帧图片
 * @param imageUrl 图片的公网URL
 * @param prompt 分析提示词
 * @returns 分析结果
 */
export async function analyzeFrame(imageUrl: string, prompt: string): Promise<string> {
  try {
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
                type: 'image_url',
                image_url: {
                  url: imageUrl
                }
              },
              {
                type: 'text',
                text: prompt
              }
            ]
          }
        ],
        temperature: 0.1,
        max_tokens: 1000,
        stream: false
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('豆包API调用失败:', errorText);
      throw new Error(`API调用失败: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  } catch (error) {
    console.error('分析帧图片失败:', error);
    throw error;
  }
}

/**
 * 生成修复建议
 * @param defectType 穿帮类型
 * @param description 问题描述
 * @returns 修复建议
 */
export async function generateRepairSuggestion(
  defectType: string,
  description: string
): Promise<string> {
  try {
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
                type: 'text',
                text: `针对以下视频穿帮问题，请提供详细的修复建议：
                
问题类型：${defectType}
问题描述：${description}

请提供：
1. 修复方法
2. 技术实现要点
3. 注意事项`
              }
            ]
          }
        ],
        temperature: 0.3,
        max_tokens: 1000,
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`API调用失败: ${response.status}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '暂无修复建议';
  } catch (error) {
    console.error('生成修复建议失败:', error);
    return '生成修复建议失败，请稍后重试';
  }
}
